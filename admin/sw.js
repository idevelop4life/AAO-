/* A·A·O Admin app helper.
   1. Lets phones and computers install the admin as an app (home-screen icon, opens full screen).
   2. Shows phone notifications sent through Firebase Cloud Messaging, once a key is added in config.js.
   It never stores your data offline: every page still loads fresh from the internet. */
importScripts("/config.js");
const CFG = self.SITE_CONFIG || {};
if (CFG.vapidKey && CFG.firebase && CFG.firebase.messagingSenderId) {
  try {
    importScripts("https://www.gstatic.com/firebasejs/10.12.2/firebase-app-compat.js", "https://www.gstatic.com/firebasejs/10.12.2/firebase-messaging-compat.js");
    firebase.initializeApp(CFG.firebase);
    const messaging = firebase.messaging();
    messaging.onBackgroundMessage(m => {
      const d = m.data || {}, n = m.notification || {};
      if (n.title) return;   /* Firebase shows "notification" messages by itself */
      self.registration.showNotification(d.title || "A·A·O", {body: d.body || "", icon: "/admin/icon-192.png", badge: "/favicon-32.png", data: {url: d.url || "/admin/"}, tag: d.tag || undefined});
    });
  } catch (e) { /* notifications stay off */ }
}
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", e => e.waitUntil(self.clients.claim()));
self.addEventListener("fetch", () => { /* network as normal; this handler only makes the admin installable */ });
self.addEventListener("notificationclick", e => {
  e.notification.close();
  const url = (e.notification.data && e.notification.data.url) || (e.notification.data && e.notification.data.FCM_MSG && e.notification.data.FCM_MSG.data && e.notification.data.FCM_MSG.data.url) || "/admin/";
  e.waitUntil(self.clients.matchAll({type: "window", includeUncontrolled: true}).then(list => {
    for (const c of list) if (c.url.includes("/admin")) { c.focus(); return c.navigate ? c.navigate(url) : null; }
    return self.clients.openWindow(url);
  }));
});
