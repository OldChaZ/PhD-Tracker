# PhD Tracker 1.2.0

An offline research journal for reading, writing, exercise and conferences. You can use it without an account. This package runs in a browser.

## First launch

Extract the entire ZIP before you start. You can open **index.html** to try the tracker. For regular use, the local server gives the app a consistent address.

- **Mac** · With Python 3.9 or later, double-click **Start PhD Tracker.command**. The launcher is local to this computer.
- **Mac or Linux** · In the extracted directory, run `python3 tools/serve.py --no-browser`.
- **Windows** · In the extracted directory, run `py -3 tools/serve.py --no-browser`.

For either command, open [PhD Tracker](http://127.0.0.1:8765/) in a current browser. Keep the terminal open and press **Control+C** there to stop. After the first load, a supported browser can cache the app for offline use. Browser alerts require an open tab and can be delayed while the device sleeps.

## First session

1. Under **Reading**, add a book or journal article, then log the pages you read today. Save a next step for tomorrow.
2. Under **Writing**, set your word goals. The thesis counts for 50% of the overall score. Two writing articles count for 25% each.
3. Under **Exercise**, choose a workout or a rest day. You can adjust weights for individual sets.
4. Under **Conference**, add events. A speech title marks a speaking engagement. The overview updates automatically.

## Keep a backup

Use the same browser profile and address each time. The local server, a direct file and another device can all show different records. **Settings → Export backup** creates a private, plain-text file. Use **Restore backup** to move that file to another installation. Restoring replaces the destination’s records. Save a backup before clearing browser data or changing where you open the app.

Read [Privacy and backups](PRIVACY.md). PhD Tracker is available under the [MIT License](LICENSE).
