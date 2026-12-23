const test = require("node:test");
const assert = require("node:assert/strict");
const Workout = require("../workout.js");

const start = "2026-03-07";
const tomorrow = "2026-03-08";
const third = "2026-03-09";
const fourth = "2026-03-10";
const fifth = "2026-03-11";

test("calendar rotation includes an automatic rest day, regardless of missed days", () => {
  const plan = Workout.create(start);
  const week = [start, tomorrow, third, fourth, fifth].map(d => Workout.get(plan, d));
  assert.deepEqual(week.map(w => w.section), [
    "Upper Body", "Lower Body", "Core Strength", "Rest Day", "Upper Body",
  ]);
  assert.deepEqual(week.map(w => w.items.length), [4, 4, 4, 0, 4]);
  assert.equal(Workout.get(plan, "2026-04-10").index, 2);
  Workout.rest(plan, fourth);
  Workout.toggle(plan, fourth, 1);
  assert.deepEqual(plan.days, {});
  assert.equal(Workout.get(plan, "2026-03-06").index, 3);
});

test("each checklist persists by date and can be unchecked", () => {
  const plan = Workout.create(start);
  Workout.toggle(plan, start, 1);
  Workout.toggle(plan, start, 0);
  Workout.toggle(plan, start, 1);
  Workout.toggle(plan, start, 5);
  assert.deepEqual(Workout.get(plan, tomorrow).checked, []);
  assert.deepEqual(Workout.get(JSON.parse(JSON.stringify(plan)), start).checked, [0]);
});

test("manual rest pauses, undo restores, and consecutive breaks preserve the sequence", () => {
  const plan = Workout.create(start);
  Workout.toggle(plan, tomorrow, 1);
  Workout.rest(plan, tomorrow);
  Workout.rest(plan, tomorrow);
  Workout.toggle(plan, tomorrow, 3);
  assert.deepEqual(Workout.get(plan, tomorrow), {
    index: 3, section: "Rest Day", manualRest: true, items: [], checked: [],
  });
  assert.equal(Workout.get(plan, third).index, 1);
  Workout.resume(plan, tomorrow);
  assert.deepEqual(Workout.get(plan, tomorrow).checked, [1]);
  assert.equal(Workout.get(plan, third).index, 2);
  Workout.rest(plan, tomorrow);
  Workout.rest(plan, third);
  assert.equal(Workout.get(plan, fourth).index, 1);
  assert.equal(Workout.get(plan, fifth).index, 2);
  assert.equal(Workout.get(plan, "2026-03-12").index, 3);
  assert.equal(Workout.valid(plan), true);
});

test("reset restarts today and clears only today's progress", () => {
  const plan = Workout.create(start);
  Workout.toggle(plan, start, 1);
  Workout.toggle(plan, third, 2);
  Workout.rest(plan, third);
  Workout.reset(plan, third);
  assert.deepEqual(Workout.get(plan, start).checked, [1]);
  assert.deepEqual(Workout.get(plan, third), Workout.get(Workout.create(third), third));
  assert.equal(Workout.get(plan, fourth).index, 1);
  assert.equal(Workout.valid(plan), true);
});

test("manual rest and reset also work on first use and across leap day", () => {
  const plan = Workout.create("2028-02-28");
  Workout.rest(plan, plan.start);
  assert.equal(Workout.get(plan, "2028-02-29").index, 0);
  assert.equal(Workout.get(plan, "2028-03-01").index, 1);
  Workout.reset(plan, plan.start);
  assert.equal(Workout.get(plan, "2028-03-01").index, 2);
});

test("import rejects bad calendar dates and malformed checklists", () => {
  const plan = Workout.create(start);
  assert.equal(Workout.valid(plan), true);
  for (const bad of [null, {}, [], { start, days: [] }, { start: "2026-02-29", days: {} },
    { start, days: { yesterday: null } }]) {
    assert.equal(Workout.valid(bad), false);
  }
  Workout.toggle(plan, start, 1);
  for (const bad of [{ index: 4 }, { manualRest: 1 }, { checked: [0, 0] },
    { checked: "1" }, { checked: [-1] }, { checked: [4] }, { checked: [1.5] }]) {
    const invalid = { ...plan.days[start], ...bad };
    assert.equal(Workout.valid({ start, days: { [start]: invalid } }), false);
  }
});

const press = { name: "Bench press", sets: 3, reps: 10, unit: "reps", weight: 12.5, weightUnit: "kg" };
const custom = { section: "Push day", items: [press] };
const copy = value => JSON.parse(JSON.stringify(value));

test("legacy backups retain previous names, movements and checks after several edits", () => {
  const plan = { start, days: { [start]: { index: 0, manualRest: false, checked: [3] } } };
  assert.equal(Workout.valid(plan), true);
  const history = Workout.get(plan, start);
  assert.equal(history.items[3].name, "Dumbbell curl");
  Workout.customize(plan, tomorrow, 0, custom);
  assert.equal(Workout.get(plan, tomorrow).section, "Lower Body");
  Workout.toggle(plan, fifth, 0);
  const firstRevision = Workout.get(plan, fifth);
  assert.deepEqual(firstRevision.checked, [0]);
  assert.equal(firstRevision.section, "Push day");
  assert.deepEqual(firstRevision.items, [{ ...press, detail: "3 sets × 10 reps · 12.5 kg" }]);
  Workout.customize(plan, "2026-03-12", 0, { section: "Push B", items: [{ ...press, weight: 15 }] });
  const restored = copy(plan);
  assert.equal(Workout.valid(restored), true);
  assert.deepEqual(Workout.get(restored, start), history);
  assert.deepEqual(Workout.get(restored, fifth), firstRevision);
  assert.equal(Workout.get(restored, "2026-03-15").section, "Push B");
  assert.equal(Workout.get(restored, "2026-03-15").items[0].weight, 15);
  assert.deepEqual(Workout.get(restored, "2026-03-15").checked, []);
});

test("editable fields normalize form values and getters never expose writable templates", () => {
  const plan = Workout.create(start);
  const input = { section: "  Shoulders  ", items: [
    { name: "  Bench press  ", sets: " 3", reps: "10 ", weight: " 12.5 ", weightUnit: " kg " },
    { name: "Hold", sets: "1", reps: 20, unit: "sec per side", weight: "" },
    { name: "Raise", sets: 2, reps: "1", unit: "reps per side", weight: 0, weightUnit: "lb" },
  ] };
  Workout.customize(plan, start, 0, input);
  input.items[0].name = "Changed afterwards";
  const current = Workout.routine(plan, start, 0);
  assert.equal(current.section, "Shoulders");
  assert.deepEqual(current.items[0], { ...press, detail: "3 sets × 10 reps · 12.5 kg" });
  assert.equal(current.items[1].detail, "1 set × 20 sec per side");
  assert.equal(current.items[1].weight, null);
  assert.equal(current.items[2].detail, "2 sets × 1 rep per side · 0 lb");
  current.items[0].sets = 6;
  Workout.get(plan, start).items[0].weight = 22;
  assert.equal(Workout.get(plan, start).items[0].sets, 3);
  assert.equal(Workout.get(plan, start).items[0].weight, 12.5);
  assert.equal(Workout.valid(plan), true);
});

test("same-day edits match checks by name through insertion, removal, replacement and rest", () => {
  const plan = Workout.create(start);
  const upper = Workout.routine(plan, start, 0);
  Workout.toggle(plan, start, 0);
  Workout.toggle(plan, start, 3);
  upper.items.unshift(press);
  Workout.customize(plan, start, 0, upper);
  assert.deepEqual(Workout.get(plan, start).checked, [1, 4]);
  assert.equal(Workout.valid(plan), true);
  Workout.toggle(plan, start, 4);
  assert.deepEqual(Workout.get(plan, start).checked, [1]);
  Workout.toggle(plan, start, 4);
  Workout.rest(plan, start);
  upper.items = [{ ...upper.items[4], name: "DUMBBELL CURL", sets: 4 }, press];
  Workout.customize(plan, start, 0, upper);
  assert.equal(Workout.get(plan, start).manualRest, true);
  Workout.resume(plan, start);
  assert.deepEqual(Workout.get(plan, start).checked, [0]);
  upper.items[0].name = "Front raise";
  Workout.customize(plan, start, 0, upper);
  assert.deepEqual(Workout.get(plan, start).checked, []);
  Workout.toggle(plan, start, 1);
  upper.items.unshift(press);
  Workout.customize(plan, start, 0, upper);
  assert.deepEqual(Workout.get(plan, start).checked, []);
  assert.equal(Workout.valid(plan), true);
});

test("switching from an active or rest day starts a new rotation without losing templates or past results", () => {
  const plan = Workout.create(start);
  Workout.customize(plan, start, 0, custom);
  Workout.customize(plan, start, 2, { section: "Balance", items: [{ name: "Plank", sets: 2, reps: 30, unit: "sec" }] });
  Workout.toggle(plan, start, 0);
  Workout.toggle(plan, tomorrow, 2);
  Workout.switchTo(plan, tomorrow, 2);
  assert.equal(Workout.get(plan, tomorrow).section, "Balance");
  assert.deepEqual(Workout.get(plan, tomorrow).checked, []);
  assert.equal(Workout.get(plan, third).section, "Rest Day");
  Workout.switchTo(plan, third, 1);
  assert.equal(Workout.get(plan, third).section, "Lower Body");
  assert.equal(Workout.get(plan, fourth).section, "Balance");
  Workout.rest(plan, fourth);
  assert.equal(Workout.get(plan, fifth).section, "Balance");
  Workout.switchTo(plan, fourth, 0);
  assert.equal(Workout.get(plan, fourth).manualRest, false);
  assert.equal(Workout.get(plan, fifth).section, "Lower Body");
  Workout.reset(plan, fifth);
  assert.equal(Workout.get(plan, fifth).section, "Push day");
  assert.deepEqual(Workout.get(plan, start).checked, [0]);
  assert.equal(Workout.valid(copy(plan)), true);
});

test("invalid customization and switch inputs leave saved history untouched", () => {
  const plan = Workout.create(start);
  Workout.customize(plan, start, 1, custom);
  Workout.toggle(plan, tomorrow, 0);
  const previous = copy(plan);
  for (const bad of [null, {}, { ...custom, section: " " }, { ...custom, items: [] },
    ...[{ name: "" }, { sets: 0 }, { reps: 1.5 }, { sets: true }, { reps: "no" },
      { weight: "12 lb" }, { weight: NaN }, { weight: -1 }, { unit: "min" }, { weightUnit: "g" }]
      .map(fields => ({ ...custom, items: [{ ...press, ...fields }] }))]) {
    assert.throws(() => Workout.customize(plan, tomorrow, 1, bad), Error);
  }
  for (const [date, index] of [[start, 3], [start, -1], [start, "0"], ["2026-02-30", 0]]) {
    assert.throws(() => Workout.customize(plan, date, index, custom), Error);
    assert.throws(() => Workout.switchTo(plan, date, index), Error);
  }
  assert.deepEqual(plan, previous);
});

test("import validates dated templates and checks against the matching version", () => {
  const plan = Workout.create(start);
  Workout.toggle(plan, start, 3);
  Workout.customize(plan, third, 0, custom);
  Workout.toggle(plan, fifth, 0);
  assert.equal(Workout.valid(plan), true);
  for (const bad of [null, [], { 3: {} }, { 0: [] }, { 0: { bad: custom } },
    { 0: { "2026-03-06": custom } }, { 0: { [third]: { ...custom, items: [] } } },
    ...[{ sets: "3" }, { weight: "12" }, { name: " " }, { reps: 0 }, { unit: null },
      { weight: -2 }, { weightUnit: undefined }, { weightUnit: "oz" }, { detail: "fake" }]
      .map(fields => ({ 0: { [third]: { ...custom, items: [{ ...press, ...fields }] } } }))]) {
    assert.equal(Workout.valid({ ...plan, routines: bad }), false);
  }
  plan.days[fifth].checked = [3];
  assert.equal(Workout.valid(plan), false);
});

const varied = {
  sets: 3, unit: "reps", weightUnit: "lb",
  setDetails: [{ reps: 12, weight: null }, { reps: 10, weight: 12.5 }, { reps: 8, weight: 15 }],
};

test("different loads and counts are local to one exercise and day, even after restore", () => {
  const plan = Workout.create(start);
  const upper = Workout.routine(plan, start, 0);
  Workout.toggle(plan, start, 1);
  const input = { ...varied, sets: "3", setDetails: [
    { reps: "12", weight: " " }, { reps: "10", weight: "12.50" }, { reps: "8", weight: "15" },
  ] };
  Workout.saveSets(plan, start, 1, input);
  input.setDetails[1].weight = 50;
  const saved = copy(plan);
  assert.equal(Workout.valid(saved), true);
  const today = Workout.get(saved, start);
  assert.deepEqual(today.checked, [1]);
  assert.deepEqual(today.items[0], upper.items[0]);
  assert.deepEqual(today.items[1], { name: upper.items[1].name, ...varied, todayOnly: true,
    reps: 12, weight: null, detail: "12 reps · 10 reps × 12.5 lb · 8 reps × 15 lb" });
  today.items[1].setDetails[1].weight = 50;
  assert.deepEqual(Workout.get(saved, start).items[1].setDetails, varied.setDetails);
  assert.deepEqual(Workout.routine(saved, start, 0), upper);
  assert.deepEqual(Workout.get(saved, fifth).items, upper.items);
});

test("saving an exercise as the plan preserves other daily edits and earlier sessions", () => {
  const plan = Workout.create(start);
  Workout.saveSets(plan, start, 0, varied);
  const earlier = Workout.get(plan, start);
  Workout.saveSets(plan, fifth, 0, varied);
  Workout.saveSets(plan, fifth, 2, varied);
  Workout.toggle(plan, fifth, 0);
  const timed = { sets: 2, unit: "sec per side", weightUnit: "kg",
    setDetails: [{ reps: 20, weight: 0 }, { reps: 30, weight: ".5" }] };
  Workout.saveSets(plan, fifth, 0, timed, true);
  const saved = copy(plan);
  const today = Workout.get(saved, fifth);
  assert.equal(Workout.valid(saved), true);
  assert.deepEqual(Workout.get(saved, start), earlier);
  assert.deepEqual(today.checked, [0]);
  assert.equal(today.items[0].todayOnly, undefined);
  assert.equal(today.items[0].detail, "20 sec per side × 0 kg · 30 sec per side × 0.5 kg");
  assert.equal(today.items[2].todayOnly, true);
  const next = Workout.get(saved, "2026-03-15");
  assert.deepEqual(next.items[0], today.items[0]);
  assert.equal(next.items[2].setDetails, undefined);
  Workout.routine(saved, fifth, 0).items[0].setDetails[0].reps = 99;
  assert.deepEqual(Workout.get(saved, fifth), today);
});

test("uniform rows collapse to the legacy format and matching rows restore the plan", () => {
  const plan = Workout.create(start);
  Workout.customize(plan, start, 0, custom);
  const repeated = { sets: 3, setDetails: Array(3).fill({ reps: 10, weight: 12.5 }) };
  Workout.saveSets(plan, start, 0, varied);
  Workout.saveSets(plan, start, 0, repeated);
  assert.equal(plan.days[start].overrides, undefined);
  assert.deepEqual(Workout.get(plan, start).items[0], { ...press, detail: "3 sets × 10 reps · 12.5 kg" });
  Workout.saveSets(plan, start, 0, varied, true);
  Workout.saveSets(plan, start, 0, repeated);
  assert.equal(Workout.get(plan, start).items[0].setDetails, undefined);
  assert.equal(Workout.get(plan, start).items[0].todayOnly, true);
  Workout.saveSets(plan, start, 0, varied, true);
  assert.equal(plan.days[start].overrides, undefined);
  assert.equal(Workout.valid(plan), true);
});

test("overrides follow exercises on reorder, survive rest and clear on explicit changes", () => {
  const plan = Workout.create(start);
  const upper = Workout.routine(plan, start, 0);
  Workout.saveSets(plan, start, 0, varied);
  Workout.saveSets(plan, start, 2, varied);
  Workout.toggle(plan, start, 2);
  Workout.rest(plan, start);
  upper.items.unshift(press);
  upper.items[1].weight = 20;
  Workout.customize(plan, start, 0, upper);
  assert.equal(Workout.valid(plan), true);
  assert.deepEqual(Workout.get(plan, start).items, []);
  Workout.resume(plan, start);
  const today = Workout.get(plan, start);
  assert.deepEqual(today.checked, [3]);
  assert.equal(today.items[1].weight, 20);
  assert.equal(today.items[1].todayOnly, undefined);
  assert.deepEqual(today.items[3].setDetails, varied.setDetails);
  Workout.switchTo(plan, start, 1);
  assert.equal(plan.days[start].overrides, undefined);
  Workout.saveSets(plan, start, 0, varied);
  Workout.reset(plan, start);
  assert.equal(plan.days[start].overrides, undefined);
  assert.equal(Workout.valid(plan), true);
});

test("invalid set inputs, rest days, and missing exercises never write changes", () => {
  const plan = Workout.create(start);
  Workout.saveSets(plan, start, 1, varied);
  Workout.rest(plan, tomorrow);
  const original = copy(plan);
  for (const [date, i] of [[tomorrow, 0], [fourth, -1], [fifth, 0], [start, 4], ["invalid", 0]]) {
    assert.throws(() => Workout.saveSets(plan, date, i, varied), Error);
  }
  for (const setDetails of [[], null, [1], "12", [null, null, null],
    ...[{ reps: 0 }, { reps: 1.5 }, { weight: -1 }, { weight: Infinity }, { weight: "1kg" },
      { weight: false }].map(bad => Array(3).fill({ reps: 12, ...bad }))]) {
    for (const remember of [false, true]) {
      assert.throws(() => Workout.saveSets(plan, start, 1, { ...varied, setDetails }, remember), Error);
    }
  }
  assert.deepEqual(plan, original);
});

test("only individual rows are limited, leaving large legacy set counts intact", () => {
  const plan = Workout.create(start);
  const sets = Workout.maxDetailedSets;
  assert.equal(sets, 100);
  Workout.saveSets(plan, start, 0, { ...press, sets: sets + 1 }, true);
  assert.equal(Workout.get(plan, start).items[0].sets, sets + 1);
  const setDetails = Array.from({ length: sets }, (_, i) => ({ reps: 2, weight: i }));
  Workout.saveSets(plan, start, 0, { sets, setDetails });
  setDetails.push({ reps: 1, weight: 2 });
  assert.throws(() => Workout.saveSets(plan, start, 0, { sets: sets + 1, setDetails }), Error);
  assert.equal(Workout.get(plan, start).items[0].setDetails.length, sets);
  assert.equal(Workout.valid(copy(plan)), true);
});

test("backup validation checks each saved row, summary and override index", () => {
  const plan = Workout.create(start);
  Workout.saveSets(plan, start, 0, varied, true);
  Workout.saveSets(plan, start, 1, varied);
  assert.equal(Workout.valid(copy(plan)), true);
  const data = plan.days[start].overrides[1];
  for (const overrides of [null, [], { "01": data }, { 4: data }, { "-1": data }, { 1: null }]) {
    const invalid = copy(plan);
    invalid.days[start].overrides = overrides;
    assert.equal(Workout.valid(invalid), false);
  }
  for (const bad of [{ sets: 1 }, { weight: 80 }, { reps: 1 }, { setDetails: "invalid" },
    ...[{ reps: "10" }, { weight: "12.5" }, { unit: "sec" }, { weight: -1 }].map(change => {
      const setDetails = copy(varied.setDetails);
      Object.assign(setDetails[1], change);
      return { setDetails };
    })]) {
    const template = copy(plan);
    Object.assign(template.routines[0][start].items[0], bad);
    assert.equal(Workout.valid(template), false);
    const session = copy(plan);
    Object.assign(session.days[start].overrides[1], bad);
    assert.equal(Workout.valid(session), false);
  }
});
