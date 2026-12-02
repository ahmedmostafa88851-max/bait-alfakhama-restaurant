/*
 * sw.js — service worker for مطاعم بيت الفخامة.
 *
 * Two jobs:
 *   1. Serve the app shell fast and keep it working on a flaky connection
 *      (the app shell is cached; the hashed build assets are immutable).
 *   2. Answer the platform's publish question. The app asks the worker which
 *      publish it serves (src/lib/_update-check.js) and compares that mark
 *      with the one in index.html (<meta name="wk-publish">). Same mark = the
 *      page is already up to date = no "press to refresh" pill. Keep the two
 *      strings in step: bump PUBLISH and the <meta> together.
 *
 * The worker takes over the page on activation (skipWaiting + clients.claim),
 * which is what the app's update flow expects.
 */

const PUBLISH = '2026-12-02-1'
const CACHE = 'fakhama-' + PUBLISH

// The shell: the few files needed to draw the app before the JS arrives.
const PRECACHE = [
  '/',
  '/index.html',
  '/manifest.json',
  '/favicon-32.png',
  '/apple-touch-icon.png',
  '/icon-192.png',
  '/icon-512.png',
]

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.addAll(PRECACHE).catch(() => {}))
      .then(() => self.skipWaiting())
  )
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  )
})

// The publish question, answered over the channel the page opened.
self.addEventListener('message', (event) => {
  const data = event && event.data
  if (!data || data.type !== 'WK_PUBLISH') return
  const port = event.ports && event.ports[0]
  if (!port) return
  try {
    port.postMessage({ type: 'WK_PUBLISH', publish: PUBLISH })
  } catch (e) {
    /* the page is gone; nothing to answer */
  }
})

self.addEventListener('fetch', (event) => {
  const req = event.request
  if (req.method !== 'GET') return

  let url
  try {
    url = new URL(req.url)
  } catch (e) {
    return
  }
  // Only this origin: third-party images (Unsplash) and the platform's API
  // are left to the browser.
  if (url.origin !== self.location.origin) return

  // A page load: network first (so a new deploy is picked up at once), the
  // cached shell when the network is not there.
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res && res.ok) {
            const copy = res.clone()
            caches.open(CACHE).then((c) => c.put('/index.html', copy)).catch(() => {})
          }
          return res
        })
        .catch(() => caches.match('/index.html').then((hit) => hit || caches.match('/')))
    )
    return
  }

  // The hashed build assets: their name changes whenever they change, so they
  // are safe to serve from the cache first.
  if (url.pathname.startsWith('/assets/')) {
    event.respondWith(
      caches.match(req).then(
        (hit) =>
          hit ||
          fetch(req).then((res) => {
            if (res && res.ok) {
              const copy = res.clone()
              caches.open(CACHE).then((c) => c.put(req, copy)).catch(() => {})
            }
            return res
          })
      )
    )
  }
})
