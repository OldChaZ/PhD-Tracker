const TrackerCalendar = (() => {
  "use strict";

  // Only these generic labels go to the calendar. Project names and notes stay private.
  const titles = {
    reading: "PhD Tracker - Reading",
    writing: "PhD Tracker - Writing",
    exercise: "PhD Tracker - Check today's workout or rest day",
  };

  function firstStart(time, now) {
    const [hour, minute] = time.split(":").map(Number);
    const first = new Date(now);
    first.setHours(hour, minute, 0, 0);
    if (first < now) first.setDate(first.getDate() + 1);
    const two = n => String(n).padStart(2, "0");
    // A floating local time keeps the same clock reading through daylight saving.
    const day = first.getFullYear() + two(first.getMonth() + 1) + two(first.getDate());
    return day + "T" + time.replace(":", "") + "00";
  }

  function build(settings, now = new Date()) {
    const stamp = now.toISOString().slice(0, 19).replace(/[-:]/g, "") + "Z";
    const lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//PhD Tracker//Daily reminders//EN"];
    const enabled = Object.keys(titles).filter(area => settings?.[area]?.enabled === true);
    if (!enabled.length) throw new Error("Turn on at least one daily reminder to export.");
    for (const area of enabled) {
      const { time } = settings[area];
      if (typeof time !== "string" || !/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(time)) {
        throw new Error("Choose a valid time for " + area + ".");
      }
      lines.push(
        "BEGIN:VEVENT", "UID:daily-" + area + "@phd-tracker.local", "DTSTAMP:" + stamp,
        "DTSTART:" + firstStart(time, now), "DURATION:PT5M", "RRULE:FREQ=DAILY",
        "TRANSP:TRANSPARENT", "SUMMARY:" + titles[area],
        "BEGIN:VALARM", "ACTION:DISPLAY", "TRIGGER:PT0S", "DESCRIPTION:" + titles[area],
        "END:VALARM", "END:VEVENT"
      );
    }
    return [...lines, "END:VCALENDAR", ""].join("\r\n");
  }

  return { build };
})();

if (typeof window !== "undefined") window.TrackerCalendar = TrackerCalendar;
if (typeof module !== "undefined") module.exports = TrackerCalendar;
