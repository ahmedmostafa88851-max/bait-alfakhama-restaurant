import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import './index.css'
import { getAuthHeaders } from './lib/_headers.js'
import { installHostBridge } from './lib/_host-bridge'
import { installEmbedShims } from './lib/_embed-shims'
import { setSupabaseToken } from './lib/_supabase-token'
import { installClientErrorReporting } from './lib/_client-report'
import { installStorageNotice } from './lib/_storage-notice'
import { storeSet, storageDenied } from './lib/_session-store'
import { popMagicKey, fetchGateStatus, submitGateCode, clearGateToken, gateSeedIsOpen, gateSeedIsLocked, setGateSeed, noteGateScreen } from './lib/_gate'
import { sdkFetch } from './lib/_fetch'
import { brandingHidden, brandingKnown, onBrandingChange, refreshBranding } from './lib/_branding'
import { parseOAuthReturnHash } from './lib/_oauth-return'
import { resolveFaceLang, onFaceLangChange } from './lib/_lang.js'
import { onIdentityChange, identityAccountEpoch } from './lib/_identity-change'
import { pagePublish, askWorkerPublish, isSamePublish } from './lib/_update-check'
import GateLock from './components/GateLock'

// Error capture is now in index.html (regular <script>) so it runs
// BEFORE ESM module linking — catching import/export errors that would
// otherwise kill the module graph before any in-module code executes.

// ── Sync theme-color meta with CSS --color-bg (fallback to --color-primary) ──
;(() => {
  function sync() {
    try {
      const style = getComputedStyle(document.documentElement)
      let raw = style.getPropertyValue('--color-bg').trim()
      if (!raw) raw = style.getPropertyValue('--color-primary').trim()
      if (raw) {
        const rgb = raw.split(/\s+/).map(Number)
        if (rgb.length === 3 && rgb.every(n => !isNaN(n))) {
          const hex = '#' + rgb.map(n => n.toString(16).padStart(2, '0')).join('')
          const meta = document.querySelector('meta[name="theme-color"]')
          if (meta) meta.setAttribute('content', hex)
        }
      }
    } catch { /* ignore */ }
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => requestAnimationFrame(sync))
  } else {
    requestAnimationFrame(sync)
  }
})()

// ── iOS keyboard fix: track visualViewport so #root stays within visible area ──
;(() => {
  const vv = window.visualViewport
  const root = document.getElementById('root')
  if (!vv || !root) return

  const doc = document.documentElement

  const sync = () => {
    const kbH = Math.max(0, Math.round(window.innerHeight - vv.height))
    doc.style.setProperty('--keyboard-height', kbH + 'px')
    doc.style.setProperty('--visual-height', vv.height + 'px')

    if (vv.offsetTop === 0 && vv.height >= window.innerHeight - 1) {
      root.style.height = ''
    } else {
      root.style.height = vv.height + 'px'
    }
  }

  vv.addEventListener('resize', sync)
  vv.addEventListener('scroll', sync)

  const pin = () => {
    if (window.scrollY !== 0) window.scrollTo(0, 0)
    if (document.documentElement.scrollTop !== 0) document.documentElement.scrollTop = 0
    if (document.body.scrollTop !== 0) document.body.scrollTop = 0
  }
  window.addEventListener('scroll', pin, { passive: false })

  // Prevent iOS scroll-into-view flash on keyboard-triggering inputs.
  // Only intercept text-like types; leave file/checkbox/radio etc. alone.
  document.addEventListener('touchend', (e) => {
    const el = e.target
    const dominated = el.tagName === 'TEXTAREA' ||
      (el.tagName === 'INPUT' && /^(text|search|url|email|password|number|tel)$/.test(el.type))
    if (!dominated || document.activeElement === el) return
    e.preventDefault()
    el.focus({ preventScroll: true })
  }, false)

  sync()
})()

// Clear proxy retry backoff counter (set by the "Preview Loading..." error page)
try { sessionStorage.removeItem('_pr') } catch { /* iframe sandbox */ }

// Suppress the browser's native PWA install prompt
window.addEventListener('beforeinstallprompt', (e) => e.preventDefault())

// Bridge share/clipboard requests to the host page when this app is embedded
// in Whacka Explore. Chromium increasingly blocks these APIs inside sandboxed
// cross-origin iframes even when the app is otherwise fully trusted.
installHostBridge()

// Embedded-frame honesty shims (no-op when top-level): surface a notice when
// the browser suppresses a native confirm()/alert() dialog, and reroute
// same-tab external links to a new tab instead of letting the sandboxed frame
// navigate itself into a frame-refusing site.
installEmbedShims()

// Forward client-side crashes (white-screen class) to the server in the
// published app, so app_health surfaces them to the build agent. Drains the
// buffer that index.html's inline handler filled before modules loaded.
installClientErrorReporting()

// Tell a visitor whose browser blocks site storage why they get signed out on
// every reopen (identity itself survives the visit via _session-store).
installStorageNotice()

// ── Record app session for analytics (skip preview/editor mode) ──
;(() => {
  const projectId = import.meta.env.VITE_PROJECT_ID
  if (!projectId || import.meta.env.VITE_PREVIEW_TOKEN) return
  const base = import.meta.env.VITE_API_BASE || ''

  const ua = navigator.userAgent || ''
  const isIOS =
    /iPad|iPhone|iPod/.test(ua) ||
    (navigator.platform === 'MacIntel' && (navigator.maxTouchPoints || 0) > 1)
  const isMobile =
    /Android|iPhone|iPad|iPod|webOS|BlackBerry|IEMobile|Opera Mini/i.test(ua) ||
    ((navigator.maxTouchPoints || 0) > 1 && window.innerWidth < 1024)
  const isStandalone =
    (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) ||
    window.navigator.standalone === true

  const safeHeaders = typeof getAuthHeaders === 'function'
    ? getAuthHeaders({ 'Content-Type': 'application/json' })
    : { 'Content-Type': 'application/json' }

  fetch(`${base}/api/app/${projectId}/session`, {
    method: 'POST',
    headers: safeHeaders,
    body: JSON.stringify({ isStandalone, isMobile, isIOS }),
  }).catch(() => {})
})()

// The app moved to another Whacka region (cells M2b; the SDK fires this once, on the
// move notice its old region posts): offer the same refresh a publish offers — the
// refreshed page asks where its live updates are and lands in the new region.
try {
  window.addEventListener('whacka:realtime-moved', () => {
    showUpdatePill(() => { try { window.location.reload() } catch { /* ignore */ } }, () => {})
  })
} catch { /* no window events: the page keeps working on its reads */ }

// The shell's own words — the update pill, the corner badge and the error
// boundary — in every face language (_lang.js). The badge's Arabic edition is
// its own brand-first row (ran 0817); the other editions read "Made with Whacka".
const SHELL_WORDS = {
  en: { updated: 'Updated — tap to refresh', dismiss: 'Dismiss', madeWith: 'Made with', wrong: 'Something went wrong', reload: 'Reload', details: 'Details' },
  ar: { updated: 'تم التحديث — اضغط للتحديث', dismiss: 'إغلاق', madeWith: '', wrong: 'حدث خطأ ما', reload: 'إعادة التحميل', details: 'التفاصيل' },
  pt: { updated: 'Atualizado — toque para recarregar', dismiss: 'Fechar', madeWith: 'Feito com', wrong: 'Algo deu errado', reload: 'Recarregar', details: 'Detalhes' },
  es: { updated: 'Actualizado — toca para recargar', dismiss: 'Cerrar', madeWith: 'Hecho con', wrong: 'Algo salió mal', reload: 'Recargar', details: 'Detalles' },
}
const shellWords = (lang) => SHELL_WORDS[lang] || SHELL_WORDS.en

// Small "Updated — tap to refresh" pill shown when the owner publishes while
// this visitor has the app open AND visible. Styled like the corner badge
// (translucent black, above the safe area). Plain DOM — it must work even if
// React is mid-render of soon-to-be-stale code.
function showUpdatePill(onRefresh, onDismiss) {
  try {
    if (document.getElementById('_wk_update_pill')) return
    // Language at show time — the one cascade every platform face shares
    // (_lang.js); apps set documentElement.dir/lang during their own boot.
    const lang = resolveFaceLang()
    const words = shellWords(lang)
    const pill = document.createElement('div')
    pill.id = '_wk_update_pill'
    pill.dir = lang === 'ar' ? 'rtl' : 'ltr'
    pill.style.cssText =
      'position:fixed;left:50%;transform:translateX(-50%);' +
      'bottom:max(16px, env(safe-area-inset-bottom, 16px));z-index:99999;' +
      'display:flex;align-items:center;max-width:calc(100vw - 32px);' +
      'background:rgba(0,0,0,0.72);backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);' +
      'color:#fff;border-radius:20px;box-shadow:0 2px 12px rgba(0,0,0,0.18);' +
      'font-family:system-ui,-apple-system,sans-serif;font-size:12px;'
    const refresh = document.createElement('button')
    refresh.type = 'button'
    refresh.textContent = words.updated
    refresh.style.cssText =
      'background:none;border:none;color:inherit;font:inherit;cursor:pointer;' +
      'padding:9px 4px;padding-inline-start:14px;'
    refresh.addEventListener('click', onRefresh)
    const dismiss = document.createElement('button')
    dismiss.type = 'button'
    dismiss.setAttribute('aria-label', words.dismiss)
    dismiss.textContent = '✕'
    dismiss.style.cssText =
      'background:none;border:none;color:rgba(255,255,255,0.7);font:inherit;font-size:11px;' +
      'cursor:pointer;padding:9px 8px;padding-inline-end:13px;'
    dismiss.addEventListener('click', () => {
      pill.remove()
      // Dismiss means "I'm mid-task, don't refresh" — so it must also disarm
      // the pending reload-on-hidden, or the app still reloads (and wipes a
      // half-filled form) the next time the tab is hidden.
      if (typeof onDismiss === 'function') { try { onDismiss() } catch { /* ignore */ } }
    })
    pill.appendChild(refresh)
    pill.appendChild(dismiss)
    document.body.appendChild(pill)
  } catch { /* never let the update affordance break the app */ }
}

// Native shell (Capacitor): the same app code ships inside the Android/iOS
// shell, where the web SW/caching machinery must stay off (the OTA updater
// owns bundle freshness there) and the updater needs a boot heartbeat —
// without notifyAppReady() within its timeout, @capgo/capacitor-updater
// rolls the bundle back (that's the crash watchdog, so only call it once
// the module graph actually evaluated). No-op everywhere else: on the web
// `window.Capacitor` doesn't exist.
const IS_NATIVE_SHELL = (() => {
  try { return !!window.Capacitor?.isNativePlatform?.() } catch { return false }
})()
if (IS_NATIVE_SHELL) {
  setTimeout(() => {
    try { window.Capacitor?.Plugins?.CapacitorUpdater?.notifyAppReady?.() } catch { /* ignore */ }
  }, 0)
  // Google OAuth deep-link return: the system browser (Custom Tab) finishes
  // the flow at /auth/app-callback, which redirects to
  // {applicationId}://auth#wk_code=… — Android routes that intent back here
  // and the App plugin surfaces it as appUrlOpen. Exchange exactly like the
  // web #wk_code boot path (exchangeWkCode is hoisted from below). Guarded
  // end-to-end: on binaries without the App/Browser plugins this whole block
  // is a no-op and the auth modal shows its update hint instead.
  try {
    window.Capacitor?.Plugins?.App?.addListener?.('appUrlOpen', (event) => {
      try {
        const m = String(event?.url || '').match(/[#&?]wk_code=([^&]+)/)
        if (!m) return
        try {
          const closing = window.Capacitor.Plugins.Browser?.close?.()
          if (closing && typeof closing.catch === 'function') closing.catch(() => {})
        } catch { /* Browser.close is a no-op on Android Custom Tabs */ }
        exchangeWkCode(decodeURIComponent(m[1]))
      } catch { /* never let an auth return break the running app */ }
    })
  } catch { /* plugin absent (old binary) */ }
}

// Register Service Worker (skip in iframe / preview mode, and in the native
// shell — see above)
try {
  if ('serviceWorker' in navigator && window.self === window.top && !IS_NATIVE_SHELL) {
    window.addEventListener('load', () => {
      // Capture before registration — false on first visit, true on return visits
      let isFirstInstall = !navigator.serviceWorker.controller
      let refreshing = false

      // When a new SW takes over (skipWaiting + clients.claim in sw.js), get
      // the visitor onto the latest published version WITHOUT yanking the page
      // out from under them: reloading while visible destroys in-progress
      // state (half-typed forms/orders). Hidden → reload immediately (the
      // reload is invisible). Visible → show a tap-to-refresh pill and reload
      // on the NEXT visibilitychange→hidden. `refreshing` makes this fire at
      // most once per page load (guards reload loops when publishes stack).
      // Skip the first controllerchange which is the initial SW install.
      // A page opened after a publish already IS that publish (navigations go
      // to the network first
 
