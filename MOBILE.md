# PhD Tracker on your phone

[Open PhD Tracker](https://oldchaz.github.io/PhD-Tracker/) in Safari on iPhone or Chrome on Android. You can [add it to your Home Screen](README.md) and use it without downloading any code. Launch the icon once online to prepare for offline use.

The browser version needs to stay open for live reminders. For alerts while it is closed, use **Bell → Export to calendar** and import the file. The optional Android Studio and Xcode projects below support phone notifications.

## Updating from a personal build

Choose **Settings → Export backup** and verify the file before changing installations. Keep a private copy outside the app. Records from earlier versions use the same format. To move between devices, restore the file on the destination and check your entries.

The public projects use `org.phdtracker.app`. A different identifier gives the new app separate storage. Keep the original app installed until you check the restored records. If you used the older Wi-Fi preview, export from the original browser and phone address before switching to the local-only launcher.

- **Android** requires a matching signing key for an update. The original testing APK uses a development key. Follow [the migration instructions](android/README.md#move-from-the-test-apk) before switching to a differently signed build. Deleting the app can erase your only copy.
- **iPhone** users should keep the same signing team and bundle identifier when updating from Xcode.

## Android

1. Extract the full source and [open the Android project](android/README.md#open-the-project). For personal testing, connect a phone or start an emulator, select it in Android Studio and choose **Run**.
2. Use Android 8.0 or later with an up-to-date Android System WebView. Open **PhD Tracker** and use **Settings** to choose a name or restore a backup.
3. If installing a separately distributed, signed APK, verify its source and checksum first. Keep Play Protect enabled. See [Google’s installation guidance](https://support.google.com/android/answer/9457058).

## iPhone

1. Open [PhDTracker.xcodeproj](ios/PhDTracker.xcodeproj) in Xcode. Keep it inside the full project folder.
2. To try it on the Mac first, choose an iPhone simulator and press **⌘R**.
3. To install it on an iPhone running iOS 16 or later, connect and unlock the phone. Sign in to Xcode with your Apple Account. Choose the blue **PhDTracker** project, the **PhDTracker** target, then **Signing & Capabilities → Team → Personal Team**.
4. Choose your iPhone in the toolbar and press **⌘R**. Follow the pairing and Developer Mode prompts if shown. See the [detailed iPhone guide](ios/README.md) and [example screen](docs/images/reading.png).

[Apple’s free Personal Team profiles expire after seven days](https://developer.apple.com/help/account/basics/about-your-developer-account/). Run the same project from Xcode again to renew your test install. Keep your existing app installed and use the same team and bundle identifier.

## Bring over existing records

1. Open the exact browser and address where your records appear. Choose **Settings → Export backup**.
2. Transfer that private `.json` file to your phone. It contains your reading, writing, notes, conferences and workout history. Keep a separate copy in a safe place.
3. In the phone app, choose **Settings → Restore backup**, pick the file and check the project count before confirming. **Restore replaces all tracker records on the receiving device.** Export any existing records on that phone first. There is no merge.
4. Check a saved book, writing project and workout. Set up your reminders separately. Reminder preferences and active timers stay on each device.

To save a new backup on iPhone, choose **Save to Files** in the share sheet. On Android, choose a folder in the system file picker. Export before deleting the app, clearing its data or changing phones.

## Phone notifications

Tap the **bell**, pick your activities and times, turn on **Phone notifications**, allow the system prompt and tap **Save reminders**. Try **Test notification** from the same panel. If permission is blocked, check PhD Tracker’s notification settings on your phone.

- The app skips completed activities and planned rest days. Alerts use generic text so the lock screen does not show book titles, project names or notes.
- On iPhone, open the app at least every 19 days to keep the next 20 calendar days scheduled. Reopen after changing time zones.
- On Android, opening the app refreshes 90 days of rest-day exceptions. [Android can delay background alarms](https://developer.android.com/develop/background-work/services/alarms/schedule). Keep the timer visible when timing a short break precisely.
- For a quick check, start a 30-second rest timer under **Exercise** and lock the phone. Check for an alert. Sleep and focus settings can affect delivery.
- **Export to calendar** is optional. Previously imported calendar events keep repeating independently. Check those events if you get duplicate reminders.

## Rebuild from source

Keep the whole folder together. Both native projects copy their shared files from the parent folder.

- In Android Studio, open the **android** folder, use JDK 17 and install Android SDK Platform 35 and the requested build tools. Choose your device or an emulator and press **Run**. With the SDK configured, you can also run `cd android` then `./gradlew :app:assembleDebug`. The output is `app/build/outputs/apk/debug/app-debug.apk` inside that folder. See [Android’s build instructions](https://developer.android.com/build/building-cmdline).
- In Xcode, use the shared **PhDTracker** scheme in the **ios** folder. No separate web build is necessary.
- Run `node --test tests/*.test.cjs` at the project root with a current Node.js installation to check the shared behavior.
- The source archive excludes signing keys, local build outputs and user backups. Keep private backups and signing keys out of shared folders and repositories.
