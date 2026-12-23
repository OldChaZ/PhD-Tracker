// The website has no native bridge. In the apps, only the bundled main document can send messages.
(() => {
  "use strict";
  const ios = window.webkit?.messageHandlers?.phd;
  const android = navigator.userAgent.includes("PhDTracker/Android");
  if (window !== window.top || (!android && !ios)) return;

  const queue = [];
  function send(message) {
    const bridge = ios || window.PhDAndroid;
    if (bridge) bridge.postMessage(JSON.stringify(message));
    else queue.push(message);
  }
  window.addEventListener("phd-android-ready", () => {
    for (const item of queue.splice(0)) send(item);
  });
  let permission = "default", resolvePermission, lastSchedule;
  function check() {
    if (!resolvePermission) send({action:"permission"});
  }
  window.PhDMobile = {
    platform:ios ? "ios" : "android",
    get permission() { return permission; },
    request() {
      return new Promise(resolve => {
        resolvePermission = resolve;
        send({action:"request"});
      });
    },
    permissionChanged(status) {
      if (!["default","denied","granted"].includes(status)) return;
      permission = status;
      resolvePermission?.(status);
      resolvePermission = null;
      window.dispatchEvent(new Event("tracker-permission"));
    },
    test() { send({action:"test"}); },
    export(content,format) { send({action:"export",format,content}); },
    schedule(daily,timer,sound,day) {
      const payload = {action:"schedule",daily,timer,sound};
      const signature = JSON.stringify([day,new Date().getTimezoneOffset(),payload]);
      if (signature === lastSchedule) return;
      lastSchedule = signature;
      send(payload);
    },
    open(area) {
      if (!["overview","reading","writing","exercise","conference"].includes(area)) return;
      if (document.querySelector("dialog[open]")) return;
      location.hash = area;
      window.scrollTo(0,0);
    },
    back() {
      const modal = document.querySelector("dialog[open]");
      if (modal) {
        const done = modal.querySelector('[data-act="time-done"]');
        if (done) done.click();
        else modal.close();
        return true;
      }
      if (!location.hash || location.hash === "#overview") return false;
      location.hash = "overview";
      return true;
    },
    error(message) {
      window.dispatchEvent(new CustomEvent("tracker-error",{detail:String(message)}));
    }
  };
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) check();
  });
  check();
})();
