# Privacy and backups

PhD Tracker has no sign-in, analytics, advertising SDK or developer-operated sync service. You can use it offline. Your records belong on your device. Avoid entering confidential research material that your institution requires you to store in approved systems.

## What stays on your device

- The app saves your optional display name, reading and writing history, notes, conference details, workout plans and completed sets in local browser or app storage. Reminder preferences and the rest timer use separate storage.
- The browser version can cache app files for offline use. Browser extensions, other scripts on the same website origin and anyone using your unlocked browser profile may have access to local data. Use a dedicated trusted origin for hosting.
- The installed apps give the phone’s notification service the information needed to schedule alerts, such as activity, time, rest dates and sound preference. The text on the lock screen uses generic activity labels. Turn alerts off in the bell panel or in system settings.
- The app provides no separate password or encryption layer. Device backups, browser retention and cloud file providers depend on your own system settings.

## What can leave your device

The **Open the web app** link uses GitHub Pages. [GitHub logs visitors’ IP addresses for security](https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages). The tracker saves your entries in local storage and requests only its app files. Other sites published under the same GitHub Pages hostname share a browser origin. For a separate local copy, use the web ZIP. Back up your records before changing how you open the tracker.

The signed Android app bundles its files and has no Internet or location permission. It uses system notifications and can reschedule reminders after a restart. Downloading the APK or an update connects your browser to GitHub. The app does not check for updates automatically.

The local launcher listens only on this computer. It serves a fixed list of app files and keeps no access log. The address `127.0.0.1` always refers to the computer opening the app. The app uses bundled images, scripts and styles. Its content security policy blocks scripts from sending web requests. The offline cache fetches the app files from the address you opened.

If you download the app, visit a hosted copy or build it with online tools, those services can receive connection information such as your IP address. Only run code you trust. A website operator can change the code served on your next visit. Avoid sharing a browser profile or hosting address with others. A conference location is text you enter by hand. PhD Tracker does not ask for GPS access.

Anyone with access to your unlocked device or recent app previews may see your entries. The app asks the browser to disable form autocomplete and spell checking. Your browser, keyboard, device or extensions may apply their own settings.

Exporting a backup creates a **plain-text JSON** file including project titles, notes, conferences and workouts. Calendar exports contain generic reminders and their times. Saving, sharing or importing these files may pass them to other apps or cloud services you select. Keep personal exports out of GitHub issues, commits and public screenshots.

## Moving or deleting data

Before moving, export and check your backup. Restoring it replaces all project, conference and workout records in the destination. Reminder settings and running timers stay with the device. There is no merge or automatic sync.

To erase local data, clear site data for the tracker’s address in your browser, clear the app’s storage on Android, or delete the installed app on iPhone. This can permanently erase records. Separately remove any exported files, imported calendar events and copies held by other services.
