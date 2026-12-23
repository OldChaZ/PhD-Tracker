# Contributing to PhD Tracker

Start with a small change that helps someone keep track of their research. A clear bug report or an improvement to the setup instructions is welcome.

## Running the app

Use a current browser, Python 3.9 or later and Node.js 22 or later. From the project root, start the local preview.

```sh
python3 tools/serve.py --no-browser
```

Open [the preview](http://127.0.0.1:8765/) in a separate browser profile and use fictional records. This address may already contain your personal tracker data. Stop the preview with **Control+C**.

## Where to make changes

| Files | Responsibility |
| --- | --- |
| `index.html`, `app.js`, `styles.css` | Navigation, forms, settings, local records and rendering |
| `progress.js`, `workout.js` | Reading, writing, conferences and exercise rules |
| `reminders.js`, `calendar.js`, `alerts.js` | Reminder timing, calendar files and rest timer |
| `mobile.js`, `android/`, `ios/` | Phone notifications, file sharing and app shells |
| `sw.js`, `tools/serve.py` | Offline cache and local preview |
| `tests/` | Tests for shared behavior and mobile packaging |

The phone apps use the same assets as the browser. When adding an asset, check the server allowlist, offline cache, Android copy list and MIME types, and Xcode resources. Include new source files in `tools/source-files.txt`. Update the cache version when shipping new app files. Keep older backups readable and test all changes to data formats with sample records.

## Before opening a pull request

1. Create a branch in your fork. Explain the problem and how you reproduced it.
2. Run `node --test tests/*.test.cjs`, `python3 -B -m unittest discover -s tests` and `python3 tools/package_release.py --check` from the project root. See the [privacy checks](docs/RELEASING.md#privacy-checks) for changes to images and other binary files.
3. Check your change at phone and desktop widths. Include a screenshot with fictional records for visible changes.
4. If storage changed, test both a valid backup and a malformed file with a separate profile. Verify that an unsuccessful import leaves records intact.
5. Review the diff for personal data, private research notes, build outputs and signing credentials.

Use the [Android](android/README.md) and [iPhone](ios/README.md) guides for platform changes. By submitting a contribution you agree that it may be distributed under the [project license](LICENSE).

## Reporting a problem

Include your app version from **Settings**, browser or device type, steps to reproduce, what you expected and what happened. Use invented names and titles. Never attach an actual backup, access credentials or private notes to an issue. For a security or privacy issue, use [private reporting guidance](SECURITY.md).
