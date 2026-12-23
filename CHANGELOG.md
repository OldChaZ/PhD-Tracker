# PhD Tracker release notes

## 1.2.0 · Source and web release

The phone projects build the same tracker as the browser version. This release contains source and web files. Building for a phone requires Android Studio or Xcode.

- Fresh installations start with an empty name. Existing profiles keep their display names.
- The browser launcher runs only on the local computer. If you used the older Wi-Fi preview, export your records on the phone from the original address before switching.
- Public mobile builds use project-specific identifiers. Moving from a personal build with a different identifier requires a backup transfer.
- Changing time zones across midnight preserves saved entries. New entries still use the current local date or an earlier one.
- If the app cannot load your saved records, it blocks exporting an empty backup. If another tab changed your records, reopen Settings before exporting.
- Settings includes the app version and MIT license. The new public guide describes offline use, backup transfer, privacy and building each app.

**Upgrading** · Export a backup before switching builds. The record format remains compatible. Check [mobile migration](MOBILE.md#updating-from-a-personal-build) before replacing a test installation.

**Limits** · Devices store their data separately. The overall score uses a thesis and two writing articles. Browser reminders need an open tab. For phone notification timing and refresh limits, see [phone notifications](MOBILE.md#phone-notifications).

## 1.1.1

Overview gained a Conference widget showing all-time speaker and attendee totals.

## 1.1.0

Reading gained journal article records and collapsible folders. Conference added attendance and speaking history.

## 1.0.0

Initial personal mobile builds included reading and writing logs, overall progress, next-step notes, customizable exercise sets, reminders and backup transfer.
