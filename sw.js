// Guarda la app para abrirla sin internet. Nunca toca los datos: esos no pasan por aquí.
const V = "finai-app-5ea11ec865", A = ["./", "app.js?v=" + V, "base.js?v=" + V, "manifest.webmanifest", "icono-180.png", "icono-192.png", "icono-512.png"];
self.addEventListener("install", e => e.waitUntil(caches.open(V).then(c => c.addAll(A.map(u => new Request(u, { cache: "reload" }))).then(() => c.match("./")).then(r => r.text()).then(t => { if (!t.includes(V)) return caches.delete(V).then(() => { throw Error("Falta que se publique todo"); }); })).then(() => self.skipWaiting())));
self.addEventListener("activate", e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith("finai-app-") && n !== V).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET" || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.open(V).then(c => c.match(e.request, { ignoreSearch: true })).then(r => r || fetch(e.request)));
});
// Los avisos llegan cifrados y se abren aquí. En iPhones nuevos los muestra el propio sistema.
self.addEventListener("push", e => {
  let n = {}; try { n = e.data.json().notification || {}; } catch { /* sin texto */ }
  e.waitUntil(self.registration.showNotification(n.title || "FinAI", { body: n.body || "Mira cuánto puedes gastar hoy.", tag: n.tag || "hoy", renotify: true, icon: "icono-192.png", badge: "icono-192.png", lang: "es", data: "./#puedo" }));
});
self.addEventListener("notificationclick", e => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: "window" }).then(async l => { if (!l.length) return self.clients.openWindow("./#puedo"); const c = await l[0].focus(); c.postMessage("puedo"); }));
});
