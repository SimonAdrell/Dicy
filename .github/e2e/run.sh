#!/usr/bin/env bash
# Run by reactivecircus/android-emulator-runner from .github/workflows/e2e.yml.
# Expects apk/base/app-release.apk, apk/head/app-release.apk and a checkout of
# the base branch in ./base.
set -uo pipefail

HEAD_E2E=.github/e2e/dicy_e2e.py
SEED_E2E=base/$HEAD_E2E
[[ -f "$SEED_E2E" ]] || SEED_E2E=$HEAD_E2E
# Versions before the new app id: see "Give the old version the new app id".
grep -q '^APP = "com.dicy"' "$SEED_E2E" && SEED_E2E=$HEAD_E2E

# First of all: becoming root restarts adbd, which would end the log below.
adb root
sleep 3
adb wait-for-device
# A "System UI isn't responding" dialog must not cover the app.
adb shell settings put global hide_error_dialogs 1

adb logcat -c
adb logcat -v time > logcat.txt &
LOGCAT_PID=$!

run() {
  set -e
  echo "Update from the base branch"
  adb install -r -d apk/base/app-release.apk
  python3 "$SEED_E2E" seed
  python3 "$HEAD_E2E" pictures
  adb install -r apk/head/app-release.apk
  python3 "$HEAD_E2E" verify
  echo "Whole game"
  python3 "$HEAD_E2E" play
}
(run) 2>&1 | tee e2e.txt
STATUS=${PIPESTATUS[0]}

if ! kill -0 "$LOGCAT_PID" 2>/dev/null; then
  echo "::error::the log stopped early, so crashes could have been missed" | tee -a e2e.txt
  STATUS=1
fi
# Java crashes name the app on the line after, native ones as ">>> app <<<".
# (No pipe into grep -q: with pipefail an early match can count as a failure.)
if grep -q "se.codebysimon.dicy" <<< "$(grep -A3 "FATAL EXCEPTION" logcat.txt)" || grep -q ">>> se.codebysimon.dicy <<<" logcat.txt; then
  echo "::error::se.codebysimon.dicy crashed" | tee -a e2e.txt
  grep -A30 -E "FATAL EXCEPTION|>>> se.codebysimon.dicy <<<" logcat.txt | head -100
  STATUS=1
fi

{
  echo "## End-to-end test: $([[ "$STATUS" -eq 0 ]] && echo PASS || echo FAIL)"
  echo '```'
  grep -E '^(==|  - |::error)' e2e.txt
  echo '```'
} >> "$GITHUB_STEP_SUMMARY"
exit "$STATUS"
