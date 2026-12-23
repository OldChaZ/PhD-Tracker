const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const read = name => fs.readFileSync(path.join(__dirname, "..", name), "utf8");
function simulate(platform, embedded = false) {
  const window = new EventTarget();
  window.top = embedded ? {} : window;
  window.scrollTo = () => {};
  const document = new EventTarget();
  document.querySelector = () => document.modal;
  const location = {hash:""};
  const messages = [];
  const native = {postMessage:raw => messages.push(JSON.parse(raw))};
  if (platform === "ios") window.webkit = {messageHandlers:{phd:native}};
  const navigator = {userAgent:platform === "android" ? "WebView PhDTracker/Android" : "Browser"};
  vm.runInNewContext(read("mobile.js"), {window, document, location, navigator, Event});
  return {api:window.PhDMobile, messages, window, document, location, native};
}

test("regular browsers and embedded frames keep their existing behavior", () => {
  assert.equal(simulate("browser").api, undefined);
  assert.equal(simulate("ios", true).api, undefined);
  assert.equal(simulate("android", true).api, undefined);
});

test("Android queues a schedule until its message port arrives, then updates only on changes", () => {
  const {window, api, messages, native} = simulate("android");
  const rules = [{area:"exercise", time:"23:59", skipToday:false, restDays:["2026-12-24"]}];
  const schedule = (day, end = 0) => api.schedule(rules, end, true, day);
  schedule("2026-12-22");
  assert.deepEqual(messages, []);
  window.PhDAndroid = native;
  window.dispatchEvent(new Event("phd-android-ready"));
  window.dispatchEvent(new Event("phd-android-ready"));
  schedule("2026-12-22");
  assert.deepEqual(messages, [{action:"permission"},{action:"schedule", daily:rules, timer:0, sound:true}]);
  schedule("2026-12-23");
  schedule("2026-12-23", 123456);
  api.schedule([], 0, false, "2026-12-23");
  assert.equal(messages.length, 5);
  assert.equal(messages[3].timer, 123456);
  assert.deepEqual(messages[4], {action:"schedule", daily:[], timer:0, sound:false});
});

test("the iPhone checks permission without prompting until requested and rechecks on return", async () => {
  const {api, messages, document} = simulate("ios");
  assert.deepEqual(messages, [{action:"permission"}]);
  const result = api.request();
  api.permissionChanged("unsupported");
  assert.equal(api.permission, "default");
  document.dispatchEvent(new Event("visibilitychange"));
  assert.deepEqual(messages.at(-1), {action:"request"});
  api.permissionChanged("granted");
  assert.equal(await result, "granted");
  api.test();
  document.dispatchEvent(new Event("visibilitychange"));
  assert.deepEqual(messages.slice(2), [{action:"test"}, {action:"permission"}]);
  api.permissionChanged("denied");
  assert.equal(api.permission, "denied");
});

test("both kinds of export preserve quotes, line breaks and non-Latin text", () => {
  const {api, messages} = simulate("ios");
  const content = JSON.stringify({title:'《书》 "Reading"', nextStep:"Read\nChapter 2"});
  api.export(content, "json");
  api.export("BEGIN:VCALENDAR\r\nEND:VCALENDAR", "ics");
  assert.deepEqual(messages.slice(1), [
    {action:"export", format:"json", content},
    {action:"export", format:"ics", content:"BEGIN:VCALENDAR\r\nEND:VCALENDAR"}
  ]);
});

test("a notification respects open drafts and back exits the modal before the page", () => {
  const {api, location, document} = simulate("android");
  api.open("not-a-page");
  assert.equal(location.hash, "");
  api.open("writing");
  document.modal = {querySelector:() => null, close:() => { document.modal = null; }};
  api.open("reading");
  assert.equal(location.hash, "writing");
  assert.equal(api.back(), true);
  assert.equal(document.modal, null);
  assert.equal(location.hash, "writing");
  assert.equal(api.back(), true);
  assert.equal(location.hash, "overview");
  location.hash = "#overview";
  assert.equal(api.back(), false);
  api.open("conference");
  assert.equal(location.hash, "conference");
  assert.equal(api.back(), true);
  assert.equal(location.hash, "overview");
});

test("the bundled license and version agree with the public files and both apps", () => {
  const html = read("index.html");
  const notice = html.match(/<template id="license-text">([\s\S]*?)<\/template>/);
  assert.equal(notice[1].trim(), read("LICENSE").trim());
  const version = read("android/app/build.gradle").match(/versionName '([^']+)'/)[1];
  assert.ok(read("app.js").includes("PhD Tracker " + version + " · MIT License"));
  assert.ok(read("sw.js").includes("phd-tracker-v" + version));
  assert.ok(read("ios/PhDTracker.xcodeproj/project.pbxproj").includes("MARKETING_VERSION = " + version + ";"));
});

test("both native projects include every shared offline asset", () => {
  const assets = JSON.parse(read("sw.js").match(/const files = (\[[^;]+\])/)[1]);
  const gradle = read("android/app/build.gradle");
  const android = read("android/app/src/main/java/org/phdtracker/app/MainActivity.java");
  const ios = read("ios/PhDTracker.xcodeproj/project.pbxproj");
  for (const asset of assets.filter(name => name !== "./")) {
    assert.ok(gradle.includes("'" + asset + "'"), "Gradle must copy " + asset);
    assert.ok(android.includes('case "' + asset + '"'), "WebView must serve " + asset);
    assert.ok(ios.includes(asset + " in Resources"), "Xcode must copy " + asset);
  }
});
