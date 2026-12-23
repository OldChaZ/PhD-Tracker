const test = require("node:test");
const assert = require("node:assert/strict");
const Progress = require("../progress.js");
const book = { type: "book", title: "How to Write a Thesis", target: 200 };
const thesis = { type: "thesis", title: "Dissertation", target: 75000 };
const article = { type: "article", title: "Paper", target: 5000 };
const readingPaper = { type: "paper", title: "Paper", author: "M. Chen", year: 2022, target: 20 };
const leap = "2024-02-29";

test("journal reading tracks pages independently of writing and the overall goal", () => {
  const projects = [];
  const paper = Progress.add(projects, {
    ...readingPaper, title: " Paper ", author: " M. Chen ", year: " 2022 ", target: "20", initial: "4"
  });
  assert.equal(Progress.isReading(paper), true);
  assert.equal(Progress.isReading(book), true);
  assert.equal(Progress.isReading(article), false);
  assert.equal(Progress.isReading(thesis), false);
  assert.deepEqual(paper, { ...readingPaper, id: paper.id, initial: 4, logs: {}, nextStep: "" });
  const writing = Progress.add(projects, { ...article, initial: 1000 });
  Progress.log(paper, leap, "8");
  assert.equal(Progress.percent(paper), 60);
  Progress.setDay(paper, leap, 16);
  assert.equal(Progress.percent(paper), 100);
  assert.equal(Progress.total(writing), 1000);
  const overall = Progress.overall(projects, [paper.id, writing.id]);
  assert.deepEqual(overall.articles, [writing]);
  assert.equal(overall.percent, 5);
  Progress.edit(projects, paper.id, { type: "article", year: "2023", nextStep: " Check references " });
  assert.equal(paper.type, "paper");
  assert.equal(paper.year, 2023);
  assert.equal(paper.nextStep, "Check references");
  assert.equal(paper.logs[leap], 16);
  assert.equal(Progress.valid(JSON.parse(JSON.stringify(projects))), true);
});

test("journal reading requires bibliographic details and caps page logs without changing records on errors", () => {
  const projects = [];
  const paper = Progress.add(projects, { ...readingPaper, initial: 10 });
  Progress.log(paper, leap, 8);
  const before = structuredClone(projects);
  for (const fields of [
    { title: " " }, { author: "" }, { author: " \n" }, { author: 3 }, { author: null },
    { year: undefined }, { year: 999 }, { year: 10000 }, { year: 2000.5 }, { year: "02022" },
    { year: "2e03" }, { year: [2022] }, { year: null }, { target: 0 }, { initial: 21 }
  ]) {
    assert.throws(() => Progress.add(projects, { ...readingPaper, ...fields }));
    assert.throws(() => Progress.edit(projects, paper.id, fields));
    assert.equal(Progress.valid([{ ...paper, ...fields }]), false);
  }
  assert.equal(Progress.valid([{ ...paper, year: "2022" }]), false);
  assert.equal(Progress.valid([{ ...paper, logs: { [leap]: 11 } }]), false);
  assert.throws(() => Progress.log(paper, leap, 3), /cannot exceed this article/);
  assert.throws(() => Progress.setDay(paper, leap, 11), /cannot exceed/);
  assert.throws(() => Progress.edit(projects, paper.id, { target: 17 }), /cannot exceed/);
  assert.deepEqual(projects, before);
});

test("books and articles are independent, a second thesis is rejected", () => {
  const projects = [];
  for (let i = 0; i < 100; i++) {
    Progress.add(projects, book);
    Progress.add(projects, article);
  }
  Progress.add(projects, thesis);
  assert.throws(() => Progress.add(projects, thesis), /already have a thesis/);
  assert.equal(projects.length, 201);
  Progress.log(projects[0], leap, 12);
  assert.equal(Progress.total(projects[2]), 0);
  assert.equal(Progress.valid(JSON.parse(JSON.stringify(projects))), true);
});

test("form values, initial count, repeat logs, corrections and removal", () => {
  const item = Progress.add([], { ...book, target: " 200 ", author: " Umberto Eco ", initial: "30" });
  assert.equal(item.author, "Umberto Eco");
  assert.equal(item.target, 200);
  assert.equal(Progress.percent(item), 15);
  Progress.log(item, leap, "20");
  Progress.log(item, leap, 15);
  Progress.log(item, "2024-03-01", 35);
  assert.equal(item.logs[leap], 35);
  assert.equal(Progress.percent(item), 50);
  Progress.setDay(item, leap, "40");
  assert.equal(Progress.total(item), 105);
  Progress.setDay(item, leap, 0);
  assert.deepEqual(item.logs, { "2024-03-01": 35 });
  assert.equal(Progress.total(item), 65);
});

test("edits keep the original item, logs, id and category", () => {
  const projects = [];
  const item = Progress.add(projects, { ...article, initial: "" });
  const { id, logs } = item;
  Progress.log(item, leap, 1000);
  const edited = Progress.edit(projects, id, { title: " new title ", id: "x", logs: {}, type: "thesis", target: 3000 });
  assert.strictEqual(item, edited);
  assert.strictEqual(item.logs, logs);
  assert.equal(item.id, id);
  assert.equal(item.type, "article");
  assert.equal(item.title, "new title");
  assert.equal(Progress.percent(item), 33.3);
  assert.throws(() => Progress.edit(projects, "missing", { title: "other" }));
});

test("books, thesis and articles keep independent next steps through edits and daily logs", () => {
  const projects = [];
  const notes = ["Read chapter 4", "Check citations", "Outline results", "Edit abstract", "Review figures"];
  [book, book, thesis, article, article].forEach((fields, i) => {
    const item = Progress.add(projects, { ...fields, nextStep: "  " + notes[i] + "\n" });
    Progress.edit(projects, item.id, { title: "New title" });
    Progress.log(item, leap, 10);
    Progress.setDay(item, leap, 5);
  });
  assert.deepEqual(projects.map(item => item.nextStep), notes);
  const updated = "Review methods\n\n  Compare samples\n" + "字".repeat(10000);
  Progress.edit(projects, projects[3].id, { nextStep: "\n " + updated + "  " });
  notes[3] = updated;
  assert.deepEqual(projects.map(item => item.nextStep), notes);
  assert.equal(Progress.total(projects[3]), 5);
  const backup = JSON.parse(JSON.stringify(projects));
  assert.equal(Progress.valid(backup), true);
  assert.deepEqual(backup.map(item => item.nextStep), notes);
});

test("next steps are optional, compatible with older backups and clearable", () => {
  const projects = [];
  const item = Progress.add(projects, book);
  assert.equal(item.nextStep, "");
  delete item.nextStep;
  assert.equal(Progress.valid(projects), true);
  for (const blank of ["", " \n\t "]) {
    Progress.edit(projects, item.id, { nextStep: "Continue reading" });
    Progress.edit(projects, item.id, { nextStep: blank });
    assert.equal(item.nextStep, "");
    assert.equal(Progress.valid(projects), true);
  }
});

test("non-text next steps invalidate backups and never change existing projects", () => {
  const projects = [];
  const item = Progress.add(projects, { ...thesis, nextStep: "Proofread" });
  const before = structuredClone(projects);
  for (const nextStep of [null, 42, true, [], { note: "Draft" }]) {
    assert.equal(Progress.valid([{ ...item, nextStep }]), false);
    assert.throws(() => Progress.add(projects, { ...book, nextStep }), /next step/);
    assert.throws(() => Progress.edit(projects, item.id, { title: "Changed", nextStep }), /next step/);
  }
  assert.deepEqual(projects, before);
});

test("book length cannot fall below pages completed and invalid requests leave no changes", () => {
  const projects = [];
  const item = Progress.add(projects, { ...book, initial: 90 });
  Progress.log(item, leap, 110);
  assert.equal(Progress.percent(item), 100);
  const snapshot = structuredClone(projects);
  assert.throws(() => Progress.log(item, leap, 1), /cannot exceed/);
  assert.throws(() => Progress.setDay(item, leap, 120));
  assert.throws(() => Progress.edit(projects, item.id, { title: "new", target: 190 }));
  assert.throws(() => Progress.edit(projects, item.id, { initial: 91 }));
  assert.throws(() => Progress.add(projects, { ...book, initial: 201 }));
  assert.deepEqual(projects, snapshot);
});

test("word counts may exceed goals and only reach 100% at the goal", () => {
  const item = Progress.add([], { ...thesis, initial: 74999 });
  assert.equal(Progress.percent(item), 99.9);
  Progress.log(item, leap, 1);
  assert.equal(Progress.percent(item), 100);
  Progress.log(item, leap, 7500);
  assert.equal(Progress.percent(item), 110);
  assert.equal(Progress.valid([item]), true);
});

test("whole numbers only and valid local days through today", () => {
  const item = Progress.add([], article);
  for (const amount of [0, "", " ", "1.2", "1e3", null, true, -10, NaN, Infinity, 2 ** 53]) {
    assert.throws(() => Progress.log(item, leap, amount));
    assert.throws(() => Progress.add([], { ...article, target: amount }));
  }
  for (const day of ["2024-04-31", "2023-02-29", "2024-1-1", "9999-01-01", "unknown"]) {
    assert.throws(() => Progress.log(item, day, 1));
  }
  assert.deepEqual(item.logs, {});
  const now = new Date();
  const today = new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  Progress.log(item, today, 5);
  assert.equal(item.logs[today], 5);
});

test("moving across midnight keeps saved entries while new future dates stay blocked", () => {
  const entry = Progress.add([], book);
  const now = new Date();
  const tomorrow = new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate() + 1))
    .toISOString().slice(0, 10);
  entry.logs[tomorrow] = 8;
  assert.ok(Progress.valid([entry]));
  assert.throws(() => Progress.log(entry, tomorrow, 1), /earlier date/);
  assert.throws(() => Progress.setDay(entry, tomorrow, 0), /earlier date/);
  assert.equal(Progress.total(entry), 8);
});

test("malformed backups fail validation without throwing", () => {
  const item = Progress.add([], thesis);
  assert.equal(Progress.valid([]), true);
  for (const projects of [null, {}, [null], [item, item], [item, { ...item, id: "other" }]]) {
    assert.equal(Progress.valid(projects), false);
  }
  for (const fields of [
    { target: "10" }, { target: 0 }, { title: "   " }, { initial: -1 }, { type: "other" },
    { logs: [] }, { logs: null }, { logs: { [leap]: "10" } }, { logs: { "2025-02-30": 8 } },
    { logs: { [leap]: 0 } }, { type: "book", initial: 80000 }, { id: "<bad>" }
  ]) {
    assert.equal(Progress.valid([{ ...item, ...fields }]), false);
  }
});

test("overall keeps empty slots at zero and caps each writing project separately", () => {
  const projects = [];
  Progress.add(projects, { ...book, initial: book.target });
  assert.deepEqual(Progress.overall(projects), {
    percent: 0, message: "Hello, Rookie", thesis: null, articles: []
  });
  const paper = Progress.add(projects, { ...article, initial: article.target * 3 });
  assert.deepEqual(Progress.overall(projects), {
    percent: 25, message: "Keep It Up", thesis: null, articles: [paper]
  });
  const dissertation = Progress.add(projects, { ...thesis, initial: thesis.target * 2 });
  assert.equal(Progress.overall([dissertation]).percent, 50);
  assert.equal(Progress.overall(projects).percent, 75);
  Progress.add(projects, { ...article, initial: article.target + 1 });
  assert.deepEqual(Progress.overall(projects), {
    percent: 100, message: "Hey Doc", thesis: dissertation, articles: [paper, projects[3]]
  });
});

test("overall follows chosen article order, ignores duplicates and fills deleted slots", () => {
  const projects = [];
  const one = Progress.add(projects, { ...article, initial: 1000 });
  const two = Progress.add(projects, { ...article, initial: 2000 });
  const three = Progress.add(projects, { ...article, initial: 3000 });
  const four = Progress.add(projects, { ...article, initial: 4000 });
  const other = Progress.add(projects, book);
  assert.deepEqual(Progress.overall(projects).articles, [one, two]);
  assert.deepEqual(Progress.overall(projects, [four.id]).articles, [four, one]);
  const ids = [other.id, four.id, four.id, three.id, one.id];
  const picked = Progress.overall(projects, ids);
  assert.deepEqual(picked.articles, [four, three]);
  assert.equal(picked.percent, 35);
  const saved = [four.id, three.id];
  projects.splice(3, 1);
  assert.deepEqual(Progress.overall(projects, saved).articles, [three, one]);
  projects.splice(2, 1);
  assert.deepEqual(Progress.overall(projects, saved).articles, [one, two]);
});

test("overall switches messages exactly at each milestone, including the last word", () => {
  const projects = [];
  for (const fields of [thesis, article, article]) Progress.add(projects, { ...fields, target: 100000 });
  const labels = ["Hello, Rookie", "Keep It Up", "Getting There", "Not Too Far", "Almost!", "Hey Doc"];
  for (let i = 1; i <= 5; i++) {
    for (const item of projects) Progress.setDay(item, leap, i * 20000);
    Progress.setDay(projects[2], leap, i * 20000 - 1);
    assert.equal(Progress.overall(projects).percent, i * 20 - 0.01);
    assert.equal(Progress.overall(projects).message, labels[i - 1]);
    Progress.log(projects[2], leap, 1);
    assert.equal(Progress.overall(projects).percent, i * 20);
    assert.equal(Progress.overall(projects).message, labels[i]);
  }
});

test("overall truncates only after summing different fractions and preserves very small gaps", () => {
  const projects = [];
  Progress.add(projects, { ...thesis, target: 3, initial: 1 });
  assert.equal(Progress.overall(projects).percent, 16.66);
  Progress.add(projects, { ...article, target: 15, initial: 2 });
  assert.equal(Progress.overall(projects).percent, 20);
  assert.equal(Progress.overall(projects).message, "Keep It Up");
  Progress.add(projects, article);
  for (const item of projects) {
    Progress.edit(projects, item.id, { target: Number.MAX_SAFE_INTEGER, initial: Number.MAX_SAFE_INTEGER });
  }
  Progress.edit(projects, projects[1].id, { initial: Number.MAX_SAFE_INTEGER - 1 });
  assert.equal(Progress.overall(projects).percent, 99.99);
  assert.equal(Progress.overall(projects).message, "Almost!");
});
