"use strict";
// Device preferences and countdowns are independent of tracker backups.
window.TrackerAlerts = function ({icon, button, symbol, show, notify, pages, isoDay, completed, isRestDay, downloadFile}) {
  const phone = window.PhDMobile;
  const $ = selector => document.querySelector(selector);
  const dailyKey = "phd-tracker.reminders.v1";
  const timerKey = "phd-tracker.timer.v1";
  const {areas, defaults, valid, due, onSave, remaining, clock} = Reminders;
  const messages = {
    reading:"Time to read", writing:"Time to write", exercise:"Time for your workout",
    timer:"Rest complete", test:"Test notification"
  };
  const details = {
    reading:"Open Reading to log your pages.", writing:"Open Writing to log your words.",
    exercise:"Open Exercise to see today’s routine.", timer:"Your rest timer has finished.",
    test:"PhD Tracker can send alerts from this browser."
  };

  function read(key) {
    try { return JSON.parse(localStorage.getItem(key)); } catch { return null; }
  }
  function save(key,data) {
    try { localStorage.setItem(key,JSON.stringify(data)); }
    catch { throw new Error("Couldn’t save notifications. Check your device’s storage settings."); }
  }
  function daily() {
    const data = read(dailyKey);
    if (!valid(data?.settings)) return {settings:defaults(),sent:{},pending:{}};
    const dates = map => Object.fromEntries(areas.filter(area => typeof map?.[area] === "string")
      .map(area => [area,map[area]]));
    return {settings:data.settings,sent:dates(data.sent),pending:dates(data.pending)};
  }

  // Only one tab should send the system notification.
  function claim(key, action) {
    const run = () => {
      try { action(); } catch (error) { notify(error.message); }
    };
    if (navigator.locks) navigator.locks.request(key,run).catch(run);
    else run();
  }
  function permission() {
    if (phone) return phone.permission;
    if (!window.isSecureContext || location.protocol === "file:" ||
        typeof window.Notification?.requestPermission !== "function") return "unavailable";
    return Notification.permission;
  }
  function visit(area) {
    if (!Object.hasOwn(pages,area) || $("dialog").open) return;
    location.hash = area;
    window.scrollTo(0,0);
  }
  navigator.serviceWorker?.addEventListener("message",event => {
    if (event.data?.type === "tracker-alert") visit(event.data.area);
  });

  async function systemAlert(kind) {
    if (permission() !== "granted") return false;
    if (phone) {
      if (kind === "test") phone.test();
      return true;
    }
    const area = kind === "timer" ? "exercise" : kind === "test" ? "overview" : kind;
    const title = "PhD Tracker · " + messages[kind];
    const options = {body:details[kind],tag:"phd-tracker-"+kind,icon:"icon-192.png",data:{area}};
    try {
      const worker = await navigator.serviceWorker?.getRegistration();
      if (worker?.active && worker.showNotification) {
        await worker.showNotification(title,options);
        return true;
      }
    } catch { /* Desktop browsers can also display alerts directly. */ }
    try {
      const alert = new Notification(title,options);
      alert.onclick = () => { window.focus(); visit(area); alert.close(); };
      return true;
    } catch { return false; }
  }

  function setupTimePickers(form) {
    const two = value => String(value).padStart(2,"0");
    let active;
    const column = (label,max) => `<div class="time-wheel" role="spinbutton" tabindex="0"
      aria-label="${label}" aria-valuemin="0" aria-valuemax="${max}">
      ${Array.from({length:max+1},(_,i) => `<div aria-hidden="true" data-value="${i}">${two(i)}</div>`).join("")}
    </div>`;

    function open(area,trigger) {
      if (active) {
        const same = active.trigger === trigger;
        active.close();
        if (same) return;
      }
      const initial = trigger.value;
      const picker = document.createElement("div");
      picker.className = "time-picker " + area;
      picker.id = "time-picker";
      picker.setAttribute("role","group");
      picker.setAttribute("aria-label",pages[area]+" time");
      picker.innerHTML = `<div class="time-toolbar"><span>24-hour time</span>${button("time-done","Done","text")}</div>
        <div class="time-dial">${column("Hour",23)}<span aria-hidden="true">:</span>${column("Minute",59)}</div>`;
      trigger.closest(".reminder-row").after(picker);
      trigger.setAttribute("aria-expanded","true");
      trigger.setAttribute("aria-controls",picker.id);
      const wheels = Array.from(picker.querySelectorAll(".time-wheel"));
      const step = wheels[0].firstElementChild.offsetHeight;
      const clamp = (wheel,n) => Math.max(0,Math.min(wheel.children.length-1,n));
      const current = wheel => clamp(wheel,Math.round(wheel.scrollTop / step));
      function display(value) {
        trigger.value = trigger.querySelector("span").textContent = value;
        trigger.setAttribute("aria-label",pages[area]+" time, "+value);
      }
      function sync() {
        if (!picker.isConnected) return;
        const values = wheels.map(current);
        wheels.forEach((wheel,i) => {
          if (Number(wheel.getAttribute("aria-valuenow") ?? -1) === values[i]) return;
          wheel.setAttribute("aria-valuenow",values[i]);
          wheel.querySelector(".selected")?.classList.remove("selected");
          wheel.children[values[i]].classList.add("selected");
        });
        display(values.map(two).join(":"));
      }
      function close() {
        sync();
        picker.remove();
        trigger.setAttribute("aria-expanded","false");
        trigger.removeAttribute("aria-controls");
        active = null;
      }
      function finish() {
        close();
        trigger.focus({preventScroll:true});
      }
      active = {trigger, close, sync};
      picker.querySelector('[data-act="time-done"]').onclick = finish;
      picker.onkeydown = event => {
        if (event.key === "Escape") {
          event.preventDefault();
          finish();
          display(initial);
        }
      };
      wheels.forEach((wheel,i) => {
        // Native scrolling supplies touch momentum. Each finite column snaps independently.
        wheel.scrollTop = Number(initial.split(":")[i]) * step;
        wheel.onscroll = sync;
        const select = n => {
          wheel.scrollTop = clamp(wheel,n) * step;
          sync();
        };
        wheel.onclick = event => {
          const row = event.target.closest("[data-value]");
          if (row) select(Number(row.dataset.value));
        };
        let firstDigit = "", typedAt = 0;
        wheel.onkeydown = event => {
          if (event.metaKey || event.ctrlKey || event.altKey) return;
          const n = current(wheel);
          const shifts = {ArrowDown:1, ArrowUp:-1, PageDown:5, PageUp:-5};
          if (Object.hasOwn(shifts,event.key)) select(n + shifts[event.key]);
          else if (event.key === "Home") select(0);
          else if (event.key === "End") select(wheel.children.length-1);
          else if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
            wheels[event.key === "ArrowLeft" ? 0 : 1].focus({preventScroll:true});
          } else if (event.key === "Enter") finish();
          else if (/^\d$/.test(event.key)) {
            const digits = (event.timeStamp-typedAt < 1000 ? firstDigit : "") + event.key;
            if (Number(digits) < wheel.children.length) select(Number(digits));
            firstDigit = digits.length === 1 ? digits : "";
            typedAt = event.timeStamp;
          } else return;
          event.preventDefault();
        };
      });
      sync();
      wheels[0].focus({preventScroll:true});
      const dialog = form.closest("dialog");
      const bottom = form.querySelector(".footer").getBoundingClientRect().top;
      const overlap = picker.getBoundingClientRect().bottom - bottom + 8;
      if (overlap > 0) dialog.scrollTop += overlap;
    }
    for (const area of areas) {
      const toggle = form.elements[area], trigger = form.elements[area+"Time"];
      toggle.onchange = () => {
        if (active?.trigger === trigger) active.close();
        trigger.disabled = !toggle.checked;
      };
      trigger.onclick = () => open(area,trigger);
      toggle.onchange();
    }
    // Save and calendar export may be tapped before a scroll event has been delivered.
    return () => active?.sync();
  }

  function reminderForm() {
    const original = daily().settings;
    const rows = areas.map(area => `<div class="reminder-row ${area}">
      <label>${icon(area,19)}${pages[area]}<input type="checkbox" role="switch" name="${area}" ${original[area].enabled ? "checked" : ""}></label>
      <button type="button" class="time-toggle" name="${area}Time" value="${original[area].time}" aria-expanded="false"
        aria-label="${pages[area]} time, ${original[area].time}"><span>${original[area].time}</span>${icon("next",16)}</button>
    </div>`).join("");
    show("Notifications",`<div id="reminders">
      <h3>Daily reminders</h3>
      <p>Set local times for each activity. Reminders skip logged reading and writing, finished workouts and rest days.</p>
      <div class="reminder-times">${rows}</div>
      <div class="delivery">
        <label>${icon("bell",18)}${phone ? "Phone" : "Browser"} notifications<input type="checkbox" role="switch" name="system"></label>
        <p id="permission-info"></p>
        ${button("test-alert",icon("bell",16)+"Test notification","text")}
        <div id="test-result" role="status"></div>
      </div>
      <div class="calendar-choice">
        ${button("calendar-export",icon("calendar",17)+"Export to calendar","text")}
        <p>${phone ? "Optional. Using both calendar and phone alerts may give you duplicate reminders." : "Import this file for daily alerts when the app is closed."} Calendar events repeat even on rest days and don’t update with your tracker.</p>
      </div>
    </div>`, "Save reminders", () => {
      const updated = draft();
      const record = daily();
      if (JSON.stringify(record.settings) !== JSON.stringify(original)) {
        throw new Error("Your reminder settings changed in another tab. Reopen Notifications to try again.");
      }
      record.sent = onSave(original,updated,record.sent,new Date());
      for (const area of areas) {
        if (!updated[area].enabled || updated[area].time !== original[area].time) delete record.pending[area];
      }
      record.settings = updated;
      save(dailyKey,record);
      syncPhone();
      $("dialog").close();
      update();
      notify("Reminders saved");
    });

    const panel = $("#reminders");
    const form = panel.closest("form");
    const syncTime = setupTimePickers(form);
    const browser = form.elements.system;
    const status = panel.querySelector("#permission-info");
    const result = panel.querySelector("#test-result");
    function draft() {
      syncTime();
      const settings = {system:browser.checked && permission() === "granted"};
      for (const area of areas) {
        const enabled = form.elements[area].checked;
        const time = form.elements[area+"Time"].value || (enabled ? "" : original[area].time);
        settings[area] = {enabled,time};
      }
      if (!valid(settings)) throw new Error("Choose a time for each enabled reminder.");
      return settings;
    }
    function describe() {
      const state = permission();
      browser.disabled = ["unavailable","denied"].includes(state);
      if (browser.disabled) browser.checked = false;
      if (phone) {
        status.textContent = state === "denied" ? "Allow notifications in your phone’s Settings to receive alerts outside the app."
          : !browser.checked ? "Turn this on for daily reminders and rest timer alerts while the app is closed."
          : phone.platform === "ios" ? "Open PhD Tracker at least every 19 days to refresh your upcoming reminders."
          : "Android may delay background alerts. Keep the timer on screen for precise timing.";
        return;
      }
      const note = state === "unavailable" ? "In-app alerts only at this address."
        : state === "denied" ? "Browser alerts are blocked in site settings. In-app alerts still work."
        : browser.checked ? "Daily reminders and rest timers also send browser alerts."
        : "Alerts appear in PhD Tracker.";
      status.textContent = note + " Keep this tab open. A sleeping device can delay alerts.";
    }
    browser.checked = original.system && permission() === "granted";
    describe();
    browser.onchange = async () => {
      result.textContent = "";
      if (browser.checked && permission() === "default") {
        browser.disabled = true;
        const submit = form.querySelector('[type="submit"]');
        submit.disabled = true;
        try { await (phone ? phone.request() : Notification.requestPermission()); }
        catch { result.textContent = "Permission unavailable. You can still use in-app reminders."; }
        browser.checked = permission() === "granted";
        browser.disabled = submit.disabled = false;
      }
      describe();
    };
    panel.querySelector('[data-act="test-alert"]').onclick = async () => {
      describe();
      const sent = browser.checked && await systemAlert("test");
      if (phone && sent) {
        result.textContent = "Test requested. Check your phone’s notification settings if it doesn’t appear.";
        return;
      }
      result.textContent = sent ? "Test sent to your browser. Check your device’s notification settings if it didn’t appear."
        : browser.checked ? "Your browser couldn’t send the test. In-app alerts still work."
        : "Test notification · In-app reminders are working.";
    };
    panel.querySelector('[data-act="calendar-export"]').onclick = () => {
      try {
        downloadFile(TrackerCalendar.build(draft()),"text/calendar;charset=utf-8","phd-tracker-reminders.ics");
        $("#form-error").textContent = "";
      } catch (e) {
        $("#form-error").textContent = e.message;
        $("#form-error").scrollIntoView({block:"center"});
      }
    };
  }

  // The native app owns background delivery. Keep generic schedules separate from research data.
  function syncPhone() {
    if (!phone || document.hidden) return;
    const record = daily();
    const date = new Date(), day = isoDay(date);
    const done = completed(day);
    if (!done) return;
    const enabled = record.settings.system;
    const dailyRules = [];
    for (const area of areas) {
      const rule = record.settings[area];
      if (!enabled || !rule.enabled) continue;
      const entry = {area,time:rule.time,skipToday:done[area] || record.sent[area] === day};
      if (area === "exercise") {
        const cursor = new Date(date);
        cursor.setHours(12,0,0,0);
        entry.restDays = [];
        for (let i=0; i<(phone.platform === "ios" ? 20 : 90); i++) {
          if (isRestDay(isoDay(cursor))) entry.restDays.push(isoDay(cursor));
          cursor.setDate(cursor.getDate()+1);
        }
      }
      dailyRules.push(entry);
    }
    const rest = timer();
    phone.schedule(dailyRules,enabled && rest.end > Date.now() ? rest.end : 0,rest.sound,day);
  }

  function checkDaily() {
    const record = daily();
    const now = new Date(), day = isoDay(now);
    if (!areas.some(area => record.settings[area].enabled || record.pending[area])) return;
    const done = completed(day);
    if (!done) return;
    const triggered = due(record.settings,record.sent,now,done);
    let changed = false;
    for (const area of areas) {
      if (record.pending[area] && (record.pending[area] !== day || done[area] || !record.settings[area].enabled)) {
        delete record.pending[area];
        changed = true;
      }
    }
    for (const area of triggered) record.sent[area] = record.pending[area] = day;
    if (changed || triggered.length) {
      save(dailyKey,record);
      paintAlerts();
      for (const area of triggered) {
        if (record.settings.system) systemAlert(area);
        if (window.scrollY > 100) notify(messages[area]);
      }
    }
  }

  const durations = [15,30,45,60,75,90,120,150,180,240,300];
  function timer() {
    const data = read(timerKey);
    const duration = durations.includes(data?.duration) ? data.duration : 90;
    const base = {duration,sound:data?.sound === true};
    if (Number.isSafeInteger(data?.end) && data.end > 0) return {...base,end:data.end};
    if (Number.isSafeInteger(data?.paused) && data.paused > 0) return {...base,paused:data.paused};
    if (Number.isSafeInteger(data?.finished) && Date.now()-data.finished < 3600000) {
      return {...base,finished:data.finished};
    }
    return base;
  }

  // A chime can only be played after this tab has had a user gesture.
  let audio;
  function prepareSound() {
    try {
      audio ??= new AudioContext();
      audio.resume().catch(() => {});
    } catch { notify("Sound unavailable. The timer will still show an alert."); }
  }
  function chime() {
    if (audio?.state !== "running") return;
    for (const [delay,frequency] of [[0,660],[0.17,880]]) {
      const tone = audio.createOscillator(), level = audio.createGain();
      const at = audio.currentTime + delay;
      tone.frequency.value = frequency;
      level.gain.setValueAtTime(0,at);
      level.gain.linearRampToValueAtTime(0.12,at+0.015);
      level.gain.exponentialRampToValueAtTime(0.0001,at+0.45);
      tone.connect(level).connect(audio.destination);
      tone.start(at);
      tone.stop(at+0.46);
    }
  }

  function timerPanel() {
    const data = timer();
    const active = data.end || data.paused;
    const seconds = active ? data.paused || remaining(data.end,Date.now()) : 0;
    const sound = symbol("timer-sound",data.sound ? "sound" : "muted","Timer chime",`aria-pressed="${data.sound}"`);
    const select = `<select aria-label="Rest duration" id="rest-duration">${durations.map(s =>
      `<option value="${s}" ${data.duration === s ? "selected" : ""}>${clock(s)}</option>`).join("")}</select>`;
    return `<div id="rest-timer" class="exercise ${active ? "counting" : ""}">
      <div class="timer-name">${icon("timer",19)}${data.paused ? "Paused" : "Rest timer"}${sound}</div>
      <div class="timer-actions">
        ${active ? `<strong role="timer" id="remaining">${clock(seconds)}</strong>
          ${button("timer-more","+15s","text",'aria-label="Add 15 seconds"')}
          ${symbol(data.end ? "timer-pause" : "timer-resume",data.end ? "pause" : "play",data.end ? "Pause timer" : "Resume timer")}
          ${symbol("timer-stop","close","Stop timer")}` :
          select + button("timer-start",icon("play",15)+(data.finished ? "Again" : "Start"),"timer-start",'aria-label="Start rest timer"')}
      </div>
    </div>`;
  }

  function paintTimer() {
    const panel = $("#rest-timer");
    if (panel) panel.outerHTML = timerPanel();
    const select = $("#rest-duration");
    if (select) select.onchange = () => {
      try { save(timerKey,{...timer(),duration:Number(select.value)}); }
      catch (e) { notify(e.message); }
    };
  }
  function timerAction(action) {
    const data = timer();
    const now = Date.now();
    if (data.end && data.end <= now && action !== "timer-stop") return tick();
    const next = {duration:data.duration,sound:data.sound};
    switch (action) {
      case "timer-start": next.end = now + data.duration*1000; break;
      case "timer-pause":
        if (!data.end) return;
        next.paused = remaining(data.end,now);
        break;
      case "timer-resume":
        if (!data.paused) return;
        next.end = now + data.paused*1000;
        break;
      case "timer-more":
        if (data.paused) next.paused = data.paused + 15;
        else if (data.end) next.end = data.end + 15000;
        else return;
        break;
      case "timer-sound":
        Object.assign(next,data,{sound:!data.sound});
        notify(next.sound ? "Timer chime on" : "Timer chime off");
        break;
      case "timer-stop": break;
      default: return;
    }
    if (next.sound) prepareSound();
    save(timerKey,next);
    syncPhone();
    refreshTimer();
    const focus = {"timer-start":"timer-pause","timer-stop":"timer-start","timer-pause":"timer-resume","timer-resume":"timer-pause"};
    $(`[data-act="${focus[action] || action}"]`)?.focus({preventScroll:true});
  }

  let ticker;
  function refreshTimer() {
    clearInterval(ticker);
    paintTimer();
    paintAlerts();
    if (timer().end) {
      ticker = setInterval(tick,250);
      tick();
    }
  }
  function tick() {
    const data = timer();
    if (!data.end) return refreshTimer();
    const seconds = remaining(data.end,Date.now());
    const output = $("#remaining");
    if (output && output.textContent !== clock(seconds)) output.textContent = clock(seconds);
    if (seconds) return;
    clearInterval(ticker);
    claim(timerKey,() => {
      if (timer().end !== data.end) return;
      save(timerKey,{duration:data.duration,sound:data.sound,finished:data.end});
      refreshTimer();
      if (Date.now() - data.end > 60000) return;
      if (data.sound && (!phone || !document.hidden)) chime();
      if (daily().settings.system) systemAlert("timer");
      if (window.scrollY > 100) notify(messages.timer);
    });
  }

  function paintAlerts() {
    const {pending} = daily();
    const day = isoDay(new Date());
    const showing = areas.filter(area => pending[area] === day);
    if (timer().finished) showing.unshift("timer");
    const alerts = $("#alerts");
    const signature = showing.join(" ");
    if (alerts.dataset.showing !== signature) {
      alerts.dataset.showing = signature;
      alerts.innerHTML = showing.map(kind => {
        const area = kind === "timer" ? "exercise" : kind;
        return `<div class="alert-item ${area}" data-area="${kind}">
          <a href="#${area}">${icon(kind,19)}${messages[kind]}${icon("arrow",16)}</a>
          ${symbol("dismiss-alert","close","Dismiss "+kind+" notification",`data-kind="${kind}"`)}
        </div>`;
      }).join("");
    }
    const bell = $('[data-act="reminders"]');
    if (bell) bell.classList.toggle("has-alerts",showing.length > 0);
    const modalStatus = $("#modal-alert");
    const message = showing.includes("timer") ? messages.timer : "";
    if (modalStatus && modalStatus.textContent !== message) modalStatus.textContent = message;
  }
  function dismiss(kind) {
    if (kind === "timer") {
      const data = timer();
      delete data.finished;
      save(timerKey,data);
      refreshTimer();
    } else {
      const record = daily();
      delete record.pending[kind];
      save(dailyKey,record);
      paintAlerts();
    }
  }

  function update() {
    paintAlerts();
    if (read(dailyKey)) claim(dailyKey,checkDaily);
  }
  function rendered() {
    paintTimer();
    update();
    syncPhone();
  }
  function start() {
    refreshTimer();
    window.addEventListener("storage",e => {
      if (e.key === dailyKey || e.key === null) update();
      if (e.key === timerKey || e.key === null) refreshTimer();
    });
    function wake() {
      update();
      if (timer().end) tick();
      syncPhone();
    }
    if (phone) window.addEventListener("tracker-permission",syncPhone);
    document.addEventListener("visibilitychange",wake);
    window.addEventListener("focus",wake);
    window.addEventListener("pageshow",wake);
    setInterval(update,10000);
  }
  return {reminderForm, timerAction, dismiss, rendered, start};
};
