/*
 * The Jua learning app's service worker (elearn.juainstitute.tech).
 *  - Installs the app: with the manifest (/app.webmanifest), phones and computers can add Jua to the
 *    home screen and open it full screen.
 *  - Offline: every learner page and lesson that was opened is kept, and opens again without internet.
 *    Pages that were never opened show /offline.
 *  - Progress made offline (a lesson finished, a practice result) waits in an outbox and is sent when
 *    the connection is back. Quizzes are marked on the server, so they ask to try again when online.
 *  - Shared hub computers: everything kept is deleted when someone signs out (message "clear").
 */
const VERSION = 'jua-app-v1';
const SHELL = `${VERSION}-shell`;
const PAGES = `${VERSION}-pages`;
const STATIC = `${VERSION}-static`;
const OUTBOX_DB = 'jua-outbox';
const QUEUED = ['/api/lesson-complete', '/api/practice-result'];
const OFFLINE_QUIZ = ['/api/lesson-quiz', '/api/quiz/complete'];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(SHELL)
      .then((c) => c.addAll(['/offline', '/app/icon-192-v2.png', '/app/icon-512-v2.png', '/app.webmanifest']))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      for (const key of await caches.keys()) if (!key.startsWith(VERSION)) await caches.delete(key);
      await self.clients.claim();
      await replay();
    })(),
  );
});

// ------------------------------------------------------------------ the outbox (IndexedDB)
function db() {
  return new Promise((resolve, reject) => {
    const r = indexedDB.open(OUTBOX_DB, 1);
    r.onupgradeneeded = () => r.result.createObjectStore('requests', { keyPath: 'id', autoIncrement: true });
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => reject(r.error);
  });
}
async function store(mode, fn) {
  const d = await db();
  return new Promise((resolve, reject) => {
    const tx = d.transaction('requests', mode);
    const out = fn(tx.objectStore('requests'));
    tx.oncomplete = () => resolve(out && 'result' in out ? out.result : undefined);
    tx.onerror = () => reject(tx.error);
  });
}
async function queue(url, body) {
  await store('readwrite', (s) => s.add({ url, body, at: Date.now() }));
}
let replaying = false;
async function replay() {
  if (replaying) return;
  replaying = true;
  try {
    const items = (await store('readonly', (s) => s.getAll())) || [];
    for (const it of items) {
      try {
        const res = await fetch(it.url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: it.body, credentials: 'include' });
        // Sent (or refused for good, e.g. the lesson no longer exists): either way it leaves the outbox.
        if (res.ok || (res.status >= 400 && res.status < 500 && res.status !== 401 && res.status !== 429)) await store('readwrite', (s) => s.delete(it.id));
      } catch {
        break; // still offline
      }
    }
    const left = (await store('readonly', (s) => s.count())) || 0;
    for (const c of await self.clients.matchAll()) c.postMessage({ type: 'jua-outbox', left });
  } finally {
    replaying = false;
  }
}
self.addEventListener('sync', (event) => {
  if (event.tag === 'jua-outbox') event.waitUntil(replay());
});

self.addEventListener('message', (event) => {
  const d = event.data || {};
  if (d.type === 'replay') event.waitUntil(replay());
  if (d.type === 'clear') event.waitUntil(Promise.all([caches.delete(PAGES), store('readwrite', (s) => s.clear()).catch(() => {})]));
  // "Save for offline": keep these pages and files now.
  if (d.type === 'save' && Array.isArray(d.urls)) {
    event.waitUntil(
      (async () => {
        const c = await caches.open(PAGES);
        let saved = 0;
        for (const u of d.urls) {
          try {
            const res = await fetch(u, { credentials: 'include' });
            if (res.ok) {
              await c.put(u, res);
              saved++;
            }
          } catch {
            /* skip what cannot be fetched */
          }
        }
        if (event.source) event.source.postMessage({ type: 'jua-saved', saved, total: d.urls.length });
      })(),
    );
  }
});

// ------------------------------------------------------------------ requests
const json = (data, status) => new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json' } });
const isStatic = (url) => url.pathname.startsWith('/_next/static/') || url.pathname.startsWith('/app/') || url.pathname.startsWith('/lesson-media/') || url.pathname.startsWith('/monaco/') || /\.(woff2?|png|jpe?g|webp|svg|ico)$/.test(url.pathname);
const isAppPage = (url) => /^\/(dashboard|learn|document|install)(\/|$)/.test(url.pathname) || url.pathname === '/offline';

self.addEventListener('fetch', (event) => {
  const req = event.request;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  if (req.method === 'POST' && QUEUED.includes(url.pathname)) {
    event.respondWith(
      (async () => {
        const body = await req.clone().text();
        try {
          return await fetch(req);
        } catch {
          await queue(url.pathname, body);
          if (self.registration.sync) self.registration.sync.register('jua-outbox').catch(() => {});
          return json({ ok: true, queued: true, message: "You're offline. This is saved on your device and will be sent when you're back online." }, 202);
        }
      })(),
    );
    return;
  }
  if (req.method === 'POST' && OFFLINE_QUIZ.includes(url.pathname)) {
    event.respondWith(fetch(req).catch(() => json({ error: "You're offline. Your answers are kept on this page: check them again when you're back online." }, 503)));
    return;
  }
  if (req.method !== 'GET') return;

  // Files: from the device first (fast, and no data used), refreshed in the background.
  if (isStatic(url)) {
    event.respondWith(
      (async () => {
        const hit = await caches.match(req);
        const fresh = fetch(req)
          .then(async (res) => {
            if (res.ok) await (await caches.open(STATIC)).put(req, res.clone());
            return res;
          })
          .catch(() => null);
        if (hit) {
          // Hashed Next.js files never change: no need to refresh them.
          if (!url.pathname.startsWith('/_next/static/')) event.waitUntil(fresh);
          return hit;
        }
        return (await fresh) || new Response('', { status: 504 });
      })(),
    );
    return;
  }

  // Learner pages: the latest from the internet, kept for offline; offline, the kept copy.
  if (req.mode === 'navigate' && isAppPage(url)) {
    event.respondWith(
      (async () => {
        try {
          const res = await fetch(req);
          if (res.ok && res.type === 'basic') (await caches.open(PAGES)).put(url.pathname + url.search, res.clone());
          return res;
        } catch {
          return (await caches.match(url.pathname + url.search)) || (await caches.match(url.pathname, { ignoreSearch: true })) || (await caches.match('/offline'));
        }
      })(),
    );
  }
});

// ------------------------------------------------------------------ pop-up notifications (Web Push)
// A push from Jua (src/lib/push.ts): show it like any app notification; a tap opens the page it is about.
self.addEventListener('push', (event) => {
  let m = { title: 'Jua Institute', body: 'You have something new.', url: '/dashboard', tag: 'jua' };
  try {
    if (event.data) m = { ...m, ...event.data.json() };
  } catch {
    /* not JSON: keep the friendly default */
  }
  event.waitUntil(
    self.registration.showNotification(m.title, {
      body: m.body,
      icon: '/app/icon-192-v2.png',
      badge: '/app/icon-192-v2.png',
      tag: m.tag,
      data: { url: m.url },
    }),
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const url = new URL(event.notification.data?.url || '/dashboard', self.location.origin).href;
  event.waitUntil(
    (async () => {
      const open = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
      for (const c of open) {
        if (new URL(c.url).origin === self.location.origin && 'focus' in c) {
          await c.focus();
          if ('navigate' in c) await c.navigate(url).catch(() => undefined);
          return;
        }
      }
      await self.clients.openWindow(url);
    })(),
  );
});
