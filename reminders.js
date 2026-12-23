const Reminders = (() => {
  "use strict";

  const areas = Object.freeze(["reading", "writing", "exercise"]);

  function defaults() {
    return {
      reading: { enabled: false, time: "09:00" },
      writing: { enabled: false, time: "14:00" },
      exercise: { enabled: false, time: "18:00" },
      system: false,
    };
  }

  function valid(settings) {
    return typeof settings?.system === "boolean" && areas.every(area => {
      const rule = settings[area];
      return typeof rule?.enabled === "boolean" && typeof rule.time === "string"
        && /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(rule.time);
    });
  }

  const two = n => String(n).padStart(2, "0");
  const dayOf = now => `${now.getFullYear()}-${two(now.getMonth() + 1)}-${two(now.getDate())}`;
  const minuteOf = now => `${two(now.getHours())}:${two(now.getMinutes())}`;

  // Local date and wall time keep reminders daily even if a clock skips or repeats an hour.
  function due(settings, sent, now, done = {}) {
    const day = dayOf(now);
    const minute = minuteOf(now);
    return areas.filter(area => settings[area].enabled && settings[area].time <= minute
      && sent[area] !== day && !done[area]);
  }

  function onSave(previous, updated, sent, now) {
    const next = { ...sent };
    const day = dayOf(now);
    const minute = minuteOf(now);
    for (const area of areas) {
      const { enabled, time } = updated[area];
      const moved = time !== previous[area].time;
      if (!enabled || (!moved && previous[area].enabled)) continue;
      // A time already past starts tomorrow. An intentional reschedule can run again today.
      if (time < minute) next[area] = day;
      else if (moved && next[area] === day) delete next[area];
    }
    return next;
  }

  function remaining(end, nowMs) {
    return Math.max(0, Math.ceil((end - nowMs) / 1000));
  }

  function clock(seconds) {
    return `${Math.floor(seconds / 60)}:${two(seconds % 60)}`;
  }

  return { areas, defaults, valid, due, onSave, remaining, clock };
})();

if (typeof window !== "undefined") window.Reminders = Reminders;
if (typeof module !== "undefined") module.exports = Reminders;
