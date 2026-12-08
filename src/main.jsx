import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import './index.css'
import { getAuthHeaders } from './lib/_headers'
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
import { resolveFaceLang, onFaceLangChange } from './lib/_lang'
import { onIdentityChange, identityAccountEpoch } from './lib/_identity-change'
import { pagePublish, askWorkerPublish, isSamePublish } from './lib/_update-check'
import GateLock from './components/GateLock'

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

try { sessionStorage.removeItem('_pr') } catch { /* iframe sandbox */ }

window.addEventListener('beforeinstallprompt', (e) => e.preventDefault())

installHostBridge()
installEmbedShims()
installClientErrorReporting()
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

  fetch(`${base}/api/app/${projectId}/session`, {
    method: 'POST',
    headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify({ isStandalone, isMobile, isIOS }),
  }).catch(() => {})
})()

try {
  window.addEventListener('whacka:realtime-moved', () => {
    showUpdatePill(() => { try { window.location.reload() } catch { /* ignore */ } }, () => {})
  })
} catch { /* ignore */ }

const SHELL_WORDS = {
  en: { updated: 'Updated — tap to refresh', dismiss: 'Dismiss', madeWith: 'Made with', wrong: 'Something went wrong', reload: 'Reload', details: 'Details' },
  ar: { updated: 'تم التحديث — اضغط للتحديث', dismiss: 'إغلاق', madeWith: '', wrong: 'حدث خطأ ما', reload: 'إعادة التحميل', details: 'التفاصيل' },
  pt: { updated: 'Atualizado — toque para recarregar', dismiss: 'Fechar', madeWith: 'Feito com', wrong: 'Algo deu errado', reload: 'Recarregar', details: 'Detalhes' },
  es: { updated: 'Actualizado — toca para recargar', dismiss: 'Cerrar', madeWith: 'Hecho con', wrong: 'Algo salió mal', reload: 'Recargar', details: 'Detalles' },
}
const shellWords = (lang) => SHELL_WORDS[lang] || SHELL_WORDS.en

function showUpdatePill(onRefresh, onDismiss) {
  try {
    if (document.getElementById('_wk_update_pill')) return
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
      if (typeof onDismiss === 'function') { try { onDismiss() } catch { /* ignore */ } }
    })
    pill.appendChild(refresh)
    pill.appendChild(dismiss)
    document.body.appendChild(pill)
  } catch { /* ignore */ }
}

const IS_NATIVE_SHELL = (() => {
  try { return !!window.Capacitor?.isNativePlatform?.() } catch { return false }
})()
if (IS_NATIVE_SHELL) {
  setTimeout(() => {
    try { window.Capacitor?.Plugins?.CapacitorUpdater?.notifyAppReady?.() } catch { /* ignore */ }
  }, 0)
  try {
    window.Capacitor?.Plugins?.App?.addListener?.('appUrlOpen', (event) => {
      try {
        const m = String(event?.url || '').match(/[#&?]wk_code=([^&]+)/)
        if (!m) return
        try {
          const closing = window.Capacitor.Plugins.Browser?.close?.()
          if (closing && typeof closing.catch === 'function') closing.catch(() => {})
        } catch { /* ignore */ }
        exchangeWkCode(decodeURIComponent(m[1]))
      } catch { /* ignore */ }
    })
  } catch { /* ignore */ }
}

try {
  if ('serviceWorker' in navigator && window.self === window.top && !IS_NATIVE_SHELL) {
    window.addEventListener('load', () => {
      let isFirstInstall = !navigator.serviceWorker.controller
      let refreshing = false

      const pageMark = pagePublish(document)
      navigator.serviceWorker.addEventListener('controllerchange', () => {
        if (isFirstInstall) {
          isFirstInstall = false
          return
        }
        if (refreshing) return
        refreshing = true
        askWorkerPublish(navigator.serviceWorker.controller).then((served) => {
          if (isSamePublish(pageMark, served)) { refreshing = false; return }
          const reload = () => window.location.reload()
          if (document.visibilityState === 'hidden') { reload(); return }
          const onHidden = () => { if (document.visibilityState === 'hidden') reload() }
          document.addEventListener('visibilitychange', onHidden)
          showUpdatePill(reload, () => {
            document.removeEventListener('visibilitychange', onHidden)
            refreshing = false
          })
        })
      })

      navigator.serviceWorker.register('/sw.js').then(reg => {
        document.addEventListener('visibilitychange', () => {
          if (document.visibilityState === 'visible') {
            reg.update().catch(() => {})
          }
        })
      }).catch(() => {})
    })
  }
} catch { /* ignore */ }

const _WK_FRAME_ID = 'wk-frame-neutral'
function _wkApplyFrame(hidden) {
  try {
    const el = document.getElementById(_WK_FRAME_ID)
    if (!hidden) { if (el) el.remove(); return }
    if (el) return
    const style = document.createElement('style')
    style.id = _WK_FRAME_ID
    style.textContent = 'html #app-shell{border-color:#D4D4D8 !important;box-shadow:0 24px 50px -26px rgba(24,24,27,0.38) !important}'
    document.head.appendChild(style)
  } catch { /* ignore */ }
}
_wkApplyFrame(brandingHidden())
onBrandingChange((hidden) => _wkApplyFrame(hidden))

const _WK_WORDMARK = { fontFamily: "'Helvetica Neue', Helvetica, system-ui, -apple-system, sans-serif", fontWeight: 700, fontSize: 13, letterSpacing: '-0.02em', lineHeight: 1.6 }

function _wkBadgeLang() {
  return resolveFaceLang()
}

const _WK_GAME = import.meta.env.VITE_WHACKA_GAME === '1'

function WhackaBadge() {
  const [dismissed, setDismissed] = React.useState(() => {
    try { return localStorage.getItem('_whacka_badge_hidden') === '1' } catch { return false }
  })
  const [proHidden, setProHidden] = React.useState(brandingHidden)
  const [holdFirstPaint, setHoldFirstPaint] = React.useState(() => !brandingKnown())
  const [lang, setLang] = React.useState(_wkBadgeLang)
  const ar = lang === 'ar'
  const words = shellWords(lang)
  React.useEffect(() => {
    const sync = () => setLang(_wkBadgeLang())
    const t = setTimeout(sync, 900)
    const off = onFaceLangChange(sync)
    return () => { clearTimeout(t); off() }
  }, [])

  React.useEffect(() => {
    refreshBranding()
    return onBrandingChange(setProHidden)
  }, [])

  React.useEffect(() => {
    if (!holdFirstPaint) return
    const t = setTimeout(() => setHoldFirstPaint(false), 1200)
    return () => clearTimeout(t)
  }, [holdFirstPaint])

  const visible = !dismissed && !proHidden && !holdFirstPaint

  const [liftPx, setLiftPx] = React.useState(0)
  React.useEffect(() => {
    if (!visible) return
    const measure = () => {
      setLang(_wkBadgeLang())
      try {
        const vw = window.innerWidth, vh = window.innerHeight
        const MAX_BAR = Math.min(vh * 0.34, 200)
        const MAX_LIFT = Math.round(vh * 0.35)
        let best = 0
        for (const x of [vw * 0.5, vw * 0.28, vw * 0.72]) {
          let n = document.elementFromPoint(Math.round(x), vh - 6)
          for (let i = 0; n && n !== document.body && i < 6; i++) {
            if (n.closest && n.closest('[data-whacka-badge]')) break
            const cs = getComputedStyle(n)
            if (cs.position === 'fixed' || cs.position === 'sticky') {
              const r = n.getBoundingClientRect()
              if (r.bottom >= vh - 16 && r.height >= 28 && r.height <= MAX_BAR &&
                  r.top >= vh * 0.5 && (r.width >= vw * 0.5 || r.width >= 48)) {
                best = Math.max(best, vh - r.top)
              }
              break
            }
            n = n.parentElement
          }
        }
        setLiftPx(best > 0 ? Math.min(Math.round(best + 10), MAX_LIFT) : 0)
      } catch { setLiftPx(0) }
    }
    measure()
    const t = setTimeout(measure, 900)
    window.addEventListener('resize', measure)
    return () => { clearTimeout(t); window.removeEventListener('resize', measure) }
  }, [visible])

  if (!visible) return null

  let campaign = ''
  try {
    const h = window.location.hostname
    if (h.endsWith('.whacka.app')) campaign = h.slice(0, -'.whacka.app'.length)
    else if (h && h !== 'whacka.app' && !/^(localhost|127\.|192\.168\.|10\.)/.test(h)) campaign = h
  } catch { /* ignore */ }

  let twin = ar ? 'ar' : ''
  try {
    const l = (document.documentElement.lang || '').toLowerCase()
    if (!twin && /^pt\b/.test(l)) twin = 'pt'
    else if (!twin && /^es\b/.test(l)) twin = 'es'
  } catch { /* ignore */ }

  return (
    <a
      href={`https://whacka.app/${twin}?utm_source=whacka_badge${campaign ? `&utm_campaign=${encodeURIComponent(campaign)}` : ''}`}
      target="_blank"
      rel="noopener noreferrer"
      data-whacka-badge=""
      dir={ar ? 'rtl' : 'ltr'}
      lang={lang}
      onClick={(e) => { e.stopPropagation() }}
      style={{
        position: 'fixed',
        bottom: liftPx > 0 ? liftPx : 'max(16px, env(safe-area-inset-bottom))',
        right: 16, zIndex: 99998,
        display: 'flex', alignItems: 'center', gap: 6,
        padding: '6px 0', paddingInlineStart: 12, paddingInlineEnd: 14,
        background: 'rgba(32,37,92,0.85)', backdropFilter: 'blur(10px)', WebkitBackdropFilter: 'blur(10px)',
        color: '#fff', fontSize: 12, fontFamily: 'system-ui, -apple-system, sans-serif',
        borderRadius: 20, textDecoration: 'none',
        boxShadow: '0 2px 12px rgba(32,37,92,0.25)',
      }}
    >
      {ar ? (
        <>
          <span style={_WK_WORDMARK}>Whacka</span>
          <span aria-hidden="true" style={{ opacity: 0.45, lineHeight: 1 }}>·</span>
          <span style={{ opacity: 0.85, fontFamily: "system-ui, -apple-system, 'Segoe UI', 'Noto Sans Arabic', 'Noto Naskh Arabic', sans-serif", fontSize: 13, lineHeight: 1.6 }}>اصنع تطبيقك</span>
        </>
      ) : (
        <>
          <span style={{ opacity: 0.7 }}>{words.madeWith}</span>
          <span style={_WK_WORDMARK}>Whacka</span>
        </>
      )}
      <button
        type="button"
        aria-label={words.dismiss}
        onClick={(e) => {
          e.stopPropagation(); e.preventDefault()
          setDismissed(true)
          try { localStorage.setItem('_whacka_badge_hidden', '1') } catch {}
        }}
        style={{
          margin: -14, marginInlineStart: -12, padding: 14,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          background: 'transparent', border: 'none', cursor: 'pointer',
          color: 'inherit', font: 'inherit',
        }}
      >
        <span
          style={{
            width: 16, height: 16,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            borderRadius: '50%', background: 'rgba(255,255,255,0.15)',
            fontSize: 10, lineHeight: 1,
          }}
        >✕</span>
      </button>
    </a>
  )
}

class ErrorBoundary extends React.Component {
  state = { error: null }
  static getDerivedStateFromError(error) { return { error } }
  componentDidCatch(error) {
    if (window.__previewReport) {
      window.__previewReport(error.message, 'react-error-boundary')
    }
  }
  render() {
    if (this.state.error) {
      const lang = resolveFaceLang()
      const words = shellWords(lang)
      return (
        <div
          dir={lang === 'ar' ? 'rtl' : 'ltr'}
          style={{
            minHeight: '100dvh', padding: 24,
            display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
            textAlign: 'center', fontFamily: "system-ui, -apple-system, 'Noto Sans Arabic', sans-serif",
            background: '#fafafa', color: '#18181b',
          }}
        >
          <h2 style={{ margin: '0 0 6px', fontSize: 18, fontWeight: 700 }}>
            {words.wrong}
          </h2>
          <button
            onClick={() => window.location.reload()}
            style={{ marginTop: 16, padding: '10px 24px', fontSize: 14, fontWeight: 600, borderRadius: 10, border: 'none', background: '#18181b', color: '#fff', cursor: 'pointer' }}
          >
            {words.reload}
          </button>
          <details style={{ marginTop: 24, maxWidth: 480, width: '100%', fontSize: 12, color: '#71717a' }}>
            <summary style={{ cursor: 'pointer' }}>{words.details}</summary>
            <pre dir="ltr" style={{ whiteSpace: 'pre-wrap', wordBreak: 'break-word', textAlign: 'left', fontSize: 12, color: '#52525b', background: '#f4f4f5', padding: 12, borderRadius: 8, border: '1px solid #e4e4e7', marginTop: 8 }}>
              {this.state.error.message}
            </pre>
          </details>
        </div>
      )
    }
    return this.props.children
  }
}

function dismissSplash() {
  const el = document.getElementById('app-splash')
  if (!el) return
  const hide = () => {
    el.classList.add('hide')
    setTimeout(() => el.remove(), 450)
  }
  requestAnimationFrame(() => requestAnimationFrame(hide))
}

let _reactRoot = null
function getReactRoot() {
  if (!_reactRoot) _reactRoot = ReactDOM.createRoot(document.getElementById('root'))
  return _reactRoot
}

function AccountBoundary({ children }) {
  const [k, setK] = React.useState(identityAccountEpoch)
  React.useEffect(() => {
    const off = onIdentityChange(({ accountEpoch }) => { setTimeout(() => setK(accountEpoch), 0) })
    setK(identityAccountEpoch())
    return off
  }, [])
  return <React.Fragment key={k}>{children}</React.Fragment>
}

function mountApp() {
  noteGateScreen('app')
  getReactRoot().render(
    <React.StrictMode>
      <ErrorBoundary>
        <AccountBoundary>
          <App />
        </AccountBoundary>
        {_WK_GAME ? null : <WhackaBadge />}
      </ErrorBoundary>
    </React.StrictMode>,
  )
  dismissSplash()
}

function mountLock(status) {
  noteGateScreen('lock')
  getReactRoot().render(
    <React.StrictMode>
      <ErrorBoundary>
        <GateLock status={status} />
      </ErrorBoundary>
    </React.StrictMode>,
  )
  dismissSplash()
}

async function bootGated() {
  const projectId = import.meta.env.VITE_PROJECT_ID
  if (!projectId || import.meta.env.VITE_PREVIEW_TOKEN) { mountApp(); return }
  const magic = popMagicKey()

  if (!magic && gateSeedIsOpen()) {
    mountApp()
    fetchGateStatus().then((status) => {
      if (!status) return
      setGateSeed(!status.gated)
      if (!status.gated) { clearGateToken(); return }
      if (!status.unlocked) mountLock(status)
    }).catch(() => {})
    return
  }

  try {
    if (magic) { try { await submitGateCode(magic) } catch {} }
    const status = await fetchGateStatus()
    if (status) setGateSeed(!status.gated)
    if (!status || !status.gated || status.unlocked) {
      if (status && !status.gated) clearGateToken()
      mountApp(); return
    }
    mountLock(status)
  } catch {
    if (gateSeedIsLocked()) mountLock({ gated: true, unlocked: false })
    else mountApp()
  }
}

function exchangeWkCode(code, continueBoot) {
  const API_BASE = import.meta.env.VITE_API_BASE || ''
  sdkFetch(`${API_BASE}/api/auth/exchange-code`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ code }),
  }, { timeoutMs: 15_000, route: 'auth/exchange-code' })
    .then((res) => (res.ok ? res.json() : Promise.reject(new Error('exchange failed'))))
    .then(({ token, supabaseToken, user }) => {
      try {
        storeSet('__whacka_auth_token', token)
        storeSet('__whacka_auth_user', JSON.stringify(user))
      } catch { /* ignore */ }
      if (supabaseToken) setSupabaseToken(supabaseToken)
      if (storageDenied() && typeof continueBoot === 'function') {
        import('./lib/auth')
          .then(({ adoptSession }) => adoptSession(user || null))
          .catch(() => {})
          .finally(continueBoot)
        return
      }
      window.location.reload()
    })
    .catch((err) => {
      console.error('[auth] Google sign-in exchange failed:', err)
      if (typeof continueBoot === 'function') continueBoot()
    })
}

;(function handleOAuthReturn() {
  let code = null
  try {
    const stashed = window.__wkOAuth
    const ret = stashed || parseOAuthReturnHash(location.hash)
    if (stashed || ret.matched) {
      code = ret.code || null
      if (!stashed) history.replaceState(null, '', ret.to || (location.pathname + location.search))
      try { delete window.__wkOAuth } catch { /* ignore */ }
    }
  } catch { /* ignore */ }

  if (!code) { bootGated(); return }
  exchangeWkCode(code, bootGated)
})()
