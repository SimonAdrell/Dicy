# Dicy

React Native 0.88 (bridgeless / new-arch) Android app. Requires Node >= 22.22.1 (RN needs 22.11; lint-staged 17 needs 22.22.1).

## Android smoke-test workflow

`.github/workflows/android.yml` builds a release APK, boots it in a
real Android 14 emulator on GitHub Actions, and asserts the app reaches
the "MainActivity Displayed" + `ReactNativeJS: Running "dicy"` startup
milestones.

### Triggers

Two ways to fire it:

1. **`workflow_dispatch`** — Actions tab → "Run workflow", or
   `gh workflow run android.yml --ref <branch>`.
2. **PR `smoke-test` label** — applying the `smoke-test` label to a PR
   fires it against the PR's head ref. Removing and re-adding the label
   re-triggers. This is the only path Claude Code can use, since it
   has no `workflow_dispatch` API access.

   **How Claude applies the label** (via the GitHub MCP tools): call
   `mcp__github__issue_write` with `method: "update"`, `issue_number:
   <PR number>` (PRs are issues for this API), and `labels: ["smoke-test",
   ...any existing labels...]`. The `labels` field replaces — so first
   call `mcp__github__issue_read` with `method: "get_labels"` to read
   the current set, then send the union back. To retrigger after a
   completed run, do the same call without `smoke-test` (to remove it),
   then again with it (to re-add). The workflow gates on
   `github.event.label.name == 'smoke-test'`, so other labels added in
   the same call don't fire spurious runs.

It does **not** run on push or on regular PR open/update.

The `smoke-test` (emulator) job is serialised across runs with a
`concurrency` group, because every run deletes and recreates the same
`ci-smoke-latest` release. A second labelled PR waits for the first.
GitHub keeps only one waiting job per group, so a third run labelled in
the meantime cancels the waiting one: re-apply the label if a run shows
as cancelled.

### Where the verdict surfaces

Three independent surfaces, in order of resilience:

1. **Job step summary** — always written; visible in the Actions UI
   without downloading anything.
2. **PR comment** — only when triggered by label; posted by the bot.
3. **`ci-smoke-latest` rolling prerelease** — `logcat.txt` +
   `screen.png` uploaded as assets, publicly downloadable without auth.
   Best-effort; the verdict surfaces above don't depend on it.

### Reading a failed run

**A red job status does NOT necessarily mean the app crashed.** The
`reactivecircus/android-emulator-runner` action sometimes loses ADB
shortly after `am start` returns. The script captures the screenshot
and milestones immediately after launch and exits purely on the logcat
verdict — but the action's wrapper can still mark the job failed for
adb reasons unrelated to the app.

When triaging: read the job summary first. If verdict says **PASS**,
the app booted — ignore the red X. If **FAIL**, the milestone table
shows whether Displayed, JS-running, or a FATAL EXCEPTION is the
actual problem.

**When opening a PR for Android-affecting changes, ask the user whether
they want the smoke-test label applied before merging.** Don't apply
it unprompted. Exception: work Simon has asked to have merged without him
(see "Changes made without Simon") always gets the label.

## End-to-end test

`.github/workflows/e2e.yml` starts with the same `smoke-test` label. It
builds the base branch and the PR, then drives the app in an emulator with
`.github/e2e/dicy_e2e.py` (plain adb, no test framework):

1. **Update**: players and scores made in the base version must still be
   there after the PR's APK is installed over it, and files with saved
   player pictures must not be deleted.
2. **Whole game**: a full Yatzy sheet, closing the app halfway, 374 points.

Unlike the smoke test, only a green job counts. A lost emulator also gives
red: run it again. Read the job summary first; the `e2e-output` artifact has
a screenshot of the failed step. The script finds
things by English text, accessibility label or `testID`: when a PR changes
those, change the script in the same PR. The update's first half runs the
base branch's copy of the script.

## Google Play bundle

`.github/workflows/release.yml` runs when the Android app changes on `main`, or
by hand. Simon approves each run before `sign`. It makes the signed bundle and
uploads it to Google Play's `internal` track, never to another one; the upload
is skipped until its repository variables are set. `build` runs npm and Gradle
code and must never get the upload key or `id-token`; `sign` has the key and
`upload` can sign in to Google: neither may ever run code from the repository's
dependencies. Keep that split, and do not rename the file: Google accepts the
sign-in only from it. Setup is in README.md. The app id is
`se.codebysimon.dicy` and must never change; the Kotlin package is `com.dicy`.

## iOS smoke-test workflow (no Mac needed)

Nobody on the project has a Mac, so all iOS native work is verified with
`.github/workflows/ios.yml` (free: the repo is public). It has two jobs:

1. **`smoke-test`** (`macos-15`, read-only token) runs `bundle install` +
   `pod install`, builds a Release simulator app (JS bundled, no Metro),
   launches it in an iPhone simulator and passes if the process is still
   alive 25 s later with no crash report. It uploads `ios/Podfile.lock`,
   the verdict and the logs/screenshot as artifacts.
2. **`report`** (`ubuntu-latest`, the only job with a write token) runs
   after it, also when it failed. It downloads those artifacts and
   publishes the verdict. It must never run npm, gem, pod or xcodebuild
   code or execute anything from the artifacts: dependency code only ever
   runs in `smoke-test`, where there is no write token to steal. Keep that
   split when editing the workflow.

- Trigger: `ios-smoke-test` PR label (same label mechanics as `smoke-test`
  above), or `workflow_dispatch` once the workflow is on `main`.
- It builds the PR head commit as it was when the label was applied (not
  the merge commit, and not later pushes), and reports that SHA.
- If `pod install` changes `ios/Podfile.lock`, the `report` job commits it
  back to the PR branch, so `git pull` afterwards. If the branch got new
  commits while the build ran, it is not committed (the summary says so):
  re-apply the label.
- Verdict: `report` job summary, PR comment, and the `ci-ios-smoke-latest`
  prerelease (`screen.png`, `sim.log`, `crash.txt`, `xcodebuild.log`,
  `verdict.txt`, `Podfile.lock`), downloadable without auth. The run is
  red when the `smoke-test` job failed; `report` itself stays green as
  long as it could publish.
- Fork PRs are built from the fork, but their token is read-only: the
  verdict is only in the job summary, and `Podfile.lock` only in the run
  artifacts.
- `report` jobs of different runs are serialised with a `concurrency`
  group (they replace the same release); builds still run in parallel.
- `.github/workflows/ios-retry.yml` re-runs the run (up to 3 extra
  attempts) when the macOS job never got a runner. `report` then says
  `NOT RUN` in the summary and only comments on the PR after the last
  attempt.
- The workflow sets `BUNDLER_VERSION` to the runner's own bundler, so the
  `BUNDLED WITH` version in `Gemfile.lock` never makes it switch to one the
  runner's Ruby cannot run (1.17.2 used to crash on Ruby >= 3.2).

## Linting — run this before pushing

**Always run lint before committing or opening a PR.** The lint CI workflow
(`.github/workflows/lint.yml`) runs on every PR push and will block merging if
it fails — catching issues there is much slower than catching them locally.

```bash
npm run lint        # ESLint across the whole project
npm run lint:fix    # ESLint with auto-fix
npm run format      # Prettier auto-format src/
```

**Pre-commit hook:** after `npm install`, husky automatically runs
`lint-staged` on every `git commit` — staged `.ts/.tsx` files are
ESLint-fixed and Prettier-formatted before the commit lands. If ESLint
cannot auto-fix a violation, the commit is blocked with a clear error.

### Rules that catch common issues

| ESLint rule | What it prevents |
|---|---|
| `react/no-array-index-key` | Array index as JSX key (causes subtle re-render bugs) |
| `@typescript-eslint/no-unused-vars` | Unused imports and variables |

**SonarCloud** (`.github/workflows/` triggers on PR) catches additional
issues that ESLint doesn't cover, including:
- `Readonly<>` on component prop types (S6759)
- Trailing zeros in numeric literals e.g. `0.10` → `0.1` (S7748)
- `.sort()` called inline inside JSX (S4043)

Fix any SonarCloud findings before requesting review. Check open issues at
`https://sonarcloud.io/project/issues?id=SimonAdrell_Dicy&pullRequest=<PR#>&issueStatuses=OPEN`.

## Notable past fixes (read before debugging launch crashes)

- `MainApplication.kt` must call `loadReactNative(this)` in `onCreate`
  (current RN template). It does the
  `SoLoader.init(this, OpenSourceMergedSoMapping)` setup internally. RN
  ships a single merged `libreactnative.so` that contains many
  sub-libraries; without that mapping (e.g. a hand-written
  `SoLoader.init(this, false)`), `ReactActivityDelegate.onCreate`
  force-finishes `MainActivity` with
  `dlopen failed: library "libreact_featureflagsjni.so" not found`.
- `android/gradle.properties` sets `org.gradle.jvmargs=-Xmx4096m -XX:MaxMetaspaceSize=1024m`;
  the previous 2 GB heap OOM'd during the Jetifier transform of
  `react-android-0.77.x`.
- RN 0.88 removed `InteractionManager`. `react-native-modal` (13.x and
  14.0.0-rc) still calls it, so `patches/react-native-modal+*.patch`
  (applied by `patch-package` on `postinstall`) strips those calls.
  `react-native-modal` is pinned to the exact patched version; re-create
  the patch if you bump it.
- ESLint 9 flat config lives in `eslint.config.js` and builds on
  `@react-native/eslint-config/flat`. RN 0.88's config still depends on
  `eslint-plugin-ft-flow` 2.x (ESLint 8 only; crashes with
  `context.getAllComments is not a function`), so `package.json`
  `overrides` forces it to the project's ft-flow 3.x.
- Path aliases (`@components`, `@helpers`, `@styles`) are resolved by a
  custom `resolveRequest` in `metro.config.js` and by `moduleNameMapper`
  in the `jest` block of `package.json` (not a Babel plugin). Keep both in
  sync with `tsconfig.json` `paths`.
- Gradle dependency locking is on for the root project and `:app`
  (`android/buildscript-gradle.lockfile`, `android/settings-gradle.lockfile`,
  `android/app/gradle.lockfile`). After bumping React Native or any
  Android dependency, regenerate the locks or the build fails with
  "Resolved dependencies were missing from lock state":
  `cd android && ./gradlew dependencies :app:dependencies buildEnvironment --write-locks`

## Changes made without Simon

Agents may merge to `main` on their own only when all of this holds:

- It is a security update, or a change Simon has asked to have merged.
- On the PR's current head commit: ESLint, CodeQL and "Update and play a
  whole game" concluded `success`, and the Android smoke test's verdict is
  PASS. `skipped` is not a pass: other labels start runs that skip every job.
- If `Gemfile.lock`, `ios/` or a package with native code changed: the iOS
  smoke test's verdict is PASS too.
- `main` has not moved since those checks started. Otherwise update the
  branch and run them again; a new push needs the labels re-applied.
- A separate agent has reviewed that exact commit and approved it.

Always left to Simon: changes to these rules or to `.github/`, publishing to
other people, signing keys and secrets, new app permissions or network
access, anything meant to delete saved data, new paid services, and major
upgrades of direct dependencies.

A bug that got past the checks gets a test that fails without the fix, in the
same PR as the fix. If `main` turns out broken, revert first and fix after.
Never weaken or remove a test to get a PR through.
