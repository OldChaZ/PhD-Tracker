# PhD Tracker for Android

## Official Android release

[Download the signed APK](https://github.com/OldChaZ/PhD-Tracker/releases/latest/download/PhD-Tracker.apk) · [Phone installation and updates](../MOBILE.md#android)

Version 1.2.0 uses application ID `org.phdtracker.app` and version code 4. It supports Android 8.0 and up with an up-to-date Android System WebView.

The official **signing certificate SHA-256 fingerprint** is shown below. This identifies the signer across updates. Each APK has its own file checksum in the release assets.

```text
4cef49824cef5866a9d6ab66a97ef309dd41461d06364c2cf702a5d6a979f4c4
```

**Already using the test APK?** Keep it installed while you transfer your records. Follow [Move from the test APK](#move-from-the-test-apk) before replacing it.

## Open the project

1. Keep the entire source folder together. The Android project copies the tracker files from its parent folder during each build.
2. In [Android Studio](https://developer.android.com/studio), choose **Open** and select the `android` folder.
3. Use JDK 17 for Gradle. In **Tools → SDK Manager**, make sure Android SDK Platform 35 and Android SDK Build-Tools 35.0.0 are installed. Let the project finish syncing.

## Create a signed release APK

These steps are for developers signing their own builds. Forks should choose their own application ID and signing key. Official updates must use the existing release key.

1. Choose **Build → Generate Signed Bundle / APK → APK → Next** and select the **app** module.
2. For your first public release, select **Create new** under **Key store path**. Save the new `.jks` file in a private location outside the project and release folders. Leave the existing Android debug key alone.
3. Choose a strong password and a key alias such as `phd-tracker-release`. Follow Android Studio’s password requirements. Choose a validity of at least 25 years. The certificate is part of the APK, so enter only information you are comfortable making public.
4. Save the alias and credentials in a password manager. Keep an encrypted backup of the keystore in a separate secure location. **Protect this key for future updates.** Keep it and the passwords out of Git, build files, chat and downloads.
5. Choose **Next**, a private build destination, then **release** and **Create** or **Finish**. Use the build notification’s **Locate** link to find the signed APK. Keep only the signed release APK in the folder you intend to share.

For subsequent releases, select your **existing release keystore and alias** in step 2. Keep the application ID and raise `versionCode` in [app/build.gradle](app/build.gradle). Android checks the signing certificate when installing updates. See [Android’s signing guide](https://developer.android.com/studio/publish/app-signing).

## Check the release

Download both `PhD-Tracker.apk` and `PhD-Tracker.apk.sha256` from the same [release](https://github.com/OldChaZ/PhD-Tracker/releases/latest). From their folder, run the following on a Mac using the default SDK location. Adjust the installed Build-Tools version as needed.

```sh
"$HOME/Library/Android/sdk/build-tools/35.0.0/apksigner" verify --verbose --print-certs PhD-Tracker.apk
shasum -a 256 -c PhD-Tracker.apk.sha256
```

Check that verification succeeds and the signer certificate SHA-256 digest matches the [official fingerprint](#official-android-release). The APK checksum changes when the file changes. See the [apksigner reference](https://developer.android.com/tools/apksigner).

Try the signed APK on a spare device or emulator first. Check a fresh profile, offline use, progress after restarting, reminders and restoring a sample backup. Before sharing broadly, check [Android’s current developer verification requirements](https://developer.android.com/developer-verification) for your audience.

## Move from the test APK

The earlier personal APK has a different app ID. Android installs the two side by side with separate data. If you built a test APK with the same ID and a different key, Android requires removal of that test build before installation. **Uninstalling erases local tracker data.**

1. In the test app, open **Settings → Export backup**. Save the JSON file outside the app and copy it to a second private location. Note your reminder times separately.
2. Check that the backup opens and contains your recent records. Ideally, restore it into an empty installation on a spare device or emulator and compare a few entries. Restoring replaces all records in the destination.
3. Once you have verified the backup and tested the signed APK, install the signed release. Keep the previous app installed if its ID is different. In the new app, choose **Settings → Restore backup** and select your saved JSON file.
4. Check your reading, writing, workouts and conference entries before removing the old app. Enable notifications and set reminder times again. Active rest timers stay with the old installation.

Later releases with the same release key and application ID can update in place. Keep making backups before updates.

## Optional build checks

From this `android` directory, run `./gradlew :app:assembleRelease` to check compilation. The default output is `app/build/outputs/apk/release/app-release-unsigned.apk`. It needs a signature before installation. Use `./gradlew :app:assembleDebug` only for development builds. See [Android’s command-line build guide](https://developer.android.com/build/building-cmdline).
