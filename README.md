# Dicy

Don't have the Yatzy paper? Use Dicy and all you need is the dice.

Dicy is a score sheet for **Yatzy** (5 dice) and **Maxi Yatzy** (6 dice),
built with React Native for Android and iOS. Pick a game, pick the players,
and tap a cell to enter or cross out a score. Totals, the upper-section
bonus and the winner are worked out for you.

- Saved players with an optional camera picture
- English and Swedish, following the device language (changeable in settings)
- Configurable bonus score per game type
- Light and dark mode
- Everything is stored on the device (and in the device's own backup, where
  that is enabled); the app does not use the network

## Requirements

- Node.js >= 22.22.1
- Android: JDK 17 and the Android SDK
- iOS: Xcode, Ruby >= 3.1 and CocoaPods (`bundle install`, then
  `bundle exec pod install` in `ios/`)

See the React Native
[environment setup](https://reactnative.dev/docs/set-up-your-environment)
guide for the platform toolchains.

## Getting started

```bash
npm install
npm start          # Metro, in its own terminal
npm run android    # or: npm run ios
```

`npm install` also applies the patches in `patches/` (via `patch-package`)
and installs the pre-commit hook.

## Scripts

| Command | What it does |
| --- | --- |
| `npm test` | Jest unit and component tests |
| `npm run lint` / `npm run lint:fix` | ESLint |
| `npx tsc --noEmit` | TypeScript type check |
| `npm run format` | Prettier on `src/` |

Lint, type check and tests run on every pull request
(`.github/workflows/lint.yml`).

## Project layout

| Path | Contents |
| --- | --- |
| `App.tsx`, `index.js` | Entry point and navigation stack |
| `src/screens/` | Game picker, player picker and score sheet screens |
| `src/components/` | UI components, grouped by feature |
| `src/utils/helpers/Game/` | Game rules: categories, score updates, totals and bonus |
| `src/utils/helpers/Storage/` | On-device storage (MMKV) for players, the game in progress, language and bonus score |
| `language/json/` | Translations |
| `i18n.js` | i18next setup |
| `android/`, `ios/` | Native projects |

Import aliases (`@components`, `@helpers`, `@styles`) are defined in
`tsconfig.json`, `metro.config.js` and the `jest` block of `package.json`;
keep the three in sync.

## Smoke tests on real builds

Two label-triggered GitHub Actions workflows build a release app and check
that it starts:

- **Android**: add the `smoke-test` label to a pull request.
- **iOS**: add the `ios-smoke-test` label. This runs on a macOS runner, so no
  Mac is needed.

How to read the results is described in [CLAUDE.md](CLAUDE.md).

## Android release build

`./gradlew assembleRelease` (or `bundleRelease`) in `android/` runs R8 and
reads signing and version from Gradle properties, so no secret is committed:

| Property | Meaning |
| --- | --- |
| `DICY_UPLOAD_STORE_FILE` | Path to the upload keystore |
| `DICY_UPLOAD_STORE_PASSWORD` | Keystore password |
| `DICY_UPLOAD_KEY_ALIAS` | Key alias |
| `DICY_UPLOAD_KEY_PASSWORD` | Key password |
| `DICY_VERSION_CODE` | Integer; must increase with every store upload (default `1`) |
| `DICY_VERSION_NAME` | Shown to users, e.g. `1.2.0` (default `1.0`) |

Put them in `~/.gradle/gradle.properties`, or pass them as
`ORG_GRADLE_PROJECT_<name>` environment variables in CI. Without a keystore
a release build fails. The smoke test passes
`-PDICY_ALLOW_DEBUG_SIGNED_RELEASE=true` to sign with the public debug key
instead; never publish such a build, since anyone can sign an update for it.
Keep the keystore out of the repository.

Release builds do not request the `INTERNET` permission (the app is offline);
debug builds add it in `android/app/src/debug/` and
`android/app/src/debugOptimized/` so Metro works. If a release build crashes with a missing class, add a keep rule to
`android/app/proguard-rules.pro`.

## Google Play
The app is published as `se.codebysimon.dicy` (Android and iOS). That id can
never change after the first upload. The Kotlin package is still `com.dicy`.

The **Google Play bundle** workflow builds `Dicy.aab` and signs it with the
upload key. It starts when the Android app changes on `main`, or by hand
(Actions tab, Run workflow, on `main`), and waits for approval before signing.
A newer run replaces an older one that still waits. Set it up once, in this
order:

1. Make the key. `keytool` is in the `bin` folder of any JDK, or of `jbr` in
   Android Studio. Use a password with only English letters and digits.
   ```
   keytool -genkeypair -keystore dicy-upload.jks -storetype PKCS12 -alias dicy -keyalg RSA -keysize 4096 -validity 10000
   ```
2. Save `dicy-upload.jks` and the password in a password manager, never in
   this repository.
3. In the repository settings, create the environment `google-play`. Limit it
   to the `main` branch and add yourself as required reviewer **before**
   adding any secret.
4. Add two secrets in that environment (not as repository secrets):

   | Secret | Value |
   | --- | --- |
   | `DICY_UPLOAD_KEYSTORE` | The keystore as one line of base64 |
   | `DICY_UPLOAD_PASSWORD` | Its password |

   This copies the first value to the clipboard in PowerShell (do not use
   `certutil`, which adds extra lines):
   ```
   [Convert]::ToBase64String([IO.File]::ReadAllBytes("$PWD\dicy-upload.jks")) | Set-Clipboard
   ```

### Upload to the internal test
The workflow can also upload the signed bundle to the `internal` track. The
script uses no other track. What really prevents a production release is the
service account's rights in Play Console: give it only "View app information
(read-only)" and "Release apps to testing tracks", for this app only.

The upload is skipped until the first two of these
**repository variables** are set (Settings, Secrets and variables, Actions,
Variables; not secrets, and not in the environment):

| Variable | Value |
| --- | --- |
| `PLAY_WIF_PROVIDER` | `projects/<number>/locations/global/workloadIdentityPools/<pool>/providers/<provider>` |
| `PLAY_SERVICE_ACCOUNT` | Email of the service account that is invited in Play Console |
| `PLAY_RELEASE_STATUS` | Optional: `draft` (default) or `completed` |

There is no key file: Google trusts `release.yml` on `main` in this repository,
so do not rename that file.

- `draft`: the version is in Play Console, but testers get it only when you
  roll it out there. Google allows nothing else until it has reviewed the app
  ("Only releases with status draft may be created on draft app").
- `completed`: testers get the version at once.

If only the upload failed, fix the cause and choose "Re-run failed jobs",
but only on the newest run. If the summary says that the outcome is unknown,
check Play Console first.

## Splash Screen

The app uses a native static splash screen that appears instantly at launch before React Native loads.

### Android

The Android splash screen is implemented via an Activity theme:

- **Drawable**: `android/app/src/main/res/drawable/launch_screen.xml`
  A `layer-list` that sets the background color and centers the app icon. Update this file to change the splash layout or logo.
- **Background color**: `android/app/src/main/res/values/colors.xml` — `splashBackground` (`#6db8ae`). Change this value to update the splash background color.
- **Theme**: `android/app/src/main/res/values/styles.xml` — `AppTheme.Splash` references `launch_screen` as the window background and is applied to `MainActivity` in `AndroidManifest.xml`.

To replace the logo, swap the `android:src` reference in `launch_screen.xml` from `@mipmap/ic_launcher` to your desired drawable/mipmap resource.

### iOS

The iOS splash screen uses a native `LaunchScreen.storyboard`:

- **File**: `ios/dicy/LaunchScreen.storyboard`
  Update the background color and/or replace the label/image view to match your branding.
- The storyboard is referenced via `UILaunchStoryboardName` in `ios/dicy/Info.plist`.
