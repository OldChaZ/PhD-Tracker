# PhD Tracker

## [Open PhD Tracker ↗](https://oldchaz.github.io/PhD-Tracker/)

Tap the link to start tracking your reading, writing, workouts and conferences. It opens directly on your phone or computer. No account, download or coding required.

**Want an icon on your phone?** Open the link in your browser and follow the steps below before adding your first entry.

- **iPhone** · In Safari, tap **Share → Add to Home Screen**. Turn on **Open as Web App** if shown, then tap **Add**.
- **Android** · In Chrome, tap **⋮ → Install and create shortcut → Install**. Some versions show **Add to Home screen** or **Install app**.

Open the new icon once while online so the app can work offline. Records stay on that device. To move them, use **Settings → Export backup** in the original tracker, then **Restore backup** in the new one. [Privacy and backups](PRIVACY.md)

![Overview with a fictional researcher's writing goals and daily activity](docs/images/overview.png)

<details>
<summary>Optional · Run a downloaded copy on your computer</summary>

1. [Download the web ZIP](https://github.com/OldChaZ/PhD-Tracker/releases/download/v1.2.0/PhD-Tracker-1.2.0-web.zip) and extract it. Keep the extracted files together.
2. Open **index.html** in a current browser for a quick look.
3. For regular use, run the following command in the extracted folder with Python 3.9 or later. On Windows, use `py -3` in place of `python3`.

```sh
python3 tools/serve.py --no-browser
```

Open [PhD Tracker on this computer](http://127.0.0.1:8765/). Press **Control+C** in the terminal to stop the server. On macOS you can also double-click **Start PhD Tracker.command**.

**Where is my work saved?** Each browser profile, address and installed app keeps its own records. Opening the file directly uses different storage from the local server. Use **Settings → Export backup** before switching. Backups are plain-text JSON. Keep them private. **Restore backup** replaces the destination’s records.

</details>

## What you can track

| Area | What it records |
| --- | --- |
| Reading | Books and journal articles with page totals, history and a next step. A collection becomes a folder at five items. |
| Writing | One thesis and any number of journal articles. The thesis contributes 50% of overall progress and two chosen articles contribute 25% each. |
| Exercise | An editable upper body, lower body, core and rest rotation. Record different weights and repetitions for each set. |
| Conference | Attendance and talks, with the host, location, year and optional speech title. The overview counts each event once. |

<p align="center">
  <img src="docs/images/reading.png" alt="Article progress and next step on a phone" width="290">
  <img src="docs/images/conference.png" alt="Sample speaker and attendee records on a phone" width="290">
</p>

The screenshots use fictional records. Start by adding a book and logging a few pages. The bell sets daily reminders. For a rest timer, open **Exercise**.

## Phone reminders and optional native apps

Browser reminders need the tracker open. For reminders while it is closed, use **Bell → Export to calendar** and import the file in your calendar. For built-in phone notifications, the source download includes two optional native projects for developers.

- **Android 8.0 or later** with a current Android System WebView. Open [android](android/) in Android Studio. See the [Android build and signing guide](android/README.md).
- **iPhone with iOS 16 or later**. Open [PhDTracker.xcodeproj](ios/PhDTracker.xcodeproj) in Xcode on a Mac. See the [iPhone setup guide](ios/README.md).

[User guide](docs/GUIDE.md) · [Phone setup and backup transfer](MOBILE.md) · [Privacy](PRIVACY.md) · [Release notes](CHANGELOG.md)

## Contributing

Read [CONTRIBUTING.md](CONTRIBUTING.md) for the project layout, test commands and how to report a problem without sharing your research. For a local check, use Node.js 22 or later with `node --test tests/*.test.cjs`. The shared app has no npm dependencies.

## Credits and license

PhD Tracker grew out of a doctoral student’s daily research routine. The creator directed development with AI assistance. The landscape and activity illustrations were generated with AI. This project is available under the [MIT License](LICENSE). See [third-party notices](THIRD_PARTY_NOTICES.md) for the Gradle wrapper.
