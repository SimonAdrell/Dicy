#!/usr/bin/env bash
# Run by reactivecircus/android-emulator-runner from .github/workflows/e2e.yml.
# Expects apk/base/app-release.apk, apk/head/app-release.apk and a checkout of
# the base branch in ./base.
set -uo pipefail

HEAD_E2E=.github/e2e/dicy_e2e.py
SEED_E2E=base/$HEAD_E2E
[[ -f "$SEED_E2E" ]] || SEED_E2E=$HEAD_E2E

adb logcat -c
adb logcat -v time > logcat.txt &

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

if grep -A3 "FATAL EXCEPTION" logcat.txt | grep -q "com.dicy"; then
  echo "::error::com.dicy crashed"
  grep -A30 "FATAL EXCEPTION" logcat.txt | head -100
  STATUS=1
fi

{
  echo "## End-to-end test: $([[ "$STATUS" -eq 0 ]] && echo PASS || echo FAIL)"
  echo '```'
  grep -E '^(==|  - |::error)' e2e.txt
  echo '```'
} >> "$GITHUB_STEP_SUMMARY"
exit "$STATUS"
