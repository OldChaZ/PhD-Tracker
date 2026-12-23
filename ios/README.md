# PhD Tracker for iPhone

PhD Tracker works offline on iPhones running iOS 16 or later. Keep this folder inside the full project. Xcode copies the web files from the parent folder into each build. No server, package manager or separate web build is required.

Preview the shared interface with fictional example records.

[Overview](../docs/images/overview.png) · [Reading](../docs/images/reading.png) · [Conference](../docs/images/conference.png)

## Try it on your Mac

1. Open [PhDTracker.xcodeproj](PhDTracker.xcodeproj) in Xcode.
2. Choose **PhDTracker** and an iPhone simulator in Xcode’s top toolbar. If no iPhone appears, install an iOS simulator runtime in Xcode settings.
3. Press **⌘R**. You can explore the simulator without signing in.

## Install it on your iPhone

1. Connect your unlocked iPhone to your Mac and confirm the pairing prompts on both devices.
2. In Xcode, open **Settings → Apple Accounts** and sign in with your own Apple Account.
3. In the left sidebar, click the blue **PhDTracker** project, select the **PhDTracker** target, then open **Signing & Capabilities**. Keep **Automatically manage signing** enabled. Choose your team, such as **Personal Team**.
4. If Xcode reports that `org.phdtracker.app` is unavailable, choose a unique bundle identifier. Keep that identifier and team for future updates so the phone recognizes the same app.
5. Select your iPhone as the run destination. If Xcode requests Developer Mode, review [Apple’s instructions](https://developer.apple.com/documentation/xcode/enabling-developer-mode-on-a-device) and enable it in **Settings → Privacy & Security → Developer Mode** on your iPhone. Follow the restart and confirmation prompts.
6. Press **⌘R** to install and launch PhD Tracker. See [Apple’s guide to running apps on a device](https://developer.apple.com/documentation/xcode/running-your-app-on-simulated-or-physical-devices) if Xcode needs to register your phone.

[Apple’s free Personal Team](https://developer.apple.com/help/account/basics/about-your-developer-account) uses a seven-day provisioning profile. When it expires, reconnect your iPhone and run the same project again. Keep a backup and leave the existing app installed.

## Move your records

If your earlier installation used a different bundle identifier, the public build starts with separate storage. Keep the previous app installed until you have checked the transfer.

Your phone, the simulator and your browser each keep their own records. In your existing tracker, choose **Settings → Export backup**. Move that private JSON file to your iPhone, then choose **Settings → Restore backup** in the iPhone app. Restoring replaces the destination’s records. Export a backup first if you already have entries there.

Use **Export backup → Save to Files** periodically and before removing the app. Notification preferences and active rest timers are local to each device.

## Enable reminders

Open the bell, choose daily times, switch on **Phone notifications**, allow the iPhone prompt, and tap **Save reminders**. Use **Test notification** to check delivery. If blocked, review **Settings → Notifications → PhD Tracker** on the phone.

The app schedules local alerts for today and the next 19 days. Open it regularly to refresh this window and after changing time zones. It skips completed activities and scheduled workout rest days. For a rest timer, enable phone notifications before starting it to receive a background alert. Calendar exports create independent recurring events that won’t adjust for future edits or rest days.
