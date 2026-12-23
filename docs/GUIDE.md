# Using PhD Tracker

[Getting started](../README.md) · [Phone setup](../MOBILE.md) · [Privacy](../PRIVACY.md)

When you first open the app, the tracker is empty. You can enter a display name in **Settings** or leave it blank.

## Open the web version

[Open PhD Tracker](https://oldchaz.github.io/PhD-Tracker/) in your browser. On a phone, [add the tracker to your Home Screen](../README.md) before entering your first records. Open the icon once while online. If a shared link opens inside a messaging app, choose **Open in Safari** or **Open in Chrome** from its menu.

### Optional local server

To run a downloaded copy, install Python 3.9 or later. On Windows you can use `py -3 tools/serve.py --no-browser` from the project directory. On macOS or Linux, run `python3 tools/serve.py --no-browser`. Open [PhD Tracker on this computer](http://127.0.0.1:8765/). Keep the same browser and address for subsequent sessions.

### Optional Mac launcher

1. On your Mac, double-click **Start PhD Tracker.command**. Your browser opens [PhD Tracker](http://127.0.0.1:8765/).
2. The launcher serves the app only on your Mac. For mobile use, see [Phone setup](../MOBILE.md).
3. Keep Terminal open while using the app. Press **Control+C** in that window to stop the server.

You can also open **index.html** directly on your Mac. This shortcut has its own separate browser storage.

## Track your day

- **Reading** has separate collections for books and journal articles. Use **Add article** to record the title, author, publication year and total pages. Both collections support page logs, progress percentages, history and next steps.
- **Writing** supports one thesis and any number of journal articles. Give each a word goal.
- **Exercise** starts with Upper Body → Lower Body → Core Strength → Rest Day. Check off each movement as you finish. The schedule advances each calendar day, even if you miss a workout.
- **Conference** records academic events, newest year first. Enter the name, location, year and host. Add a speech title for a **Speaker** record, or leave it blank for **Attendee**. Tap the pencil to edit or delete an entry.

The **Conference** widget below Exercise on Overview shows your all-time **Speaker** and **Attendee** counts. Each conference counts once. The totals update when you add, edit, delete or restore records. Tap the widget to open your conference list.

**Reading folders** appear when you add the fifth book or the fifth article, including finished items. Tap a folder to show or hide the titles inside. Each folder opens independently. If a collection drops below five, its entries appear individually again.

When adding reading or writing, enter any pages or words you finished **before** you started tracking. This starting count contributes to that item’s progress and leaves daily totals unchanged. Use **Log pages** or **Log words** for new work. If you read 10 pages in the morning and 5 later, log 10 and then 5. To correct a mistake, open the project's history and change the day's total to 15.

Pages from books and journal articles count together for reading reminders and weekly activity. Only projects under **Writing** contribute to the overall PhD percentage. Conferences are independent of the daily checklist.

## Pick up where you left off

Each book, thesis and journal article can have one **Next step**. Save a reminder such as “Resume on page 84 and compare the two definitions.” You can update it when you log pages or words. If you edited a draft without adding any words, select **Add next step** or tap the current note on the project card and choose **Save note**. This leaves your counts unchanged.

**Overview → Next steps** shows your reminders together. Tap a note to read the full text or update it. **Clear note → Save note** removes it. A note stays with its project until you change or clear it, even when you reach a goal. Each new note replaces the previous one. Your exported backups contain these notes, so keep them private.

## Notifications and rest timer

For the installed apps, see [phone notifications](../MOBILE.md#phone-notifications). The browser version has different background limits.

Use the **bell** at the top of PhD Tracker to turn on individual reminders for Reading, Writing and Exercise. Choose a local time for each and tap **Save reminders**. All reminders are off by default. If a time has already passed when you turn it on, it starts tomorrow.

Tap an enabled reminder’s time to open its two wheels. Scroll or tap a number to center it in the highlighted row. Hours stop at 00 and 23, and minutes stop at 00 and 59. Scroll back up to return to midnight. On a Mac, you can also type two digits in each column or use the arrow keys. **Done** closes the wheels. **Save reminders** saves all your changes.

- Once you’ve logged pages or words today, PhD Tracker skips that activity’s reminder. Exercise reminders skip completed workouts and rest days. Tap an alert to open its page or use the × to dismiss it for today.
- **Browser notifications** are optional. On your Mac, open the app with **Start PhD Tracker.command**, turn on the switch, allow notifications if asked and try **Test notification**. If you open the HTML file directly, use the in-app alerts.
- Keep the tab open. Sleeping devices or background tabs can delay alerts. When you return, PhD Tracker catches up on today’s outstanding reminders. Preferences and the timer stay in this browser at this address, separately from your project backups.

**For daily alerts while PhD Tracker is closed**, turn on the activities you want, set their times, then choose **Export to calendar**. Open the downloaded `.ics` file in your calendar app and confirm the import. Check that alerts are enabled for that calendar. The file uses generic activity names and contains no project titles or notes. These calendar events repeat daily, even after logging progress and on rest days. Change or remove them in your calendar. Repeated imports may create duplicates.

**Between sets**, open **Exercise → Rest timer**, choose a duration from 15 seconds to 5 minutes and tap **Start**. Use the speaker for an optional chime, **+15s** to extend, the pause or play button to pause or resume, and × to stop. You can visit another page in PhD Tracker during the countdown. When it ends, tap **Again** to repeat. Keep the tracker visible and your screen awake for a timely alert. The calendar export only covers daily reminders.

## Overall progress

The Overview ring tracks three word goals. Your thesis counts for 50% and two journal articles count for 25% each. For example, a half-written thesis and one finished article give you 50% overall. Missing projects contribute zero. Each project stops contributing at its goal, even if you write more.

The first two articles count by default. Once you have more than two, open **Overview → Details → Choose articles** or **Writing → Choose articles** to change the pair. If you delete a selected article, the earliest remaining unselected article fills its place. You can log words for every article.

## Customize your workout

**During a workout**, tap **Edit sets** beside an exercise. Enter the reps or seconds and weight for each set. Choose kg or lb for the exercise, and leave weight blank for an unweighted set. **Add set** copies the last row. Tap the minus beside a row to remove it.

**Save sets** updates today only. To repeat the same sets in future workouts, check **Use these sets next time too** before saving. To undo a change saved for today only, tap **Edit sets → Use planned sets → Save sets**. When the sets differ, you can tap a numbered set on the workout page to jump to its weight. Check off the exercise when you finish it. To review past sets, tap a date in **Overview → Weekly activity**.

**Planning ahead**

- Use **Edit workout** to rename a workout, change or add exercises, and set the usual weight and reps. Choose **Vary by set** to customize individual sets (up to 100 per exercise). **Use set 1 for all** applies the first row to every set. The pencil under **Coming up** edits another day in the rotation.
- Routine changes apply from today onward. Changing an exercise’s usual sets replaces any changes for that exercise saved for today only. Earlier sessions keep their original details. Changing sets, reps or weight keeps today’s checkmark. Replacing an exercise clears its checkmark.
- **Take a rest day** moves today’s routine to tomorrow. **Resume today’s workout** brings back today’s checks and sets. **Switch workout** continues the sequence from a different routine. **Reset sequence** restarts day one. Switching or resetting clears today’s checks and any changes saved for today only. Your usual routines and earlier records stay saved.

## Keep a backup

Each browser saves progress separately for each address. Your phone and Mac don't sync automatically. If the phone link changes, the new address opens a separate set of records.

Use the **Settings** gear → **Export backup** regularly, especially before switching addresses or clearing browser data. To move your records, transfer the backup file to the other device and choose **Settings** → **Restore backup**. Restoring replaces all the records at the current address in that browser. Export any records you want to keep first. There is no automatic merge.
