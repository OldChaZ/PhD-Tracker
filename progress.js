(function () {
  "use strict";

  // "article" belongs to Writing. Papers in Reading use page counts and bibliographic details.
  const types = ["book", "paper", "thesis", "article"];
  const isReading = item => item.type === "book" || item.type === "paper";

  function newId() {
    // getRandomValues also works when served from a local network over HTTP.
    return Array.from(crypto.getRandomValues(new Uint32Array(4)), n => n.toString(36)).join("-");
  }

  function validIds(items) {
    if (!Array.isArray(items)) return false;
    const ids = new Set();
    for (const item of items) {
      const id = item?.id;
      if (typeof id !== "string" || !/^[a-zA-Z0-9_-]+$/.test(id) || ids.has(id)) return false;
      ids.add(id);
    }
    return true;
  }

  function requiredText(value, message) {
    if (typeof value !== "string" || !value.trim()) throw new Error(message);
    return value.trim();
  }

  function fourDigitYear(value) {
    if (typeof value === "string" && /^\d{4}$/.test(value.trim())) value = Number(value.trim());
    if (!Number.isInteger(value) || value < 1000 || value > 9999) {
      throw new Error("Enter a four-digit year.");
    }
    return value;
  }

  function whole(value, label, min = 0) {
    // Form values arrive as strings. A blank target must never become a zero.
    if (typeof value === "string" && /^\d+$/.test(value.trim())) {
      value = Number(value.trim());
    }
    if (!Number.isSafeInteger(value) || value < min) {
      throw new Error(`${label} must be a whole number of ${min} or more.`);
    }
    return value;
  }

  function localDay() {
    const now = new Date();
    const two = n => String(n).padStart(2, "0");
    return `${now.getFullYear()}-${two(now.getMonth() + 1)}-${two(now.getDate())}`;
  }

  function checkDay(day) {
    const date = typeof day === "string" && /^\d{4}-\d{2}-\d{2}$/.test(day)
      ? new Date(day + "T00:00:00Z") : null;
    if (!date || isNaN(date) || date.toISOString().slice(0, 10) !== day) {
      throw new Error("Choose a valid calendar date.");
    }
  }

  function total(item) {
    return Object.values(item.logs).reduce((sum, value) => sum + value, item.initial);
  }

  function percent(item) {
    const done = total(item);
    const rounded = Math.round(done / item.target * 1000) / 10;
    return done < item.target ? Math.min(99.9, rounded) : rounded;
  }

  function overall(projects, articleIds = []) {
    const thesis = projects.find(item => item.type === "thesis") || null;
    const available = new Map();
    for (const item of projects) {
      if (item.type === "article") available.set(item.id, item);
    }
    const articles = [];
    for (const id of articleIds) {
      if (!available.has(id)) continue;
      articles.push(available.get(id));
      available.delete(id);
      if (articles.length === 2) break;
    }
    for (const item of available.values()) {
      if (articles.length === 2) break;
      articles.push(item);
    }

    // Sum exact fractions in hundredths of a percent, then truncate once.
    let numerator = 0n;
    let denominator = 1n;
    for (const item of [thesis, ...articles]) {
      if (!item) continue;
      const weight = item.type === "thesis" ? 5000n : 2500n;
      const target = BigInt(item.target);
      const done = BigInt(Math.min(total(item), item.target));
      numerator = numerator * target + weight * done * denominator;
      denominator *= target;
    }
    const hundredths = Number(numerator / denominator);
    const messages = ["Hello, Rookie", "Keep It Up", "Getting There", "Not Too Far", "Almost!", "Hey Doc"];
    const message = messages[Math.floor(hundredths / 2000)];
    return { percent: hundredths / 100, message, thesis, articles };
  }

  function checkTotal(item, count) {
    if (!Number.isSafeInteger(count)) throw new Error("The total is too large to store accurately.");
    if (isReading(item) && count > item.target) {
      const kind = item.type === "book" ? "book" : "article";
      throw new Error(`Pages read cannot exceed this ${kind}’s ${item.target} pages. Check the entries or edit the ${kind} length.`);
    }
  }

  function details({ type, title, author = "", year, target, initial = 0, nextStep = "" }) {
    if (!types.includes(type)) throw new Error("Choose a book, thesis or journal article.");
    if (typeof nextStep !== "string") throw new Error("Enter a next step as text or leave it blank.");
    const reading = isReading({ type });
    const fields = {
      type,
      title: requiredText(title, "Enter a title."),
      nextStep: nextStep.trim(),
      target: whole(target, reading ? "Total pages" : "Word goal", 1),
      initial: whole(initial === "" ? 0 : initial, reading ? "Pages already read" : "Words already written")
    };
    if (type === "paper") {
      fields.author = requiredText(author, "Enter the article’s author.");
      fields.year = fourDigitYear(year);
    } else if (type === "book") {
      if (typeof author !== "string") throw new Error("Enter an author or leave it blank.");
      fields.author = author.trim();
    }
    return fields;
  }

  function add(projects, fields) {
    const item = { ...details(fields), logs: {} };
    if (item.type === "thesis" && projects.some(p => p.type === "thesis")) {
      throw new Error("You already have a thesis. Edit your existing thesis instead.");
    }
    checkTotal(item, item.initial);
    item.id = newId();
    projects.push(item);
    return item;
  }

  function edit(projects, id, fields) {
    const item = projects.find(p => p.id === id);
    if (!item) throw new Error("This project could not be found.");
    const changes = details({ ...item, ...fields, type: item.type });
    checkTotal(changes, total(item) - item.initial + changes.initial);
    Object.assign(item, changes);
    return item;
  }

  function setDay(item, day, amount) {
    checkDay(day);
    if (day > localDay()) throw new Error("Choose today or an earlier date.");
    const count = whole(amount, isReading(item) ? "Pages read" : "Words written");
    checkTotal(item, total(item) - (item.logs[day] || 0) + count);
    if (count) item.logs[day] = count;
    else delete item.logs[day];
    return item;
  }

  function log(item, day, amount) {
    const added = whole(amount, isReading(item) ? "New pages" : "New words", 1);
    return setDay(item, day, (item.logs[day] || 0) + added);
  }

  function valid(projects) {
    if (!validIds(projects)) return false;
    let hasThesis = false;
    try {
      for (const item of projects) {
        if (item.type === "thesis" && hasThesis) return false;
        if (item.type === "thesis") hasThesis = true;
        // Backups must contain real numbers, even though forms accept strings.
        if (typeof item.target !== "number" || typeof item.initial !== "number") return false;
        if (item.type === "paper" && typeof item.year !== "number") return false;
        details(item);
        if (!item.logs || typeof item.logs !== "object" || Array.isArray(item.logs)) return false;
        for (const [day, count] of Object.entries(item.logs)) {
          // Travel or a clock correction can put a previously saved entry ahead of local time.
          checkDay(day);
          if (!Number.isSafeInteger(count) || count <= 0) return false;
        }
        checkTotal(item, total(item));
      }
      return true;
    } catch {
      return false;
    }
  }

  const isSpeaker = entry => Boolean(entry.speech?.trim());

  // Older backups can have no conference list. Each event counts toward one role.
  function conferenceCounts(conferences = []) {
    const speaker = conferences.filter(isSpeaker).length;
    return { speaker, attendee: conferences.length - speaker };
  }

  function conferenceDetails({ name, location, year, host, speech = "" }) {
    if (typeof speech !== "string") throw new Error("Enter a speech title or leave it blank.");
    return {
      name: requiredText(name, "Enter the conference name."),
      location: requiredText(location, "Enter the conference location."),
      year: fourDigitYear(year),
      host: requiredText(host, "Enter the conference host."),
      speech: speech.trim()
    };
  }

  function addConference(conferences, fields) {
    const item = { ...conferenceDetails(fields), id: newId() };
    conferences.push(item);
    return item;
  }

  function editConference(conferences, id, fields) {
    const item = conferences.find(c => c.id === id);
    if (!item) throw new Error("This conference could not be found.");
    return Object.assign(item, conferenceDetails({ ...item, ...fields }));
  }

  function validConferences(conferences) {
    if (!validIds(conferences)) return false;
    try {
      for (const item of conferences) {
        if (typeof item.year !== "number") return false;
        conferenceDetails(item);
      }
      return true;
    } catch {
      return false;
    }
  }

  const Progress = {
    add, edit, log, setDay, total, percent, overall, valid, isReading,
    addConference, editConference, validConferences, isSpeaker, conferenceCounts
  };
  if (typeof module !== "undefined" && module.exports) module.exports = Progress;
  else window.Progress = Progress;
})();
