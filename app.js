(() => {
  "use strict";
  const $ = selector => document.querySelector(selector);
  const main = $("#main");
  const modal = $("#modal");
  const storageKey = "phd-tracker.v1";
  const number = n => n.toLocaleString("en-US");
  const escape = value => String(value ?? "").replace(/[&<>"']/g, c =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const isoDay = date => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
  const localToday = () => isoDay(new Date());
  const dateOf = day => new Date(day + "T12:00:00");
  const shift = (day, n) => {
    const date = dateOf(day);
    date.setDate(date.getDate() + n);
    return isoDay(date);
  };
  const format = (day, options = { month: "short", day: "numeric" }) =>
    dateOf(day).toLocaleDateString("en-US", options);
  const fullDate = day => format(day, { weekday: "long", month: "long", day: "numeric", year: "numeric" });
  const units = (n, unit) => `${number(n)} ${unit}${n === 1 ? "" : "s"}`;
  const pages = { overview: "Overview", reading: "Reading", writing: "Writing", exercise: "Exercise", conference: "Conference" };
  const types = { book: "book", paper: "journal article", thesis: "thesis", article: "journal article" };
  const folderThreshold = 5;
  const getPage = () => Object.hasOwn(pages, location.hash.slice(1)) ? location.hash.slice(1) : "overview";
  let today = localToday();
  let greetingHour = new Date().getHours();
  let week = 0;
  let showAllSteps = false;
  let state;
  let lastSaved;
  let storageWarning = "";
  let toastTimer;
  const icons = {
    attendee: '<circle cx="12" cy="7" r="4"/><path d="M4 21v-2a7 7 0 0 1 7-6h2a7 7 0 0 1 7 6v2Z"/>',
    conference: '<rect x="8.5" y="2" width="7" height="12" rx="3.5"/><path d="M5 10a7 7 0 0 0 14 0m-7 7v5m-4 0h8"/>',
    location: '<path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.7"/>',
    host: '<path d="M2 9 12 3l10 6H2Zm3 3v6m5-6v6m4-6v6m5-6v6M2 21h20"/>',
    folder: '<path d="M2 7a2 2 0 0 1 2-2h5l3 3h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2ZM2 11h20"/>',
    paper: '<path d="M5 2h9l5 5v15H5ZM14 2v6h5M8.5 12h7m-7 4h5"/>',
    bell: '<path d="M5.5 10a6.5 6.5 0 0 1 13 0c0 5 2.5 6 2.5 7H3c0-1 2.5-2 2.5-7ZM10 20a2.4 2.4 0 0 0 4 0M12 2v1.5"/>',
    timer: '<circle cx="12" cy="14" r="8"/><path d="M10 2h4m-2 0v4m6 2 2-2m-8 8 3-4"/>',
    play: '<path d="M6 4v16l13-8Z" fill="currentColor"/>',
    pause: '<path d="M8 5v14m8-14v14" stroke-width="3"/>',
    muted: '<path d="M3 9v6h4l5 4V5L7 9Zm13 1 5 5m0-5-5 5"/>',
    sound: '<path d="M3 9v6h4l5 4V5L7 9Zm13-1a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14"/>',
    overview: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
    reading: '<path d="M12 6Q8 3 2 4.5v15Q8 18 12 21q4-3 10-1.5v-15Q16 3 12 6v15"/>',
    writing: '<path d="m15 5 4 4M4 16 17 3q1.5-1.5 3 0l1 1q1.5 1.5 0 3L8 20l-5 1zM14 21h7"/>',
    bookmark: '<path d="M6 3h12a1 1 0 0 1 1 1v17l-7-4.5L5 21V4a1 1 0 0 1 1-1Z"/>',
    exercise: '<g transform="rotate(-45 12 12)"><rect x="4" y="5" width="3.5" height="14" rx="1.2"/><rect x="16.5" y="5" width="3.5" height="14" rx="1.2"/><path d="M7.5 10.5h9m-9 3h9M1 9v6h3V9zM20 9v6h3V9z"/></g>',
    calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7.5 3v4m9-4v4M3 10h18"/>',
    gear: '<circle cx="12" cy="12" r="3.25"/><path d="m9.5 4 .6-2h3.8l.6 2 2.2 1.3 2.2-.5 1.9 3.4-1.5 1.7v3.9l1.5 1.9-1.9 3.4-2.2-.5-2.2 1.3-.6 2.1h-3.8l-.6-2.1-2.2-1.3-2.2.5-1.9-3.4 1.5-1.9V9.9L3.2 8.2l1.9-3.4 2.2.5z"/>',
    arrow: '<path d="M4 12h16m-6-6 6 6-6 6"/>',
    up: '<path d="M5 19 19 5M6 5h13v13"/>',
    next: '<path d="m9 6 6 6-6 6"/>',
    back: '<path d="m15 6-6 6 6 6"/>',
    plus: '<path d="M5 12h14M12 5v14"/>',
    minus: '<circle cx="12" cy="12" r="9"/><path d="M8 12h8"/>',
    sets: '<path d="M4 7h6m4 0h6M4 17h2m4 0h10"/><circle cx="12" cy="7" r="2"/><circle cx="8" cy="17" r="2"/>',
    swap: '<path d="M3 7h17l-4-4M21 17H4l4 4"/>',
    spark: '<path d="M10 4c.9 6.5 2.6 8.1 8 9-5.4.9-7.1 2.5-8 9-.9-6.5-2.6-8.1-8-9 5.4-.9 7.1-2.5 8-9ZM19 2v6m-3-3h6"/>',
    trash: '<path d="M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15m-9 4v7m4-7v7"/>',
    close: '<path d="m6 6 12 12m0-12L6 18"/>',
    check: '<path d="m4 12 5 5L20 6"/>',
    clock: '<path d="M3 5v5h5m-5 0a9 9 0 1 1 .7 6M12 7v5l3 2"/>',
    moon: '<path d="M21 13A9 9 0 1 1 11 3a8 8 0 0 0 10 10Z"/>',
    download: '<path d="M12 3v12l5-5m-5 5-5-5M4 16v5h16v-5"/>',
    upload: '<path d="M12 15V3l5 5m-5-5L7 8M4 16v5h16v-5"/>'
  };
  const icon = (name, size = 19) => `<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${icons[name]}</svg>`;
  const symbol = (action, name, label, extra = "") =>
    `<button type="button" data-act="${action}" class="symbol" title="${escape(label)}" aria-label="${escape(label)}" ${extra}>${icon(name)}</button>`;
  const button = (action, label, css = "btn", extra = "") =>
    `<button type="button" class="${css}" data-act="${action}" ${extra}>${label}</button>`;
  const spot = area => `<span aria-hidden="true" class="spot ${area}"></span>`;
  const readingItems = () => state.projects.filter(Progress.isReading);
  const texts = () => state.projects.filter(p => !Progress.isReading(p));
  const canLog = p => !Progress.isReading(p) || Progress.total(p) < p.target;
  const byID = id => state.projects.find(p => p.id === id);
  const sumOn = (items, day) => items.reduce((sum, p) => sum + (p.logs[day] || 0), 0);
  const workout = day => Workout.get(state.schedule, day);
  const overall = () => Progress.overall(state.projects, state.articleIds);
  const routine = index => Workout.routine(state.schedule,today,index);
  const alerts = window.TrackerAlerts?.({icon, button, symbol, show, notify, pages, isoDay, downloadFile,
    isRestDay:day => workout(day).index === 3,
    completed(day) {
      if (storageWarning || localStorage.getItem(storageKey) !== lastSaved) return null;
      const plan = workout(day);
      return {
        reading:sumOn(readingItems(),day) > 0,
        writing:sumOn(texts(),day) > 0,
        exercise:plan.index === 3 || plan.checked.length === plan.items.length
      };
    }
  });

  function notify(message) {
    clearTimeout(toastTimer);
    $("#notice").textContent = message;
    toastTimer = setTimeout(() => $("#notice").textContent = "", 3300);
  }

  function readBackup(raw) {
    let data;
    try { data = JSON.parse(raw); } catch { /* checked below */ }
    if (data?.version !== 1 || typeof data.name !== "string" || !Progress.valid(data.projects) || !Workout.valid(data.schedule)) {
      throw new Error("This file isn’t a valid PhD Tracker backup. Your records are unchanged.");
    }
    if (data.conferences !== undefined && !Progress.validConferences(data.conferences)) {
      throw new Error("Check the conference records in your backup. Your records are unchanged.");
    }
    const ids = data.articleIds;
    if (ids !== undefined && (!Array.isArray(ids) || ids.length > 2 || new Set(ids).size !== ids.length ||
        ids.some(id => !data.projects.some(p => p.type === "article" && p.id === id)))) {
      throw new Error("Check the journal article selection in your backup. Your records are unchanged.");
    }
    return data;
  }
  function load() {
    const empty = { version: 1, name: "", projects: [], schedule: Workout.create(today) };
    storageWarning = "";
    try {
      lastSaved = localStorage.getItem(storageKey);
      if (lastSaved === null) {
        localStorage.setItem(storageKey, JSON.stringify(empty));
        lastSaved = JSON.stringify(empty);
      }
      state = readBackup(lastSaved);
    } catch {
      state = empty;
      storageWarning = lastSaved ? "Saved data couldn’t be loaded. Use Settings to restore a backup." :
        window.PhDMobile ? "Can’t save changes. Check the free space on this phone." :
        "This browser can’t save changes. Allow site storage before logging your progress.";
    }
  }
  // Commit only after validation and a successful write. Never silently replace another tab’s edits.
  function commit(change, message, restoring = false) {
    if (storageWarning && !restoring) throw new Error(storageWarning);
    const next = JSON.parse(JSON.stringify(state));
    change(next);
    const raw = JSON.stringify(next);
    if (localStorage.getItem(storageKey) !== lastSaved) {
      load();
      render();
      throw new Error("Your tracker changed in another tab. Close this window and try again.");
    }
    try { localStorage.setItem(storageKey, raw); }
    catch { throw new Error("Couldn’t save. Check the available storage space on this device."); }
    lastSaved = raw;
    state = next;
    storageWarning = "";
    modal.close();
    render();
    if (message) notify(message);
  }

  function render() {
    const page = getPage();
    document.title = pages[page] + " · PhD Tracker";
    $("nav").innerHTML = Object.entries(pages).map(([key, label]) =>
      `<a href="#${key}" ${page === key ? 'aria-current="page"' : ""}>${icon(key,18)}${label}</a>`).join("");
    const initials = state.name.trim().split(/\s+/).slice(0, 2).map(s => Array.from(s)[0]).join("").toUpperCase() || "P";
    $(".account").innerHTML = (alerts ? symbol("reminders","bell","Notifications") : "") +
      symbol("settings","gear","Settings") +
      button("settings", escape(initials), "avatar", 'aria-label="Edit profile"');
    main.innerHTML = (storageWarning ? `<p role="alert">${storageWarning}</p>` : "") +
      ({overview, reading, writing, exercise, conference})[page]();
    alerts?.rendered();
  }

  function overview() {
    const greeting = greetingHour < 12 ? "morning" : greetingHour < 18 ? "afternoon" : "evening";
    const name = state.name.trim().split(/\s+/)[0];
    const collection = readingItems();
    const read = sumOn(collection, today);
    const written = sumOn(texts(), today);
    const plan = workout(today);
    const remaining = collection.some(canLog);
    const count = [read, written, plan.checked.length].filter(Boolean).length;
    const goal = plan.index === 3 ? 2 : 3;
    const card = (area, value, caption, action) =>
      `<article class="summary panel ${area}">
        <a class="card-title" href="#${area}"><h2>${pages[area]}</h2>${icon("up",20)}</a>
        <div class="summary-body"><div><div class="figure">${value}</div>
          <div class="caption">${caption}</div></div>${spot(area)}</div>
        ${action}
      </article>`;
    return `<section class="hero">
      <div class="date">${icon("calendar",17)}${fullDate(today)}</div>
      <h1>Good ${greeting}${name ? ", " + escape(name) : ""}<span>.</span></h1>
      <div class="tally"><span class="segments" aria-hidden="true">${Array.from({length: goal}, (_,i) => `<i class="${i < count ? "filled" : ""}"></i>`).join("")}</span>
        ${count} of ${goal} activities logged today</div>
    </section>
    ${overallPanel()}
    <div class="summaries">
      ${card("reading", `${number(read)} <small>${read === 1 ? "page" : "pages"}</small>`, "Read today",
        button(remaining ? "log-reading" : "add-reading", icon("plus") + (remaining ? "Log pages" : "Add reading"), "btn tinted"))}
      ${card("writing", `${number(written)} <small>${written === 1 ? "word" : "words"}</small>`, "Written today",
        button(texts().length ? "log-writing" : "add-writing", icon("plus") + (texts().length ? "Log words" : "Add writing project"), "btn tinted"))}
      ${card("exercise", escape(plan.section), plan.index === 3 ? "Next up · " + escape(workout(shift(today,1)).section) : `${plan.checked.length} of ${plan.items.length} exercises`,
        `<a class="btn tinted" href="#exercise">${plan.index === 3 ? "View schedule" : "View workout"}${icon("arrow",18)}</a>`)}
      ${conferenceWidget()}
    </div>
    ${nextSteps()}
    ${weekView()}`;
  }

  function conferenceWidget() {
    const {speaker, attendee} = Progress.conferenceCounts(state.conferences);
    return `<section class="panel conference-widget" aria-labelledby="conference-title">
      <a href="#conference">
        <div class="conference-heading"><h2 id="conference-title">Conference</h2><span>All time</span></div>
        <div class="conference-stat speaker">
          <span class="role-icon">${icon("conference",21)}</span>
          <span>Speaker</span><strong class="speaker-count">${number(speaker)}</strong>
        </div>
        <div class="conference-stat">
          <span class="role-icon">${icon("attendee",21)}</span>
          <span>Attendee</span><strong class="attendee-count">${number(attendee)}</strong>
        </div>
        ${icon("up",20)}
      </a>
    </section>`;
  }

  function nextSteps() {
    const projects = state.projects.filter(p => p.nextStep);
    if (!projects.length) return "";
    const visible = showAllSteps ? projects : projects.slice(0,3);
    return `<section class="panel steps" aria-labelledby="steps-title">
      <div class="row"><h2 id="steps-title">Next steps</h2>
        ${projects.length > 3 ? button("toggle-steps",showAllSteps ? "Show less" : "Show all "+projects.length,
          "text",`aria-expanded="${showAllSteps}" aria-controls="step-list"`) : ""}
      </div>
      <div id="step-list">${visible.map(item => {
        const area = Progress.isReading(item) ? "reading" : "writing";
        return `<button type="button" class="step-row ${area}" data-act="next-step" data-id="${item.id}">
          <span class="step-project">${icon(area,17)}<strong>${escape(item.title)}</strong></span>
          <span class="step-preview" dir="auto">${escape(item.nextStep)}</span>
          ${icon("writing",16)}
        </button>`;
      }).join("")}</div>
    </section>`;
  }

  function overallPanel() {
    const {percent,message,thesis,articles} = overall();
    const portions = [thesis, articles[0], articles[1]].map((item,i) => {
      const label = i ? "Article " + i : "Thesis";
      const weight = i ? 25 : 50;
      const done = item ? Math.min(Progress.total(item) / item.target,1) * 100 : 0;
      return `<div class="portion">
        <div>${label} <span>${weight}%</span></div>
        <progress max="100" value="${done}" aria-label="${label} completion"></progress>
        <small title="${escape(item?.title)}">${item ? escape(item.title) : "Not added"}</small>
      </div>`;
    }).join("");
    return `<section class="panel overall" aria-label="Overall progress">
      <div class="milestone">
        <div class="donut" role="progressbar" aria-label="Overall PhD progress" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${percent}">
          <svg viewBox="0 0 80 80" aria-hidden="true"><circle cx="40" cy="40" r="36"/>
          <circle cx="40" cy="40" r="36" pathLength="100" stroke-dasharray="${percent} 100"/></svg>
          <strong>${number(percent)}%</strong>
        </div>
        <div><h2>Overall progress</h2><div class="encouragement">${icon("spark",17)}${message}</div></div>
      </div>
      <div class="portions">${portions}</div>
      ${button("progress-details","Details"+icon("next",16),"text","aria-label=\"Overall progress details\"")}
    </section>`;
  }

  function progressDetails() {
    const {thesis,articles} = overall();
    const available = texts().filter(p => p.type === "article");
    const row = (label,p,type) => {
      const contribution = p ? Progress.overall([p]).percent : 0;
      return `<div class="share-row">
        <div class="row"><strong>${label}</strong><span>${number(contribution)} / ${type === "thesis" ? 50 : 25} points</span></div>
        ${p ? `<span>${escape(p.title)}</span><small>${number(Progress.total(p))} / ${units(p.target,"word")}</small>` :
          button("add-"+type,icon("plus",16)+"Add "+types[type],"text")}
      </div>`;
    };
    show("Overall progress",`<p>Your three word goals add up to 100 points. Each project stops earning points when you reach its goal.</p>
      ${row("Thesis",thesis,"thesis")}
      ${row("Journal article 1",articles[0],"article")}
      ${row("Journal article 2",articles[1],"article")}
      ${available.length > 2 ? button("choose-articles","Choose articles","btn primary") : ""}
      <a class="text writing-link" href="#writing">View writing projects ${icon("arrow",17)}</a>`);
  }

  function chooseArticles() {
    const { articles } = overall();
    const available = texts().filter(p => p.type === "article");
    const select = (item,i) => `<label>Journal article ${i+1} · 25%
      <select name="article${i}">${available.map(p => `<option value="${p.id}" ${p.id === item.id ? "selected" : ""}>${escape(p.title)} · ${number(Progress.percent(p))}%</option>`).join("")}</select>
    </label>`;
    show("Choose articles",`<p>Choose two different articles to count toward your PhD. All your articles stay on the Writing page.</p>
      ${articles.map(select).join("")}`,"Save selection",({article0,article1}) => {
        if (article0 === article1) throw new Error("Choose two different articles.");
        commit(next => next.articleIds = [article0,article1],"Article selection saved");
      });
  }

  function weekView() {
    const monday = shift(today, week * 7 - (dateOf(today).getDay() + 6) % 7);
    const days = Array.from({length: 7}, (_, i) => shift(monday,i));
    const sunday = days[6];
    const range = new Intl.DateTimeFormat("en-US",{month:"short",day:"numeric",year:"numeric"})
      .formatRange(dateOf(monday),dateOf(sunday));
    const rows = {reading: readingItems(), writing: texts(), exercise: null};
    return `<section class="week panel">
      <div class="row">
        <h2>Weekly activity</h2>
        <div class="week-nav">${week < 0 ? button("this-week","Today","text") : ""}
          ${symbol("previous-week","back","Previous week")}<span>${range}</span>
          ${symbol("next-week","next","Next week", week === 0 ? "disabled" : "")}
        </div>
      </div>
      <div class="week-grid">
        <div class="row-labels">${Object.keys(rows).map(key =>
          `<a class="${key}" href="#${key}">${icon(key,18)}${pages[key]}</a>`).join("")}</div>
        ${days.map(day => {
          const plan = workout(day);
          const value = key => {
            if (key === "exercise") {
              if (day < state.schedule.start) return "";
              if (plan.index === 3) return `<span title="Rest day" aria-label="Rest day">${icon("moon",17)}</span>`;
              if (day > today || !plan.checked.length) return "";
              return plan.checked.length === plan.items.length ? icon("check",18) : `${plan.checked.length}/${plan.items.length}`;
            }
            const count = sumOn(rows[key], day);
            return count ? number(count) : "";
          };
          const output = Object.keys(rows).map(key => {
            const v = value(key);
            return `<span class="week-cell ${key}">${v ? `<b>${v}</b>` : "–"}</span>`;
          }).join("");
          const label = format(day, {weekday:"short"});
          return `<button class="week-day ${day===today ? "current" : ""}" data-act="day" data-day="${day}" aria-label="View ${fullDate(day)}">
            <span class="day-label">${label} <strong>${dateOf(day).getDate()}</strong></span>${output}</button>`;
        }).join("")}
      </div>
    </section>`;
  }

  function pageHead(key, detail, action = "") {
    return `<div class="page-head ${key}">
      <div><h1>${pages[key]}</h1><p>${detail}</p></div>${action}
    </div>`;
  }
  function projectCard(item, counted = []) {
    const isReading = Progress.isReading(item);
    const area = isReading ? "reading" : "writing";
    const unit = isReading ? "page" : "word";
    const total = Progress.total(item);
    const percent = Progress.percent(item);
    const complete = total >= item.target;
    const ref = `data-id="${item.id}"`;
    return `<article class="panel project ${area}">
      <div class="row top">
        <div><h3>${escape(item.title)}</h3>
        ${counted.includes(item) ? '<p class="counted">25% of overall progress</p>' : ""}
        ${isReading && item.author ? `<p>${escape(item.author)}${item.type === "paper" ? " · " + item.year : ""}</p>` : ""}</div>
        ${symbol("edit", "writing", "Edit " + item.title, ref)}
      </div>
      <div class="row amount"><span>${number(total)} / ${units(item.target,unit)}</span><strong>${number(percent)}%</strong></div>
      <progress aria-label="${escape(item.title)} progress" max="100" value="${Math.min(100,percent)}"></progress>
      <div class="row project-status"><span>${units(item.logs[today] || 0,unit)} today</span>
        ${complete ? `<strong>${icon("check",16)} ${isReading ? "Finished" : "Goal reached"}</strong>` : ""}</div>
      ${item.nextStep ? `<button type="button" data-act="next-step" ${ref} class="project-step">
        <span class="step-heading">${icon("bookmark",16)}Next step ${icon("writing",15)}</span>
        <span class="step-preview" dir="auto">${escape(item.nextStep)}</span>
      </button>` : button("next-step",icon("bookmark",16)+"Add next step","text add-step",ref)}
      <div class="row actions">
        ${button("history",icon("clock",17)+"History","text",ref)}
        ${canLog(item) ? button("log", icon("plus",17) + "Log " + unit + "s", "btn tinted",ref) : ""}
      </div>
    </article>`;
  }
  const addButton = (type, css = "btn primary") => button("add-"+type,icon("plus",18)+"Add "+types[type],css);
  function library(items, type, description) {
    if (!items.length) {
      return `<div class="panel empty ${type}">
        ${spot("writing")}
        <div><h3>${type === "thesis" ? "Set a thesis goal" : "Track a journal article"}</h3>
        <p>${description}</p></div>${addButton(type)}</div>`;
    }
    const counted = type === "article" ? overall().articles : [];
    return `<div class="projects ${type}">${items.map(item => projectCard(item,counted)).join("")}</div>`;
  }

  function readingSection(type, items) {
    const book = type === "book";
    const id = "reading-" + type;
    const label = book ? "Books" : "Journal Articles";
    const add = button("add-"+type, icon("plus",17) + (book ? "Add book" : "Add article"), "btn tinted");
    const heading = `<div class="row section-title"><h2 id="${id}-title">${label}</h2>${add}</div>`;
    let content;
    if (!items.length) {
      content = `<div class="panel collection-empty">
        ${book ? spot("reading") : '<span class="collection-icon">' + icon("paper",30) + '</span>'}
        <p>${book ? "Add a book to track your pages and where to pick up next." :
          "Save an article’s title, author and publication year, then log the pages you read."}</p></div>`;
    } else {
      const active = items.filter(canLog);
      const finished = items.filter(p => !canLog(p));
      const cards = (active.length ? library(active,type) : "") +
        (finished.length ? `<h3 class="shelf-label">Finished ${book ? "books" : "articles"}</h3>${library(finished,type)}` : "");
      if (items.length < folderThreshold) {
        content = cards;
      } else {
        // Keep a folder open while editing inside it. A newly formed folder starts closed.
        const open = $("#" + id + " details")?.open;
        content = `<details class="shelf" ${open ? "open" : ""}>
          <summary class="panel">
            <span class="collection-icon">${icon("folder",26)}</span>
            <span><strong>${units(items.length,book ? "book" : "article")}</strong>
              <small>${active.length} in progress · ${finished.length} finished</small></span>
            ${icon("next",20)}
          </summary>
          ${cards}
        </details>`;
      }
    }
    return `<section class="reading collection" id="${id}" aria-labelledby="${id}-title">${heading}${content}</section>`;
  }

  function reading() {
    const items = readingItems();
    const remaining = items.filter(canLog).length;
    return pageHead("reading",`${units(sumOn(items,today),"page")} read today · ${remaining} in progress · ${items.length - remaining} finished`) +
      readingSection("book", items.filter(p => p.type === "book")) +
      readingSection("paper", items.filter(p => p.type === "paper"));
  }
  function conference() {
    const entries = (state.conferences || []).slice().sort((a,b) => b.year - a.year);
    const {speaker: talks} = Progress.conferenceCounts(entries);
    const add = button("add-conference",icon("plus",18)+"Add conference","btn primary");
    if (!entries.length) {
      return pageHead("conference","Keep a record of your academic events and talks.") +
        `<section class="panel empty conference">
          <span class="collection-icon">${icon("conference",31)}</span>
          <div><h2>Your first conference</h2>
          <p>Record where you attended, who hosted and any talk you gave.</p></div>
          ${add}</section>`;
    }
    return pageHead("conference",`${units(entries.length,"conference")} · ${units(talks,"talk")} given`,add) +
      `<div class="conference-list">${entries.map(entry => {
        const speaker = Progress.isSpeaker(entry);
        return `<article class="panel conference-entry">
          <div class="row">
            <span class="event-year">${entry.year}</span>
            <span class="role ${speaker ? "speaker" : ""}">${speaker ? icon("conference",15)+"Speaker" : "Attendee"}</span>
            ${symbol("edit-conference","writing","Edit "+entry.name,`data-id="${entry.id}"`)}
          </div>
          <h2 dir="auto">${escape(entry.name)}</h2>
          <p>${icon("location",17)}<span dir="auto">${escape(entry.location)}</span></p>
          <p>${icon("host",17)}<span>Hosted by ${escape(entry.host)}</span></p>
          ${speaker ? `<div class="speech"><strong>Speech title</strong><h3 dir="auto">${escape(entry.speech)}</h3></div>` : ""}
        </article>`;
      }).join("")}</div>`;
  }

  function writing() {
    const items = texts();
    const thesis = items.filter(p => p.type === "thesis");
    const articles = items.filter(p => p.type === "article");
    return pageHead("writing",`${units(sumOn(items,today),"word")} written today · ${units(items.length,"project")}`) +
      `<h2 class="section-title">Thesis</h2>
      ${library(thesis,"thesis","Set your word goal and enter any words already written.")}
      <div class="row section-title"><h2>Journal Articles</h2>
        <div class="article-actions">${articles.length > 2 ? button("choose-articles","Choose articles","text") : ""}
        ${articles.length ? addButton("article") : ""}</div></div>
      ${library(articles,"article","Give each article its own word goal and daily log.")}`;
  }
  function setSummary(item, index) {
    const showWeight = item.setDetails.some(set => set.weight !== null);
    return `<div class="set-summary exercise">${item.setDetails.map(({reps,weight},i) => {
      const count = reps + " " + (reps === 1 ? item.unit.replace("reps","rep") : item.unit);
      const load = weight === null ? "–" : weight + " " + item.weightUnit;
      const text = `<small>Set ${i+1}</small><strong>${showWeight ? load : count}</strong>${showWeight ? `<span>${count}</span>` : ""}`;
      if (index === undefined) return `<div>${text}</div>`;
      return button("edit-sets",text,"set-tile",`data-index="${index}" data-set="${i}" aria-label="Edit set ${i+1} of ${escape(item.name)}, ${count}${weight === null ? "" : ", "+load}"`);
    }).join("")}</div>`;
  }

  function exerciseTask(item, index, done) {
    const summary = item.setDetails ? units(item.sets,"set") : item.detail;
    return `<div class="task ${done ? "done" : ""}">
      <label class="task-progress">
        <input type="checkbox" data-act="toggle" data-index="${index}" ${done ? "checked" : ""}>
        <span class="task-name">${escape(item.name)}</span>
        <small>${escape(summary)}${item.todayOnly ? ' · <b>Today only</b>' : ""}</small>
      </label>
      ${button("edit-sets",icon("sets",16)+"Edit sets","text edit-sets",
        `data-index="${index}" aria-label="Edit sets for ${escape(item.name)}"`)}
      ${item.setDetails ? setSummary(item,index) : ""}
    </div>`;
  }

  function exercise() {
    const plan = workout(today);
    const rest = plan.index === 3;
    const tomorrow = workout(shift(today,1));
    return pageHead("exercise",fullDate(today),button("reset",icon("clock",17)+"Reset sequence","btn outline")) +
      `<div class="fitness exercise">
        <section class="panel routine">
          <div class="workout-head"><div>
            <div class="eyebrow">${plan.manualRest ? "Extra rest" : "Day "+(plan.index+1)+" of 4"}</div>
            <h2>${escape(plan.section)}</h2>
            <p>${rest ? "Tomorrow · " + escape(tomorrow.section) : `${plan.checked.length} of ${plan.items.length} exercises complete`}</p></div>
            ${rest ? icon("moon",62) : spot("exercise")}
          </div>
          <div class="routine-actions">
            ${rest ? "" : button("edit-workout",icon("writing",16)+"Edit workout","text",`data-index="${plan.index}"`)}
            ${button("switch-workout",icon("swap",17)+"Switch workout","text")}
          </div>
          ${alerts ? '<div id="rest-timer"></div>' : ""}
          ${rest ? `<div class="pause"><h3>Time to rest</h3>
            <p>${plan.manualRest ? "Your workout has moved to tomorrow. You can resume it today if you change your mind." : "Your four-day cycle starts again tomorrow with " + escape(tomorrow.section) + "."}</p></div>`
            : plan.items.map((item,i) => exerciseTask(item,i,plan.checked.includes(i))).join("")}
          ${plan.manualRest ? button("resume",icon("arrow",18)+"Resume today’s workout","btn tinted") :
             rest ? "" : button("rest",icon("moon",18)+"Take a rest day","btn outline")}
        </section>
        <aside class="panel upcoming"><h2>Coming up</h2>
          ${[1,2,3,4].map(offset => {
            const day = shift(today,offset);
            const next = workout(day);
            return `<div class="upcoming-day">
              <span>${offset === 1 ? "Tomorrow" : format(day,{weekday:"long"})}<small>${format(day)}</small></span>
              ${next.index === 3 ? `<strong>${icon("moon",17)}Rest Day</strong>` :
                button("edit-workout", `<span>${escape(next.section)}</span>${icon("writing",15)}`,"text upcoming-edit",
                  `data-index="${next.index}" aria-label="Edit ${escape(next.section)} for day ${next.index+1}"`)}
            </div>`;
          }).join("")}
          <p>One rest day follows every three workouts. Taking an extra rest day pauses your sequence for a day.</p>
        </aside>
      </div>`;
  }

  function switchWorkout() {
    const plan = workout(today);
    const options = [0,1,2].map(index => {
      const {section} = routine(index);
      const current = plan.index === index;
      return `<option value="${index}" ${current ? "disabled" : ""}>Day ${index+1} · ${escape(section)}${current ? " (today)" : ""}</option>`;
    }).join("");
    const entry = state.schedule.days[today];
    const hasProgress = entry?.checked.length || entry?.overrides;
    show("Switch workout",`<p>Today’s workout is ${escape(plan.section)}. The rotation continues from the day you choose.</p>
      <label>Workout for today<select name="workout">${options}</select></label>
      ${hasProgress ? '<p class="help switch-warning">Choosing a different routine clears today’s checkmarks and any set changes saved for today only. Earlier workouts stay in your history.</p>' : ""}`,
      "Switch workout",({workout}) => {
        const index = Number(workout);
        if (plan.manualRest && state.schedule.days[today].index === index) {
          commit(next => Workout.resume(next.schedule,today),"Workout resumed");
        } else {
          commit(next => Workout.switchTo(next.schedule,today,index),"Workout switched");
        }
      });
  }

  const quantityUnits = ["reps","sec","reps per side","sec per side"];
  const choices = (values,chosen) => values.map(value =>
    `<option ${value === chosen ? "selected" : ""}>${value}</option>`).join("");

  function setRow({reps, weight}, i) {
    const n = i+1;
    return `<div class="set-row">
      <span class="set-number">${n}</span>
      <input type="number" inputmode="numeric" name="setReps" aria-label="Set ${n} reps or seconds" value="${escape(reps)}" min="1" required>
      <input type="number" inputmode="decimal" name="setWeight" aria-label="Set ${n} weight" value="${escape(weight)}" min="0" step="any" placeholder="–">
      ${button("remove-set",icon("minus",19),"remove-set",`aria-label="Remove set ${n}"`)}
    </div>`;
  }

  function setEditor(item, inRoutine = false) {
    if (item.sets > Workout.maxDetailedSets) {
      throw new Error(`You can edit up to ${Workout.maxDetailedSets} individual sets. Reduce the set count in Edit workout first.`);
    }
    const rows = item.setDetails ?? Array.from({length:item.sets}, () => item);
    return `<div class="set-editor exercise">
      <div class="set-columns">
        <span>Set</span>
        <label>Reps or time<select name="unit">${choices(quantityUnits,item.unit)}</select></label>
        <label>Weight<select name="weightUnit">${choices(["kg","lb"],item.weightUnit)}</select></label>
      </div>
      <div class="set-rows">${rows.map(setRow).join("")}</div>
      <div class="set-actions">
        ${button("add-set",icon("plus",17)+"Add set","text",rows.length >= Workout.maxDetailedSets ? "disabled" : "")}
        ${inRoutine ? button("same-sets","Use set 1 for all","text") : ""}
      </div>
    </div>`;
  }

  function readSets(group) {
    const value = key => group.querySelector(`[name="${key}"]`).value;
    const unit = value("unit"), weightUnit = value("weightUnit");
    const rows = group.querySelectorAll(".set-row");
    if (!rows.length) return {sets:value("sets"),reps:value("reps"),weight:value("weight"),unit,weightUnit};
    const setDetails = Array.from(rows, row => ({
      reps:row.querySelector('[name="setReps"]').value,
      weight:row.querySelector('[name="setWeight"]').value
    }));
    return {sets:setDetails.length,unit,weightUnit,setDetails};
  }

  function addSet(editor) {
    const list = editor.querySelector(".set-rows");
    const count = list.childElementCount;
    if (count >= Workout.maxDetailedSets) return;
    const last = list.lastElementChild;
    const reps = last.querySelector('[name="setReps"]').value;
    const weight = last.querySelector('[name="setWeight"]').value;
    list.insertAdjacentHTML("beforeend",setRow({reps,weight},count));
    editor.querySelector('[data-act="add-set"]').disabled = count+1 >= Workout.maxDetailedSets;
    const field = list.lastElementChild.querySelector('[name="setWeight"]');
    field.focus();
    field.select();
  }

  function removeSet(row) {
    const list = row.parentElement;
    if (list.childElementCount === 1) return;
    const editor = list.closest(".set-editor");
    const focus = row.nextElementSibling ?? row.previousElementSibling;
    row.remove();
    Array.from(list.children).forEach((row,i) => {
      row.querySelector(".set-number").textContent = i+1;
      row.querySelector('[name="setReps"]').setAttribute("aria-label",`Set ${i+1} reps or seconds`);
      row.querySelector('[name="setWeight"]').setAttribute("aria-label",`Set ${i+1} weight`);
      row.querySelector(".remove-set").setAttribute("aria-label",`Remove set ${i+1}`);
    });
    const add = editor.querySelector('[data-act="add-set"]');
    add.disabled = false;
    (list.childElementCount === 1 ? add : focus.querySelector(".remove-set")).focus();
  }

  function editSets(index, setIndex) {
    const item = workout(today).items[index];
    show("Edit sets",`<div class="session-sets" data-index="${index}">
      <h3>${escape(item.name)}</h3>
      <p>Leave weight blank for unweighted sets.</p>
      ${setEditor(item)}
      ${item.todayOnly ? button("planned-sets",icon("clock",16)+"Use planned sets","text planned-sets") : ""}
      <label class="remember-sets"><input type="checkbox" name="remember">
        <span>Use these sets next time too<small>Leave unchecked to change only today’s workout.</small></span>
      </label></div>`, "Save sets",({remember}) => {
        const sets = readSets($(".session-sets"));
        commit(next => Workout.saveSets(next.schedule,today,index,sets,!!remember),
          remember ? "Sets saved for today and future workouts" : "Today’s sets saved");
      });
    if (setIndex !== undefined) {
      const weight = modal.querySelectorAll('[name="setWeight"]')[setIndex];
      weight.focus();
      weight.select();
    }
  }

  function uniformFields(item) {
    return `<label>Sets<input type="number" inputmode="numeric" name="sets" value="${escape(item.sets)}" min="1" required></label>
      <div class="quantity">
        <label>Reps or time<input type="number" inputmode="numeric" name="reps" value="${escape(item.reps)}" min="1" required></label>
        <select name="unit" aria-label="Reps or time unit">${choices(quantityUnits,item.unit)}</select>
      </div>
      <div class="load">
        <label>Weight<input type="number" inputmode="decimal" name="weight" min="0" step="any" value="${escape(item.weight)}" placeholder="–"></label>
        <select name="weightUnit" aria-label="Weight unit">${choices(["kg","lb"],item.weightUnit)}</select>
      </div>
      ${button("vary-sets",icon("sets",16)+"Vary by set","text vary-sets exercise")}`;
  }

  function exerciseFields(item = {name:"",sets:2,reps:10,unit:"reps",weightUnit:"kg"}) {
    return `<fieldset class="movement">
      <label class="move-title">Exercise<input name="movement" value="${escape(item.name)}" required placeholder="Exercise name"></label>
      ${symbol("remove-movement","trash","Remove exercise")}
      <div class="set-fields">${item.setDetails ? setEditor(item,true) : uniformFields(item)}</div>
    </fieldset>`;
  }

  function changeSetMode(group, varied) {
    const fields = group.querySelector(".set-fields");
    if (varied && Array.from(fields.querySelectorAll("input")).some(input => !input.reportValidity())) return;
    const item = readSets(group);
    fields.innerHTML = varied ? setEditor(item,true) : uniformFields({...item,...item.setDetails[0]});
    $("#form-error").textContent = "";
    const first = fields.querySelector(varied ? '[name="setWeight"]' : '[name="weight"]');
    first.focus();
    first.select();
  }

  function editWorkout(index) {
    const {section,items} = routine(index);
    const entry = state.schedule.days[today];
    const customToday = entry?.index === index && entry.overrides;
    show("Edit workout",`<p>Changes apply to day ${index+1} from today onward. Leave weight blank for unweighted sets.</p>
      ${customToday ? '<p class="help switch-warning">You’re editing your usual routine. Changing an exercise’s sets here also replaces its changes for today.</p>' : ""}
      <label>Workout name<input name="section" value="${escape(section)}" required></label>
      <div id="movements">${items.map(exerciseFields).join("")}</div>
      ${button("add-movement",icon("plus",17)+"Add exercise","text")}`,"Save workout",({section}) => {
        const items = Array.from(modal.querySelectorAll(".movement"), group =>
          ({ name:group.elements.movement.value,...readSets(group) }));
        commit(next => Workout.customize(next.schedule,today,index,{section,items}),"Workout saved");
      });
  }

  function showError(error) {
    const alert = $("#form-error");
    if (modal.open && alert) {
      alert.textContent = error.message;
      alert.scrollIntoView({block:"nearest"});
    }
    else notify(error.message);
  }
  function show(title, body, submitLabel, onSubmit, danger = false) {
    modal.innerHTML = `<form autocomplete="off" spellcheck="false">
      <div class="row modal-head"><h2 id="dialog-title">${escape(title)}</h2>${symbol("close","close","Close")}</div>
      <div id="modal-alert" role="status"></div>
      ${body}
      <p id="form-error" role="alert"></p>
      ${submitLabel ? `<div class="footer">${button("close","Cancel","btn outline")}
        <button type="submit" class="btn ${danger ? "danger" : "primary"}">${submitLabel}</button></div>` : ""}
    </form>`;
    $("dialog form").onsubmit = event => {
      event.preventDefault();
      try { onSubmit?.(Object.fromEntries(new FormData(event.currentTarget))); }
      catch (error) { showError(error); }
    };
    if (!modal.open) modal.showModal();
    else modal.querySelector("[autofocus],input,select,textarea")?.focus();
    modal.scrollTop = 0;
  }
  function confirmAction(title, text, label, action) {
    show(title, `<p>${escape(text)}</p>`, label, action,true);
  }
  const numeric = (label,name,value = "",min=1,required = true) =>
    `<label>${label}<input type="number" name="${name}" inputmode="numeric" step="1" min="${min}" placeholder="${min === 0 ? 0 : ""}" value="${value}" ${required ? "required" : ""}></label>`;
  const yearField = (label,value) =>
    `<label>${label}<input name="year" inputmode="numeric" pattern="[1-9][0-9]{3}" maxlength="4" required
       placeholder="YYYY" title="Enter a four-digit year" value="${escape(value)}"></label>`;

  function editConference(entry) {
    show(entry ? "Edit conference" : "Add conference",`
      <label>Conference name<input name="name" required autofocus value="${escape(entry?.name)}"></label>
      <div class="field-pair">
        <label>Location<input name="location" required value="${escape(entry?.location)}"></label>
        ${yearField("Year",entry?.year)}
      </div>
      <label>Host information<textarea name="host" rows="2" required placeholder="University, association or organizer">${escape(entry?.host)}</textarea></label>
      <label>Speech title <small>Optional</small><input name="speech" value="${escape(entry?.speech)}"></label>
      <p class="help">Add a title to record a speaking engagement. Leave it blank for attendance.</p>
      ${entry ? button("remove-conference","Delete conference","text remove",`data-id="${entry.id}"`) : ""}`,
      entry ? "Save changes" : "Add conference", fields => {
        commit(next => {
          if (entry) Progress.editConference(next.conferences,entry.id,fields);
          else Progress.addConference(next.conferences ??= [],fields);
        },entry ? "Conference updated" : "Conference added");
      });
  }

  function stepField(isReading, note, standalone = false) {
    const hint = isReading ? "Resume at page 12 and compare the two definitions." : "Draft the first paragraph of the discussion.";
    return `<label>${standalone ? "Where will you pick up?" : "Next step <small>Optional</small>"}
      <textarea name="nextStep" dir="auto" rows="${standalone ? 5 : 2}" placeholder="${hint}" ${standalone ? "autofocus" : ""}>${escape(note)}</textarea>
    </label>`;
  }
  function editStep(item) {
    show("Next step",`<h3>${escape(item.title)}</h3>
      ${stepField(Progress.isReading(item),item.nextStep,true)}
      ${item.nextStep ? button("clear-step","Clear note","text clear-step") : ""}`,
      "Save note",({nextStep}) => {
        commit(next => Progress.edit(next.projects,item.id,{nextStep}),
          nextStep.trim() ? "Next step saved" : "Note cleared");
      });
  }
  function editProject(type, item) {
    const isReading = Progress.isReading({type});
    const title = (item ? "Edit " : "Add ") + types[type];
    show(title, `<label>${type === "book" ? "Book" : type === "thesis" ? "Thesis" : "Article"} title
        <input name="title" autofocus required value="${escape(item?.title)}"></label>
      ${isReading ? `<label>Author${type === "book" ? " <small>Optional</small>" : ""}
        <input name="author" ${type === "paper" ? "required" : ""} value="${escape(item?.author)}"></label>` : ""}
      ${type === "paper" ? yearField("Year of publication",item?.year) : ""}
      <div class="field-pair counts">
        ${numeric(isReading ? "Total pages" : "Word goal","target", item?.target)}
        ${numeric(isReading ? "Pages already read" : "Words already written","initial", item?.initial,0,false)}
      </div>
      <p class="help">Include only work done before your first daily entry.</p>
      ${stepField(isReading,item?.nextStep)}
      ${item ? button("remove","Delete " + types[type],"text remove",`data-id="${item.id}"`) : ""}`,
      item ? "Save changes" : title, fields => {
        commit(next => {
          if (item) Progress.edit(next.projects,item.id,fields);
          else Progress.add(next.projects,{...fields,type});
        },item ? "Changes saved" : "Added to " + (isReading ? "Reading" : "Writing"));
      });
  }
  function logProgress(items, day = today, replace = false) {
    const isReading = Progress.isReading(items[0]);
    const unit = isReading ? "page" : "word";
    const label = replace ? "Edit daily total" : "Log " + unit + "s";
    const existing = items[0].logs[day];
    show(label, `${items.length > 1 ?
      `<label>${isReading ? "Book or journal article" : "Writing project"}<select name="id">${items.map(p =>
        `<option value="${p.id}">${escape(p.title)}${p.type === "paper" ? " (" + p.year + ")" : ""} · ${number(Progress.percent(p))}%</option>`).join("")}</select></label>` :
      `<h3>${escape(items[0].title)}</h3>`}
      <label>Date<input type="date" name="day" required value="${day}" max="${today}" ${replace ? "readonly" : ""}></label>
      ${numeric(replace ? "Total "+unit+"s for this date" : isReading ? "New pages read" : "New words written","amount",replace ? existing : "",replace ? 0 : 1)}
      <p class="help" id="log-hint"></p>
      ${replace ? "" : stepField(isReading,items[0].nextStep)}`,replace ? "Save total" : label, values => {
        const id = values.id || items[0].id;
        commit(next => {
          const project = next.projects.find(p => p.id === id);
          if (replace) Progress.setDay(project,day,values.amount);
          else {
            Progress.log(project,values.day,values.amount);
            if (values.nextStep.trim() !== (project.nextStep || "")) {
              Progress.edit(next.projects,id,{nextStep:values.nextStep});
            }
          }
        },replace ? "Daily total updated" : units(Number(values.amount),unit) + " logged");
      });
    const form = $("dialog form");
    // Only the selected project's draft is saved with its log.
    const drafts = new Map();
    let selected = items[0];
    function update() {
      const p = byID(form.elements.id?.value) || items[0];
      if (selected !== p) {
        drafts.set(selected.id,form.elements.nextStep.value);
        form.elements.nextStep.value = drafts.get(p.id) ?? p.nextStep ?? "";
        selected = p;
      }
      const date = form.elements.day.value;
      $("#log-hint").textContent = replace ? "Enter 0 to remove this entry." :
        units(p.logs[date] || 0,unit) + " already logged for this date." +
        (isReading ? " " + units(p.target - Progress.total(p),unit) + " left in this " + types[p.type] + "." : "");
    }
    form.onchange = update;
    update();
    form.elements.amount.focus();
  }
  function historyRow(p, day, label) {
    return `<button class="log-row" type="button" data-act="correct" data-id="${p.id}" data-day="${day}">
      <span>${escape(label)}</span><strong>${units(p.logs[day],Progress.isReading(p) ? "page" : "word")}</strong>${icon("writing",16)}</button>`;
  }
  function historyView(p) {
    const days = Object.keys(p.logs).sort().reverse();
    show("History",`<h3>${escape(p.title)}</h3>
      <p>Starting count · ${units(p.initial,Progress.isReading(p) ? "page" : "word")}</p>
      ${days.length ? days.map(day => historyRow(p,day,format(day,{year:"numeric",day:"numeric",month:"short"}))).join("") : "<p>No daily entries yet.</p>"}
      ${canLog(p) ? button("log",icon("plus",17)+"Log "+(Progress.isReading(p) ? "pages" : "words"),"btn primary",`data-id="${p.id}"`) : ""}`);
  }
  function dayView(day) {
    const plan = workout(day);
    const group = (label,items,action) => `<div class="row daily-title"><h3>${label}</h3>
      ${day <= today && items.some(canLog) ?
        button(action,icon("plus",16)+"Log "+(label === "Reading" ? "pages" : "words"),"text",`data-day="${day}"`) : ""}</div>
      ${items.filter(p => p.logs[day]).map(p => historyRow(p,day,p.title)).join("") || "<p>No entries</p>"}`;
    show(fullDate(day),`${day <= today ? group("Reading",readingItems(),"log-reading") + group("Writing",texts(),"log-writing") : ""}
      <div class="row daily-title"><h3>Exercise</h3>${day === today ? '<a class="text" href="#exercise">View workout →</a>' : ""}</div>
      ${day < state.schedule.start ? "<p>No entries</p>" :
        `<p>${escape(plan.section)}${plan.index !== 3 && day <= today ? ` · ${plan.checked.length} of ${plan.items.length} complete` : ""}</p>
        ${plan.items.map((item,i) => `<div class="mini-task">${plan.checked.includes(i) ? icon("check",16) : "–"}
          <div>${escape(item.name)}${item.setDetails ? setSummary(item) : `<small>${escape(item.detail)}</small>`}</div></div>`).join("")}`}`);
  }

  function settings() {
    show("Settings",`<label>Display name<input name="name" value="${escape(state.name)}" maxlength="48"></label>
      <h3>Backup & restore</h3>
      <p>Records stay ${window.PhDMobile ? "on this device" : "in this browser"}. Backups contain your projects, notes, conferences and workouts in plain text. Keep them private.</p>
      ${storageWarning ? '<p role="alert">Backup export is unavailable because your records could not be loaded. Restore a verified backup to continue.</p>' : ""}
      <div class="backup">${button("export",icon("download",17)+"Export backup","btn outline",storageWarning ? "disabled" : "")}
      ${button("restore",icon("upload",17)+"Restore backup","btn outline")}</div>
      <input type="file" accept="application/json,.json" hidden id="restore-file">
      <details class="app-license"><summary>PhD Tracker 1.2.0 · MIT License</summary>
        <p>${escape($("#license-text").content.textContent.trim())}</p>
      </details>`,"Save changes",
      fields => commit(next => next.name = fields.name.trim(), "Settings saved"));
    $("#restore-file").onchange = async event => {
      const file = event.target.files[0];
      if (!file) return;
      event.target.value = "";
      try {
        const data = readBackup(await file.text());
        if (!modal.open) return;
        confirmAction("Restore backup?",`This replaces all records ${window.PhDMobile ? "in this app on your phone" : "in this browser"} with ${units(data.projects.length,"project")}, ${units(data.conferences?.length || 0,"conference")} and the workout schedule from your backup. It can’t be undone.`,"Restore backup",
          () => commit(next => {
            next.name = data.name;
            next.projects = data.projects;
            next.conferences = data.conferences;
            next.articleIds = data.articleIds;
            next.schedule = data.schedule;
          },"Backup restored",true));
      } catch (e) { showError(e); }
    };
  }
  function download() {
    if (storageWarning) throw new Error(storageWarning);
    if (localStorage.getItem(storageKey) !== lastSaved) {
      throw new Error("Your records changed in another tab. Close Settings and reopen it before exporting.");
    }
    downloadFile(JSON.stringify(state,null,2),"application/json",`phd-tracker-${today}.json`);
  }

  function downloadFile(content,type,filename) {
    if (window.PhDMobile) return window.PhDMobile.export(content,filename.endsWith(".ics") ? "ics" : "json");
    const blob = new Blob([content], {type});
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = filename;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href),10000);
  }

  function handle(action, data, trigger) {
    const p = data.id ? byID(data.id) : null;
    if (action.startsWith("timer-")) return alerts.timerAction(action);
    switch (action) {
      case "close": return modal.close();
      case "reminders": return alerts.reminderForm();
      case "dismiss-alert": return alerts.dismiss(data.kind);
      case "settings": return settings();
      case "export": return download();
      case "restore": return $("#restore-file").click();
      case "previous-week": week--; return render();
      case "next-week": week = Math.min(week+1,0); return render();
      case "this-week": week = 0; return render();
      case "day": return dayView(data.day);
      case "toggle-steps":
        showAllSteps = !showAllSteps;
        render();
        $('[data-act="toggle-steps"]').focus({preventScroll:true});
        return;
      case "next-step": return editStep(p);
      case "clear-step":
        $('dialog textarea').value = "";
        $('dialog textarea').focus();
        return;
      case "progress-details": return progressDetails();
      case "choose-articles": return chooseArticles();
      case "add-reading": return show("Add reading",`<div class="choices">${addButton("book") + addButton("paper","btn outline")}</div>`);
      case "add-book": return editProject("book");
      case "add-paper": return editProject("paper");
      case "add-conference": return editConference();
      case "edit-conference":
      case "remove-conference": {
        const entry = state.conferences.find(item => item.id === data.id);
        if (action === "edit-conference") return editConference(entry);
        return confirmAction("Delete conference?",`“${entry.name}” (${entry.year}) will be removed from your records.`,"Delete",
          () => commit(next => {
            next.conferences = next.conferences.filter(item => item.id !== entry.id);
          },"Conference deleted"));
      }
      case "add-thesis": return editProject("thesis");
      case "add-article": return editProject("article");
      case "add-writing": return show("Add writing project",`<p>Choose a category for your new project.</p>
        <div class="choices">${addButton("thesis") + addButton("article","btn outline")}</div>`);
      case "edit": return editProject(p.type,p);
      case "remove": return confirmAction("Delete "+types[p.type]+"?",`“${p.title}” and all its entries will be deleted from this tracker.`,"Delete",
        () => commit(next => {
          next.projects = next.projects.filter(item => item.id !== p.id);
          if (next.articleIds) next.articleIds = next.articleIds.filter(id => id !== p.id);
        },"Project deleted"));
      case "history": return historyView(p);
      case "log": return logProgress([p]);
      case "correct": return logProgress([p],data.day,true);
      case "log-reading": return logProgress(readingItems().filter(canLog),data.day);
      case "log-writing": return logProgress(texts(),data.day);
      case "toggle":
        commit(next => Workout.toggle(next.schedule,today,Number(data.index)));
        $(`.task [data-index="${data.index}"]`)?.focus({preventScroll:true});
        return;
      case "switch-workout": return switchWorkout();
      case "edit-workout": return editWorkout(Number(data.index));
      case "edit-sets": return editSets(Number(data.index),data.set);
      case "add-set": return addSet(trigger.closest(".set-editor"));
      case "remove-set": return removeSet(trigger.closest(".set-row"));
      case "vary-sets": return changeSetMode(trigger.closest(".movement"),true);
      case "same-sets": return changeSetMode(trigger.closest(".movement"),false);
      case "planned-sets": {
        const session = $(".session-sets");
        const planned = routine(workout(today).index).items[session.dataset.index];
        session.querySelector(".set-editor").outerHTML = setEditor(planned);
        session.querySelector('[name="remember"]').checked = false;
        $("#form-error").textContent = "";
        return;
      }
      case "add-movement":
        $("#movements").insertAdjacentHTML("beforeend",exerciseFields());
        $("#form-error").textContent = "";
        $(".movement:last-child input").focus();
        return;
      case "remove-movement":
        if ($("#movements").childElementCount === 1) throw new Error("Keep at least one exercise in your workout.");
        trigger.closest(".movement").remove();
        return;
      case "rest": return commit(next => Workout.rest(next.schedule,today),"Workout moved to tomorrow");
      case "resume": return commit(next => Workout.resume(next.schedule,today),"Workout resumed");
      case "reset": return confirmAction("Reset sequence?",`Restart with ${routine(0).section} today and clear today’s checklist${state.schedule.days[today]?.overrides ? " and sets saved for today only" : ""}. Earlier days will stay in your history.`,"Reset sequence",
        () => commit(next => Workout.reset(next.schedule,today),"Sequence restarted"));
    }
  }
  document.addEventListener("click", event => {
    const trigger = event.target.closest("[data-act]");
    if (!trigger) return;
    try {
      if (today !== localToday()) {
        rollover();
        notify("A new day has started. Check the date and try again.");
        return;
      }
      handle(trigger.dataset.act,trigger.dataset,trigger);
    } catch (error) { showError(error); }
  });
  modal.addEventListener("click", e => {
    if (e.target === modal) modal.close();
  });
  window.addEventListener("hashchange",() => {
    modal.close();
    render();
    window.scrollTo(0,0);
  });
  window.addEventListener("storage",e => {
    if ((e.key === storageKey || e.key === null) && !modal.open) { load(); render(); }
  });
  modal.addEventListener("close",() => {
    if (!storageWarning && localStorage.getItem(storageKey) !== lastSaved) { load(); render(); }
  });
  function rollover() {
    const hour = new Date().getHours();
    const changed = hour !== greetingHour;
    greetingHour = hour;
    if (localToday() === today) {
      if (changed && getPage() === "overview") render();
      return;
    }
    today = localToday();
    week = 0;
    modal.close();
    render();
  }
  document.addEventListener("visibilitychange",rollover);
  window.addEventListener("focus",rollover);
  setInterval(rollover,15000);
  load();
  render();
  alerts?.start();
  window.addEventListener("tracker-error", e => showError(new Error(e.detail)));
  if (!window.PhDMobile && location.protocol !== "file:" && "serviceWorker" in navigator) {
    navigator.serviceWorker.register("./sw.js").catch(() => notify("Offline mode is unavailable in this browser."));
  }
})();
