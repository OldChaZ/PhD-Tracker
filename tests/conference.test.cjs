const test = require("node:test");
const assert = require("node:assert/strict");
const Progress = require("../progress.js");

const conference = { name: "Methods Forum", location: "会议厅", year: 2024, host: "Graduate School" };

test("Overview counts each conference once across all years and supports older backups", () => {
  assert.deepEqual(Progress.conferenceCounts(), {speaker:0, attendee:0});
  assert.deepEqual(Progress.conferenceCounts([]), {speaker:0, attendee:0});
  const records = [
    {...conference, id:"first"},
    {...conference, id:"second", year:2023, speech:"  "},
    {...conference, id:"third", year:2025, speech:"Visual methods"}
  ];
  assert.ok(Progress.validConferences(records));
  assert.deepEqual(Progress.conferenceCounts(records), {speaker:1, attendee:2});
  Progress.editConference(records, "first", {speech:"Fieldwork"});
  assert.deepEqual(Progress.conferenceCounts(records), {speaker:2, attendee:1});
  Progress.editConference(records, "third", {speech:""});
  records.splice(1,1);
  assert.deepEqual(Progress.conferenceCounts(records), {speaker:1, attendee:1});
});

test("conference attendance and presentations round-trip with an optional speech title", () => {
  const records = [];
  const attendee = Progress.addConference(records, { ...conference, name: " Methods Forum ", year: "2024" });
  const talk = Progress.addConference(records, {
    ...conference, location: " Online ", host: " Open Research Group ", speech: " Writing across languages "
  });
  assert.notEqual(attendee.id, talk.id);
  assert.deepEqual(attendee, { ...conference, id: attendee.id, speech: "" });
  assert.deepEqual(talk, {
    ...conference, id: talk.id, location: "Online", host: "Open Research Group", speech: "Writing across languages"
  });
  assert.equal(Progress.validConferences(JSON.parse(JSON.stringify(records))), true);
  const { id } = talk;
  const changed = Progress.editConference(records, id, { id: "replacement", year: "2025", speech: " " });
  assert.equal(changed, talk);
  assert.equal(talk.id, id);
  assert.equal(talk.year, 2025);
  assert.equal(talk.speech, "");
  assert.equal(attendee.year, 2024);
  Progress.editConference(records, attendee.id, { speech: "Opening talk" });
  assert.equal(attendee.speech, "Opening talk");
});

test("conference validation rejects malformed fields and failed edits without data loss", () => {
  const records = [];
  const item = Progress.addConference(records, conference);
  const before = structuredClone(records);
  for (const fields of [
    { name: " " }, { location: "" }, { host: "  " }, { host: 3 }, { location: {} }, { name: null },
    { year: undefined }, { year: 999 }, { year: 2024.5 }, { year: "20230" }, { year: "2e03" },
    { year: [2024] }, { year: false }, { speech: null }, { speech: ["talk"] }, { speech: 1 }
  ]) {
    assert.throws(() => Progress.addConference(records, { ...conference, ...fields }));
    assert.throws(() => Progress.editConference(records, item.id, fields));
    assert.equal(Progress.validConferences([{ ...item, ...fields }]), false);
  }
  assert.throws(() => Progress.editConference(records, "absent", conference));
  assert.deepEqual(records, before);
  assert.equal(Progress.validConferences([]), true);
  for (const bad of [
    null, {}, [null], [item, item], [{ ...item, year: "2024" }], [conference],
    [{ ...item, id: "" }], [{ ...item, id: "<invalid>" }]
  ]) assert.equal(Progress.validConferences(bad), false);
});
