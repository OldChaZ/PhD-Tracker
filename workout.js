// Each date is the user's local calendar date, supplied as YYYY-MM-DD.
// Count calendar days in UTC so a daylight-saving change can't shift the plan.
const Workout = (() => {
  const maxDetailedSets = 100;
  const movement = (name, reps = 10, unit = "reps") =>
    ({ name, sets: 2, reps, unit, weight: null, weightUnit: "kg" });
  const defaults = [
    { section: "Upper Body", items: [
      movement("Machine chest press"), movement("Lat pulldown"),
      movement("Seated cable row"), movement("Dumbbell curl"),
    ] },
    { section: "Lower Body", items: [
      movement("Bodyweight squat"), movement("Leg press"),
      movement("Seated leg curl"), movement("Standing calf raise", 12),
    ] },
    { section: "Core Strength", items: [
      movement("Dead bug", 8, "reps per side"), movement("Bird dog", 8, "reps per side"),
      movement("Forearm plank", 20, "sec"), movement("Side plank", 15, "sec per side"),
    ] },
    { section: "Rest Day", items: [] },
  ];

  const dayNumber = day => Date.parse(day + "T00:00:00Z") / 86400000;
  const validDay = day => typeof day === "string" && /^\d{4}-\d{2}-\d{2}$/.test(day)
    && Number.isFinite(dayNumber(day)) && new Date(day).toISOString().slice(0, 10) === day;
  const isRecord = value => value !== null && typeof value === "object" && !Array.isArray(value);
  const validIndex = index => Number.isInteger(index) && index >= 0 && index < 3;
  const validItem = (items, item) => Number.isInteger(item) && item >= 0 && item < items.length;

  function checkSelection(day, index) {
    if (!validDay(day)) throw new Error("Choose a valid workout date.");
    if (!validIndex(index)) throw new Error("Choose one of the three workouts.");
  }

  function clean(value) {
    return typeof value === "string" ? value.trim() : "";
  }

  function count(value, label) {
    if (typeof value === "string" && /^\d+$/.test(value.trim())) value = Number(value);
    if (!Number.isSafeInteger(value) || value < 1) {
      throw new Error(`${label} must be a whole number of 1 or more.`);
    }
    return value;
  }

  function normalizeSet(row, label) {
    const reps = count(row?.reps, label + " reps or seconds");
    let weight = row.weight ?? null;
    if (typeof weight === "string") {
      weight = weight.trim();
      if (!weight) weight = null;
      else if (/^(?:\d+\.?\d*|\.\d+)$/.test(weight)) weight = Number(weight);
    }
    if (weight !== null && (!Number.isFinite(weight) || weight < 0)) {
      throw new Error(`${label} weight must be zero or more, or left blank.`);
    }
    return { reps, weight };
  }

  function normalizeSets(item, i) {
    const label = `Exercise ${i + 1}`;
    const sets = count(item?.sets, label + " sets");
    const unit = clean(item.unit === undefined ? "reps" : item.unit);
    if (!["reps", "sec", "reps per side", "sec per side"].includes(unit)) {
      throw new Error(`Choose reps or seconds for exercise ${i + 1}.`);
    }
    const weightUnit = clean(item.weightUnit === undefined ? "kg" : item.weightUnit);
    if (!["kg", "lb"].includes(weightUnit)) throw new Error(`Choose kg or lb for exercise ${i + 1}.`);
    if (item.setDetails === undefined) return { sets, unit, weightUnit, ...normalizeSet(item, label) };

    if (sets > maxDetailedSets) throw new Error(`You can edit up to ${maxDetailedSets} sets individually.`);
    if (!Array.isArray(item.setDetails) || item.setDetails.length !== sets) {
      throw new Error(`Enter a row for each set of exercise ${i + 1}.`);
    }
    const rows = Array.from(item.setDetails, (row, j) => normalizeSet(row, `${label}, set ${j + 1}`));
    // Keep the original compact representation when the sets are identical.
    const result = { sets, unit, weightUnit, ...rows[0] };
    if (rows.some(row => row.reps !== result.reps || row.weight !== result.weight)) result.setDetails = rows;
    return result;
  }

  function normalize(input) {
    const section = clean(input?.section);
    if (!section) throw new Error("Enter a workout name.");
    if (!Array.isArray(input.items) || !input.items.length) throw new Error("Add at least one exercise.");
    const items = Array.from(input.items, (item, i) => {
      const name = clean(item?.name);
      if (!name) throw new Error(`Enter a name for exercise ${i + 1}.`);
      return { name, ...normalizeSets(item, i) };
    });
    return { section, items };
  }

  // Compare structured values with exact field names and types, independent of key order.
  function same(a, b) {
    if (a === b) return true;
    if (Array.isArray(a)) return Array.isArray(b) && a.length === b.length && a.every((v, i) => same(v, b[i]));
    return isRecord(a) && isRecord(b) && Object.keys(a).length === Object.keys(b).length
      && Object.keys(a).every(key => Object.hasOwn(b, key) && same(a[key], b[key]));
  }

  const prescription = ({ name, ...sets }) => sets;

  // Revisions are optional so existing backups still use the original plan.
  // A revision only changes its own slot from the chosen date onward.
  function template(schedule, day, index) {
    const revisions = schedule.routines?.[index] ?? {};
    let latest = "";
    for (const date of Object.keys(revisions)) {
      if (date <= day && date > latest) latest = date;
    }
    return latest ? revisions[latest] : defaults[index];
  }

  function describe(item) {
    const { sets, unit, weightUnit } = item;
    const quantity = reps => `${reps} ${reps === 1 ? unit.replace("reps", "rep") : unit}`;
    if (item.setDetails) {
      const setDetails = item.setDetails.map(row => ({ ...row }));
      const detail = setDetails.map(({ reps, weight }) =>
        quantity(reps) + (weight === null ? "" : ` × ${weight} ${weightUnit}`)).join(" · ");
      return { ...item, setDetails, detail };
    }
    const load = item.weight === null ? "" : ` · ${item.weight} ${weightUnit}`;
    const detail = `${sets} ${sets === 1 ? "set" : "sets"} × ${quantity(item.reps)}${load}`;
    return { ...item, detail };
  }

  function routine(schedule, day, index, overrides) {
    checkSelection(day, index);
    const { section, items } = template(schedule, day, index);
    return { section, items: items.map((item, i) => describe(
      overrides?.[i] ? { name: item.name, ...overrides[i], todayOnly: true } : item
    )) };
  }

  function validRoutines(schedule) {
    if (!("routines" in schedule)) return true;
    if (!isRecord(schedule.routines)) return false;
    for (const [index, revisions] of Object.entries(schedule.routines)) {
      if (!["0", "1", "2"].includes(index) || !isRecord(revisions)) return false;
      for (const [day, input] of Object.entries(revisions)) {
        if (!validDay(day) || day < schedule.start || !isRecord(input)) return false;
        // A backup must already contain normalized data, not strings from a form.
        try {
          if (!same(normalize(input), input)) return false;
        } catch {
          return false;
        }
      }
    }
    return true;
  }

  function valid(schedule) {
    if (!isRecord(schedule) || !validDay(schedule.start) || !isRecord(schedule.days)
      || !validRoutines(schedule)) return false;
    for (const [day, entry] of Object.entries(schedule.days)) {
      if (!validDay(day) || day < schedule.start || !isRecord(entry) || !validIndex(entry.index)
        || typeof entry.manualRest !== "boolean" || !Array.isArray(entry.checked)) return false;
      const { items } = template(schedule, day, entry.index);
      if (entry.checked.length > items.length || entry.checked.length !== new Set(entry.checked).size) return false;
      for (const item of entry.checked) if (!validItem(items, item)) return false;
      if ("overrides" in entry) {
        if (!isRecord(entry.overrides)) return false;
        for (const [key, sets] of Object.entries(entry.overrides)) {
          const i = Number(key);
          if (String(i) !== key || !validItem(items, i)) return false;
          try {
            if (!same(normalizeSets(sets, i), sets) || same(prescription(items[i]), sets)) return false;
          } catch {
            return false;
          }
        }
      }
    }
    return true;
  }

  function create(day) {
    return { start: day, days: {} };
  }

  // Only days with an action need storage. Each one remembers its original
  // workout, even if the user took a rest day after checking off movements.
  function entryFor(schedule, day) {
    if (schedule.days[day]) return schedule.days[day];
    let anchor = schedule.start;
    for (const date of Object.keys(schedule.days)) {
      if (date < day && date > anchor) anchor = date;
    }
    const previous = day < anchor ? null : schedule.days[anchor];
    const elapsed = dayNumber(day) - dayNumber(anchor) - (previous?.manualRest ? 1 : 0);
    const index = ((elapsed + (previous?.index ?? 0)) % 4 + 4) % 4;
    return { index, manualRest: false, checked: [] };
  }

  function get(schedule, day) {
    const entry = entryFor(schedule, day);
    const index = entry.manualRest ? 3 : entry.index;
    return {
      index,
      ...(index === 3 ? { section: "Rest Day", items: [] } : routine(schedule, day, index, entry.overrides)),
      manualRest: entry.manualRest,
      checked: entry.manualRest ? [] : [...entry.checked],
    };
  }

  function save(schedule, day, entry) {
    // Keep existing dates intact if the device clock moves before first use.
    if (day < schedule.start) {
      schedule.days[schedule.start] ??= { index: 0, manualRest: false, checked: [] };
      schedule.start = day;
    }
    schedule.days[day] = entry;
  }

  function toggle(schedule, day, item) {
    const entry = entryFor(schedule, day);
    if (entry.manualRest || !validItem(template(schedule, day, entry.index).items, item)) return;
    const position = entry.checked.indexOf(item);
    if (position < 0) entry.checked.push(item);
    else entry.checked.splice(position, 1);
    save(schedule, day, entry);
  }

  function rest(schedule, day) {
    const entry = entryFor(schedule, day);
    if (entry.index !== 3) save(schedule, day, { ...entry, manualRest: true });
  }

  function resume(schedule, day) {
    const entry = schedule.days[day];
    if (entry?.manualRest) entry.manualRest = false;
  }

  function switchTo(schedule, day, index) {
    checkSelection(day, index);
    save(schedule, day, { index, manualRest: false, checked: [] });
  }

  function reset(schedule, day) {
    switchTo(schedule, day, 0);
  }

  function saveSets(schedule, day, itemIndex, input, remember = false) {
    if (!validDay(day)) throw new Error("Choose a valid workout date.");
    const entry = entryFor(schedule, day);
    const plan = template(schedule, day, entry.index);
    if (entry.manualRest || entry.index === 3 || !validItem(plan.items, itemIndex)) {
      throw new Error("Choose an exercise from today’s workout.");
    }
    const sets = normalizeSets(input, itemIndex);
    const item = plan.items[itemIndex];
    const changed = !same(prescription(item), sets);
    if (remember && changed) {
      const items = plan.items.slice();
      items[itemIndex] = { name: item.name, ...sets };
      customize(schedule, day, entry.index, { section: plan.section, items });
    } else if (changed) {
      entry.overrides ??= {};
      entry.overrides[itemIndex] = sets;
      save(schedule, day, entry);
    } else if (entry.overrides) {
      delete entry.overrides[itemIndex];
      if (!Object.keys(entry.overrides).length) delete entry.overrides;
    }
  }

  function remap(before, after) {
    // Remap by name after insertions and removals. Skip ambiguous duplicates
    // if the list changed, so an unrelated exercise is never marked complete.
    const names = items => items.map(item => item.name.toLowerCase());
    const oldNames = names(before);
    const newNames = names(after);
    if (oldNames.length === newNames.length && oldNames.every((name, i) => name === newNames[i])) return i => i;
    const unique = (list, name) => list.indexOf(name) === list.lastIndexOf(name);
    return i => {
      const name = oldNames[i];
      return unique(oldNames, name) && unique(newNames, name) ? newNames.indexOf(name) : -1;
    };
  }

  function customize(schedule, day, index, input) {
    checkSelection(day, index);
    if (day < schedule.start) throw new Error("Choose a date on or after the first workout.");
    const updated = normalize(input);
    const previous = template(schedule, day, index);
    const newIndex = remap(previous.items, updated.items);
    const revisions = schedule.routines?.[index] ?? {};
    const nextRevision = Object.keys(revisions).filter(date => date > day).sort()[0];
    for (const [date, entry] of Object.entries(schedule.days)) {
      if (date < day || (nextRevision && date >= nextRevision) || entry.index !== index) continue;
      entry.checked = entry.checked.map(newIndex).filter(i => i >= 0);
      if (entry.overrides) {
        const kept = {};
        for (const [key, sets] of Object.entries(entry.overrides)) {
          const i = newIndex(Number(key));
          if (i >= 0 && same(prescription(previous.items[key]), prescription(updated.items[i]))) kept[i] = sets;
        }
        if (Object.keys(kept).length) entry.overrides = kept;
        else delete entry.overrides;
      }
    }
    schedule.routines ??= {};
    schedule.routines[index] ??= {};
    schedule.routines[index][day] = updated;
  }

  return { create, get, toggle, rest, resume, reset, valid, routine, customize, switchTo, saveSets, maxDetailedSets };
})();

if (typeof window !== "undefined") window.Workout = Workout;
if (typeof module !== "undefined") module.exports = Workout;
