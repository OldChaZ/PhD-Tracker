# PhD Tracker

A daily research journal for doctoral students. Count pages and words, leave yourself a next step, plan workouts and keep a record of conference talks. The tracker runs on your device without an account or subscription.

![Overview with a fictional researcher's writing goals and daily activity](docs/images/overview.png)

## Try it in a browser

1. Download and unzip the source or web package. Keep the extracted files together.
2. Open **index.html** in a current browser for a quick look.
3. For regular use, run the following command in the extracted folder with Python 3.9 or later. On Windows, use `py -3` in place of `python3`.

```sh
python3 tools/serve.py --no-browser
```

Open [PhD Tracker on this computer](http://127.0.0.1:8765/). Press **Control+C** in the terminal to stop the server. On macOS you can also double-click **Start PhD Tracker.command**.

**Where is my work saved?** Each browser profile, address and installed app keeps its own records. Opening the file directly uses different storage from the local server. Use **Settings → Export backup** before switching. Backups are plain-text JSON. Keep them private. **Restore backup** replaces the destination’s records.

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

## Mobile apps

Both apps bundle the shared interface and support local phone notifications. The source download includes the projects to build them. There is no automatic sync between devices.

- **Android 8.0 or later** with a current Android System WebView. Open [android](android/) in Android Studio. See the [Android build and signing guide](android/README.md).
- **iPhone with iOS 16 or later**. Open [PhDTracker.xcodeproj](ios/PhDTracker.xcodeproj) in Xcode on a Mac. See the [iPhone setup guide](ios/README.md).

[User guide](docs/GUIDE.md) · [Phone setup and backup transfer](MOBILE.md) · [Privacy](PRIVACY.md) · [Release notes](CHANGELOG.md)

## Contributing

Read [CONTRIBUTING.md](CONTRIBUTING.md) for the project layout, test commands and how to report a problem without sharing your research. For a local check, use Node.js 22 or later with `node --test tests/*.test.cjs`. The shared app has no npm dependencies.

## Credits and license

PhD Tracker grew out of a doctoral student’s daily research routine. The creator directed development with AI assistance. The landscape and activity illustrations were generated with AI. This project is available under the [MIT License](LICENSE). See [third-party notices](THIRD_PARTY_NOTICES.md) for the Gradle wrapper.
