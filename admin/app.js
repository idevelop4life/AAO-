/* The admin as an app:
   - installable on phones and computers (home-screen icon, opens full screen)
   - a bottom bar on phones (Overview, Tasks, Chat, Calendar, More)
   - phone notifications per device, switched on from My overview */
(() => {
  const A = () => window.__ADMIN;
  const CFG = window.SITE_CONFIG || {};
  const $ = id => document.getElementById(id);
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"}[c]));
  let swReg = null;

  /* ---------- install ---------- */
  if ("serviceWorker" in navigator) navigator.serviceWorker.register("/admin/sw.js", {scope: "/admin/"}).then(r => { swReg = r; drawPush(); }).catch(() => {});
  let installEvt = null;
  window.addEventListener("beforeinstallprompt", e => { e.preventDefault(); installEvt = e; drawPush(); });
  const standalone = () => window.matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
  const isIOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);

  /* ---------- phone notifications ---------- */
  const pushSupported = () => "Notification" in window && "serviceWorker" in navigator && "PushManager" in window;
  const tokenKey = () => "aao-push-" + (A() && A().me ? A().me.uid : "");
  const tokenId = t => { let h = 0; for (const c of t) h = (h * 31 + c.charCodeAt(0)) | 0; return "d" + (h >>> 0).toString(36) + t.length; };

  async function turnOn(){
    const msg = $("push-msg");
    try {
      if (!CFG.vapidKey) throw new Error("setup");
      const perm = await Notification.requestPermission();
      if (perm !== "granted") { msg.textContent = "Notifications are blocked for this site. Allow them in your browser or phone settings, then try again."; return; }
      if (!firebase.messaging) throw new Error("sdk");
      const reg = swReg || await navigator.serviceWorker.register("/admin/sw.js", {scope: "/admin/"});
      const token = await firebase.messaging().getToken({vapidKey: CFG.vapidKey, serviceWorkerRegistration: reg});
      if (!token) throw new Error("token");
      await A().db.collection("users").doc(A().me.uid).collection("pushTokens").doc(tokenId(token)).set({token, device: navigator.userAgent.slice(0, 200), at: A().TS()});
      localStorage.setItem(tokenKey(), token);
      msg.textContent = "Done! This device will now get notifications.";
      drawPush();
    } catch (e) {
      msg.textContent = e && e.message === "setup" ? "Phone notifications aren't switched on for the team yet. A super admin needs to finish the one-time setup."
        : "That didn't work. Make sure the latest database rules are published, then try again.";
    }
  }
  async function turnOff(){
    const token = localStorage.getItem(tokenKey());
    try { if (token) { await A().db.collection("users").doc(A().me.uid).collection("pushTokens").doc(tokenId(token)).delete(); try { await firebase.messaging().deleteToken(); } catch {} } } catch {}
    localStorage.removeItem(tokenKey()); drawPush();
  }

  function drawPush(){
    const box = $("me-push"); if (!box || !A() || !A().me) return;
    const on = !!localStorage.getItem(tokenKey()) && "Notification" in window && Notification.permission === "granted";
    let body;
    if (isIOS() && !standalone()) body = `<p class="hint" style="margin:0">On iPhone and iPad, notifications work once the admin is on your Home Screen: tap <b>Share</b> <span aria-hidden="true">⬆︎</span>, then <b>Add to Home Screen</b>. Open it from there and come back here.</p>`;
    else if (!pushSupported()) body = `<p class="hint" style="margin:0">This browser can't show notifications. Try Chrome, Edge or Safari.</p>`;
    else if (on) body = `<p style="margin:0">✓ This device gets notifications for new tasks, messages, notices and reminders.</p><button class="btn ghost sm" type="button" data-push-off style="justify-self:start">Turn off on this device</button>`;
    else body = `<p class="hint" style="margin:0">Get a buzz on this device for new tasks, messages and notices, even when the admin is closed.</p><button class="btn sm" type="button" data-push-on style="justify-self:start">Turn on notifications</button>`;
    const install = installEvt && !standalone() ? `<button class="btn ghost sm" type="button" data-install style="justify-self:start">Install the admin as an app</button>` : "";
    box.innerHTML = `<section class="push-card"><h3 class="group-title" style="margin:0">Notifications on this device</h3>${body}${install}<p class="hint" id="push-msg" role="status" aria-live="polite" style="margin:0"></p></section>`;
  }
  document.addEventListener("click", async e => {
    if (e.target.closest("[data-push-on]")) turnOn();
    if (e.target.closest("[data-push-off]")) turnOff();
    if (e.target.closest("[data-install]") && installEvt) { installEvt.prompt(); try { await installEvt.userChoice; } catch {} installEvt = null; drawPush(); }
  });

  /* ---------- bottom bar on phones ---------- */
  const BAR = [["account", "Home", '<path d="M3 11 12 4l9 7v9h-6v-6H9v6H3z"/>'], ["ws_tasks", "Tasks", '<path d="M4 6h16M4 12h16M4 18h10"/>'],
    ["ws_chat", "Chat", '<path d="M4 5h16v11H9l-5 4z"/>'], ["ws_calendar", "Calendar", '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>']];
  function drawBar(){
    let bar = $("app-bar");
    if (!A() || !A().me || !document.getElementById("v-app") || document.getElementById("v-app").hidden) { if (bar) bar.hidden = true; document.body.classList.remove("has-bar"); return; }
    if (!bar) { bar = document.createElement("nav"); bar.id = "app-bar"; bar.setAttribute("aria-label", "Quick menu"); document.body.appendChild(bar); }
    const cur = (location.hash.replace(/^#\/?/, "").split("/")[0]) || "account";
    const items = BAR.filter(([k]) => k === "account" || A().can(k));
    bar.innerHTML = items.map(([k, l, ic]) => `<button type="button" data-bar="${k}" ${cur === k ? 'aria-current="page"' : ""}><svg viewBox="0 0 24 24" aria-hidden="true">${ic}</svg><span>${l}</span>${k.startsWith("ws_") ? `<i class="bar-badge" data-badge="${k}"></i>` : ""}</button>`).join("")
      + `<button type="button" data-bar="more"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg><span>More</span></button>`;
    bar.hidden = false; document.body.classList.add("has-bar");
    if (window.WS) WS.badges();
  }
  document.addEventListener("click", e => {
    const b = e.target.closest("[data-bar]"); if (!b) return;
    if (b.dataset.bar === "more") { $("side").classList.toggle("open"); return; }
    $("side").classList.remove("open"); A().goto(b.dataset.bar);
  });
  window.addEventListener("hashchange", drawBar);
  const obs = new MutationObserver(() => { drawBar(); drawPush(); });
  const watch = () => { const app = $("v-app"); if (app) obs.observe(app, {attributes: true, attributeFilter: ["hidden"]}); const c = $("content"); if (c) obs.observe(c, {childList: true}); };
  watch();
  window.APP = {drawPush, drawBar};
})();
