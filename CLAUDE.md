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

Emulator jobs run one at a time (they all replace the same
`ci-smoke-latest` prerelease): a second run builds its APK straight away,
but its emulator job waits for the first run's to finish. GitHub keeps
only one waiting job per group, so with three runs at once the middle one's
emulator job is cancelled: re-add the label for it.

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
it unprompted.

## iOS smoke-test workflow (no Mac needed)

Nobody on the project has a Mac, so all iOS native work is verified with
`.github/workflows/ios.yml` on a GitHub `macos-15` runner (free: the repo is
public). It runs `bundle install` + `pod install`, builds a Release
simulator app (JS bundled, no Metro), launches it in an iPhone simulator
and passes if the process is still alive 25 s later with no crash report.

- Trigger: `ios-smoke-test` PR label (same label mechanics as `smoke-test`
  above), or `workflow_dispatch` once the workflow is on `main`.
- Two jobs. The macOS build job (`smoke-test`) runs all third-party code
  with a read-only token and builds the PR's head commit. The `publish` job
  holds the write token and only reads the files the build job uploaded.
  A FAIL verdict makes the build job, and so the run, red.
- If `pod install` changes `ios/Podfile.lock`, the `publish` job commits it
  back to the PR branch once the build has finished, so `git pull`
  afterwards. If the branch got newer commits in the meantime nothing is
  pushed; the PR comment says so, and the file is in the run artifacts.
- Verdict: job summary, PR comment, and the `ci-ios-smoke-latest`
  prerelease (`screen.png`, `sim.log`, `crash.txt`, `xcodebuild.log`,
  `verdict.txt`, `Podfile.lock`), downloadable without auth.
- PRs from forks build their own code, but get no PR comment, prerelease
  or `Podfile.lock` commit (their token is read-only): read the job summary
  and the run artifacts instead.
- `publish` jobs run one at a time, because they share the prerelease and
  may push to the same branch. Builds still run in parallel.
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
