const test = require("node:test");
const assert = require("node:assert/strict");
const { build } = require("../calendar.js");
const { defaults } = require("../reminders.js");

test("each enabled reminder becomes a daily, free event with an alert at the start", () => {
  const settings = defaults();
  settings.reading.enabled = settings.exercise.enabled = true;
  settings.reading.title = "Private project";
  const now = new Date(2026, 11, 31, 10, 30);
  const ics = build(settings, now);
  const lines = ics.split("\r\n");
  assert.ok(ics.startsWith("BEGIN:VCALENDAR\r\nVERSION:2.0\r\n"));
  assert.ok(ics.endsWith("END:VCALENDAR\r\n"));
  assert.ok(lines.every(line => Buffer.byteLength(line) <= 75 && !/[\r\n]/.test(line)));
  assert.doesNotMatch(ics, /writing|private project/i);
  assert.match(ics, /workout or rest day/);
  const stamp = now.toISOString().slice(0, 19).replace(/[-:]/g, "") + "Z";
  for (const line of ["BEGIN:VEVENT", "DTSTAMP:" + stamp, "DURATION:PT5M", "RRULE:FREQ=DAILY",
    "TRANSP:TRANSPARENT", "BEGIN:VALARM", "ACTION:DISPLAY", "TRIGGER:PT0S", "END:VALARM", "END:VEVENT"]) {
    assert.equal(lines.filter(s => s === line).length, 2, line);
  }
  assert.deepEqual(lines.filter(s => s.startsWith("DTSTART:")), [
    "DTSTART:20270101T090000", "DTSTART:20261231T180000"
  ]);
  const uids = ics.match(/UID:.+/g);
  assert.equal(new Set(uids).size, 2);
  settings.reading.time = "11:15";
  assert.deepEqual(build(settings, now).match(/UID:.+/g), uids);
});

test("local start includes an exact match, then rolls forward by calendar day", () => {
  const settings = defaults();
  settings.writing = { enabled: true, time: "00:00" };
  const midnight = new Date(2024, 1, 28);
  assert.match(build(settings, midnight), /DTSTART:20240228T000000\r\n/);
  midnight.setMilliseconds(1);
  assert.match(build(settings, midnight), /DTSTART:20240229T000000\r\n/);
});

test("no reminders or malformed time values cannot create a calendar", () => {
  assert.throws(() => build(defaults()), /at least one/);
  for (const time of ["24:00", "12:60", "4:00", "10:10\r\nSUMMARY:Injected", null, ["10:10"]]) {
    assert.throws(() => build({ ...defaults(), exercise: { enabled: true, time } }), /valid time/);
  }
});
