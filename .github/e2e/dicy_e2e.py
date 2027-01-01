#!/usr/bin/env python3
"""Drives the installed Dicy release build in an emulator, through adb only.

Stages:
  play    plays a whole Yatzy sheet, closes the app halfway, checks the total
  seed    (previous version) makes players and scores, writes seeded.json
  verify  (new version, installed over the old one) checks that all of it is
          still there

`seed` runs from the base branch's copy of this file, so it always matches
the app it drives; seeded.json is the contract between the two. It holds
category ids and numbers, never texts from the screen.
"""
import json
import re
import subprocess
import sys
import time
import xml.etree.ElementTree as ET

APP = "se.codebysimon.dicy"
SEEDED = "seeded.json"
PICTURES = f"/data/media/0/Android/data/{APP}/files/Pictures"
KEPT_PICTURE = "0f6c1b52-6d0e-4c53-9f0a-3f1f0c7b2a11.jpg"
RAW_CAPTURE = "image-7a0e7f0e-1111-4222-8333-444455556666123.jpg"

# Texts of this version of the app that `verify` looks for.
CATEGORY = {"ones": "Ones", "twos": "Twos"}
CROSSED_OUT = "crossed out"

# Yatzy with five dice, best possible sheet: 105 + 50 bonus + 219 = 374.
FULL_SHEET = [
    ("Ones", 5), ("Twos", 10), ("Threes", 15), ("Fours", 20), ("Fives", 25),
    ("Sixes", 30), ("One pair", 12), ("Two pairs", 22),
    ("Three of a kind", 18), ("Four of a kind", 24), ("Small straight", 15),
    ("Large straight", 20), ("Full house", 28), ("Chance", 30), ("Yatzy", 50),
]
FULL_TOTAL = 374


class Failure(Exception):
    pass


def adb(*args, check=True, timeout=60):
    result = subprocess.run(["adb", *args], capture_output=True, text=True, timeout=timeout)
    if check and result.returncode != 0:
        raise Failure(f"adb {' '.join(args)}: {result.stderr.strip() or result.stdout.strip()}")
    return result.stdout


def shell(command, **kwargs):
    return adb("shell", command, **kwargs)


def nodes():
    """Everything on screen as (text, description, id, bounds)."""
    shell("rm -f /sdcard/ui.xml", check=False)
    shell("uiautomator dump /sdcard/ui.xml", check=False)
    raw = shell("cat /sdcard/ui.xml", check=False)
    start = raw.find("<?xml")
    if start < 0:
        return []
    try:
        root = ET.fromstring(raw[start:])
    except ET.ParseError:
        return []
    found = []
    for node in root.iter("node"):
        box = tuple(int(n) for n in re.findall(r"-?\d+", node.get("bounds", "")))
        if len(box) == 4 and box[2] > box[0] and box[3] > box[1]:
            found.append((node.get("text", ""), node.get("content-desc", ""),
                          node.get("resource-id", "").split("/")[-1], box))
    return found


def match(tree, label=None, id=None):
    for text, desc, rid, box in tree:
        # Android draws dialog buttons in capitals.
        if (label is not None and label.lower() in (text.lower(), desc.lower())) or (id is not None and id == rid):
            return box
    return None


def swipe(up=True):
    size = re.findall(r"(\d+)x(\d+)", shell("wm size"))[-1]
    x, h = int(size[0]) // 2, int(size[1])
    a, b = (int(h * .7), int(h * .4)) if up else (int(h * .4), int(h * .7))
    shell(f"input swipe {x} {a} {x} {b} 400")


def wait(label=None, id=None, timeout=45, scroll=False):
    """Box of the element once it has stopped moving."""
    end, last, tries = time.time() + timeout, None, 0
    while time.time() < end:
        box = match(nodes(), label, id)
        if box and box == last:
            return box
        if box is None and scroll:
            tries += 1
            swipe(up=(tries // 4) % 2 == 0)
        last = box
    labels = sorted({t or d for t, d, _, _ in nodes() if t or d})
    raise Failure(f"never saw {label or id!r}. On screen: {labels}")


def tap(label=None, id=None, **kwargs):
    x1, y1, x2, y2 = wait(label, id, **kwargs)
    shell(f"input tap {(x1 + x2) // 2} {(y1 + y2) // 2}")


def hide_keyboard():
    if "mInputShown=true" in shell("dumpsys input_method", check=False):
        shell("input keyevent KEYCODE_BACK")


def type_into(id, value):
    tap(id=id)
    time.sleep(1)
    shell(f"input text {value}")
    hide_keyboard()


def start():
    shell(f"am start -W -n {APP}/com.dicy.MainActivity")


def restart():
    shell(f"am force-stop {APP}")
    start()


def add_player(name):
    tap("Add a new player")
    type_into("App.username", name)
    tap("Add player")
    wait(name)


def cell(player, category, value):
    return f"{player}, {category}: {value}"


def enter(player, category, score, shown=None):
    tap(cell(player, category, "empty"), scroll=True)
    type_into("scoreInput", score)
    tap("Save score")
    wait(cell(player, category, shown or score), scroll=True)


def step(message):
    print(f"  - {message}", flush=True)


def play():
    shell(f"pm clear {APP}")
    start()
    tap("Yatzy")
    add_player("Cia")
    step("player added")
    tap("Start game")
    for index, (category, score) in enumerate(FULL_SHEET):
        enter("Cia", category, score)
        if index == 6:
            restart()
            tap("Continue game")
            wait(cell("Cia", "Sixes", 30), scroll=True)
            step("game picked up again after the app was closed")
    wait("Cia, bonus: 50 points", scroll=True)
    step("bonus given")
    tap("Show winner")
    wait(f"Place 1: Cia, {FULL_TOTAL} points", timeout=90)
    step(f"full sheet adds up to {FULL_TOTAL}")


def seed():
    shell(f"pm clear {APP}")
    start()
    tap("Maxi Yatzy")
    for name in ("Anna", "Bo"):
        add_player(name)
    tap("Start game")
    enter("Anna", "Ones", 3)
    enter("Bo", "Twos", 8)
    enter("Bo", "Ones", 0, shown=CROSSED_OUT)
    shell(f"am force-stop {APP}")
    with open(SEEDED, "w", encoding="utf-8") as file:
        json.dump({
            "players": ["Anna", "Bo"],
            # null: crossed out
            "cells": [["Anna", "ones", 3], ["Bo", "twos", 8], ["Bo", "ones", None]],
        }, file)
    step("previous version: two players and three scores saved")


def put_pictures():
    """A saved player picture and a camera leftover, as the picker names them."""
    shell(f"mkdir -p {PICTURES}")
    for name in (KEPT_PICTURE, RAW_CAPTURE):
        shell(f"echo x > {PICTURES}/{name}")
    shell(f"chown -R $(stat -c %u:%g /data/data/{APP}) {PICTURES}")


def verify():
    with open(SEEDED, encoding="utf-8") as file:
        seeded = json.load(file)
    if "versionCode=2 " not in shell(f"dumpsys package {APP}"):
        raise Failure("the new version is not the one installed")
    start()
    tap("Continue game")
    for player, category, value in seeded["cells"]:
        shown = CROSSED_OUT if value is None else value
        wait(cell(player, CATEGORY[category], shown), scroll=True)
    step("scores survived the update")
    for _ in range(10):
        files = shell(f"ls {PICTURES}")
        if RAW_CAPTURE not in files:
            break
        time.sleep(2)
    if KEPT_PICTURE not in files:
        raise Failure("the update deleted a saved player picture")
    step("saved player pictures survived the update")
    if RAW_CAPTURE in files:
        raise Failure("the camera leftover was not removed")
    step("camera leftovers removed")
    # The sheet keeps its own copy of the names. The saved players are the
    # ones in the picker, which only opens for a new game: so do this last.
    restart()
    tap("Maxi Yatzy")
    tap("Start new game")
    wait("Pick players")
    for player in seeded["players"]:
        wait(f"Edit {player}")
    step("saved players survived the update")


STAGES = {"play": play, "seed": seed, "pictures": put_pictures, "verify": verify}

if __name__ == "__main__":
    name = sys.argv[1]
    print(f"== {name}", flush=True)
    try:
        STAGES[name]()
    except (Failure, subprocess.TimeoutExpired) as error:
        print(f"::error::{name}: {error}", flush=True)
        adb("shell", "screencap -p /sdcard/fail.png", check=False)
        adb("pull", "/sdcard/fail.png", f"fail-{name}.png", check=False)
        sys.exit(1)
    print(f"== {name}: OK", flush=True)
