const test = require("node:test");
const assert = require("node:assert/strict");
const Reminders = require("../reminders.js");

function enabled(...areas) {
  const settings = Reminders.defaults();
  for (const area of areas) settings[area].enabled = true;
  return settings;
}
const today = "2026-12-15";
const at = time => new Date(today + "T" + time);

test("reminders and browser alerts are opt-in, with independent defaults", () => {
  const settings = Reminders.defaults();
  assert.deepEqual(Reminders.areas, ["reading", "writing", "exercise"]);
  assert.equal(settings.system, false);
  assert.deepEqual(Reminders.due(settings, {}, at("23:59")), []);
  settings.reading.enabled = true;
  assert.equal(Reminders.defaults().reading.enabled, false);
});

test("settings require booleans and 24-hour times to the minute", () => {
  const settings = Reminders.defaults();
  assert.equal(Reminders.valid(settings), true);
  for (const bad of [null, {}, { ...settings, system: 1 }, { ...settings, exercise: null },
    { ...settings, writing: { enabled: "false", time: "11:05" } }]) {
    assert.equal(Reminders.valid(bad), false);
  }
  for (const time of ["24:00", "09:60", "9:00", "11:1", "09:30:00", " 08:15", ["10:15"], null]) {
    settings.exercise.time = time;
    assert.equal(Reminders.valid(settings), false);
  }
  settings.reading.time = "00:00";
  settings.exercise.time = "23:59";
  assert.equal(Reminders.valid(settings), true);
});

test("a delayed check catches up today while skipping completed, disabled and sent activities", () => {
  const settings = enabled(...Reminders.areas);
  assert.deepEqual(Reminders.due(settings, {}, at("08:59:59")), []);
  assert.deepEqual(Reminders.due(settings, {}, at("09:00")), ["reading"]);
  const sent = Object.freeze({ reading: today });
  assert.deepEqual(Reminders.due(settings, sent, at("19:07")), ["writing", "exercise"]);
  assert.deepEqual(Reminders.due(settings, sent, at("19:07"), { exercise: true }), ["writing"]);
  settings.writing.enabled = false;
  assert.deepEqual(Reminders.due(settings, sent, at("19:07"), { exercise: true }), []);
});

test("local midnight resets delivery without replaying yesterday's reminders", () => {
  const settings = enabled("reading", "writing");
  settings.writing.time = "00:00";
  const sent = { writing: today };
  assert.deepEqual(Reminders.due(settings, sent, at("00:01")), []);
  assert.deepEqual(Reminders.due(settings, sent, new Date(2026, 11, 16)), ["writing"]);
});

test("a skipped clock hour catches up and a repeated hour does not duplicate an alert", () => {
  const settings = enabled("exercise");
  settings.exercise.time = "02:30";
  assert.deepEqual(Reminders.due(settings, {}, at("01:59")), []);
  assert.deepEqual(Reminders.due(settings, {}, at("03:00")), ["exercise"]);
  assert.deepEqual(Reminders.due(settings, { exercise: today }, at("02:30")), []);
});

test("enabling in the current minute is immediate, past times begin tomorrow", () => {
  const previous = Reminders.defaults();
  const updated = enabled(...Reminders.areas);
  const now = at("14:00:42");
  const sent = Reminders.onSave(previous, updated, {}, now);
  assert.deepEqual(sent, { reading: today });
  assert.deepEqual(Reminders.due(updated, sent, now), ["writing"]);
  assert.deepEqual(Reminders.due(updated, sent, new Date(2026, 11, 16, 9)), ["reading"]);
});

test("rescheduling one alert leaves the rest intact and saving unchanged times cannot repeat them", () => {
  const previous = enabled(...Reminders.areas);
  const updated = enabled(...Reminders.areas);
  const sent = Object.freeze({ reading: today, writing: today, exercise: "2026-12-14" });
  const now = at("16:00");
  updated.system = true;
  assert.deepEqual(Reminders.onSave(previous, updated, sent, now), sent);
  updated.reading.time = "16:00";
  updated.writing.time = "16:30";
  updated.exercise.time = "12:00";
  const next = Reminders.onSave(previous, updated, sent, now);
  assert.deepEqual(next, { exercise: today });
  assert.deepEqual(Reminders.due(updated, next, now), ["reading"]);
  assert.deepEqual(Reminders.due(updated, next, at("16:30")), ["reading", "writing"]);
});

test("the countdown uses the finish time, rounds partial seconds up and stops at zero", () => {
  for (const [now, seconds, display] of [[0, 90, "1:30"], [29999, 61, "1:01"], [30000, 60, "1:00"],
    [89999, 1, "0:01"], [90000, 0, "0:00"], [105000, 0, "0:00"]]) {
    assert.equal(Reminders.remaining(90000, now), seconds);
    assert.equal(Reminders.clock(seconds), display);
  }
});
