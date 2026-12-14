// useLive.js
import { useState, useEffect, useRef, useCallback, useSyncExternalStore } from 'react'
import { db } from './db'
import { LIST_DEFAULT_LIMIT } from './_list-limit'
import { onRealtimeResync } from './_realtime-share'
import { onIdentityChange, identityEpoch } from './_identity-change'
import { dropCachedReads } from './_live-refresh'
import { earliestLinkExpiry, LINK_RENEW_MARGIN_MS } from './_private-files'
import { includeOf, linkedCollections, linkedIds, linkedChangeMatters } from './_include'

const DEBOUNCE_MS = 120
const MAX_WAIT_MS = 1200
const MIN_READ_GAP_MS = 250
const RECOVERY_MIN_GAP_MS = 3000
const CACHE_PREFIX = 'fakhama_live_cache_v1:'

function normalizeRows(rows) {
  if (Array.isArray(rows)) return rows.filter(Boolean)
  if (rows && Array.isArray(rows.rows)) return rows.rows.filter(Boolean)
  return []
}

function safeJsonStringify(val, fallback = '') {
  try {
    return JSON.stringify(val)
  } catch {
    return fallback
  }
}

function cacheKeyFor(shared, collection, filtersKey) {
  return `${CACHE_PREFIX}${shared ? 'shared' : 'user'}:${collection}:${filtersKey}`
}

function readInitialCache(shared, collection, filtersKey) {
  if (typeof localStorage === 'undefined') return []
  try {
    const raw = localStorage.getItem(cacheKeyFor(shared, collection, filtersKey))
    if (!raw) return []
    const parsed = JSON.parse(raw)
    return normalizeRows(parsed)
  } catch {
    return []
  }
}

function writeCache(shared, collection, filtersKey, rows) {
  if (typeof localStorage === 'undefined') return
  try {
    const slice = Array.isArray(rows) ? rows.slice(0, 120) : []
    localStorage.setItem(cacheKeyFor(shared, collection, filtersKey), JSON.stringify(slice))
  } catch {
    // تجاهل امتلاء التخزين أو قيود الخصوصية
  }
}

function useIdentityEpoch() {
  return useSyncExternalStore(onIdentityChange, identityEpoch, identityEpoch)
}

function createLiveHook(selectFn, subscribeFn, shared) {
  return function useLiveData(collection, opts = {}) {
    const { filters, limit = LIST_DEFAULT_LIMIT, order } = opts
    const include = includeOf(opts)
    const filtersKey = safeJsonStringify(filters || {}, '{}')
    const includeKey = include ? safeJsonStringify(include, '') : ''

    const initialCached = useRef(readInitialCache(shared, collection, filtersKey)).current
    const [data, setData] = useState(initialCached)
    const [loading, setLoading] = useState(initialCached.length === 0)
    const [error, setError] = useState(null)

    const paramsRef = useRef({})
    paramsRef.current = { collection, filters, limit, order, include, filtersKey }

    const runRef = useRef(async () => {})
    const refetch = useCallback(() => runRef.current(true), [])

    const epoch = useIdentityEpoch()
    const shownEpochRef = useRef(epoch)

    useEffect(() => {
      let alive = true
      if (shownEpochRef.current !== epoch) {
        shownEpochRef.current = epoch
        setData([])
        setError(null)
        setLoading(true)
      }

      let lastRunAt = 0
      let lastNoticeAt = 0
      let shownLinks = new Map()
      let renewTimer = null

      const renewLinks = (rows) => {
        if (renewTimer) {
          clearTimeout(renewTimer)
          renewTimer = null
        }
        const exp = earliestLinkExpiry(rows)
        if (exp == null) return
        renewTimer = setTimeout(
          () => {
            renewTimer = null
            if (alive) run(true)
          },
          Math.max(60_000, exp - Date.now() - LINK_RENEW_MARGIN_MS),
        )
      }

      const run = async (fresh = false) => {
        const now = Date.now()
        if (!fresh && lastRunAt > 0 && now - lastRunAt < MIN_READ_GAP_MS) {
          return
        }
        lastRunAt = now
        const p = paramsRef.current
        if (fresh) dropCachedReads(p.collection, lastNoticeAt || now)
        try {
          const rawRows = await selectFn(
            p.collection,
            p.filters || {},
            p.include
              ? { limit: p.limit, order: p.order, include: p.include }
              : { limit: p.limit, order: p.order },
          )
          const rows = normalizeRows(rawRows)
          if (alive) {
            setData(rows)
            setError(null)
            writeCache(shared, p.collection, p.filtersKey, rows)
            renewLinks(rows)
            if (p.include) shownLinks = linkedIds(rows, p.include)
          }
        } catch (e) {
          if (alive) setError(e)
        } finally {
          if (alive) setLoading(false)
        }
      }
      runRef.current = run

      run(true)

      let timer = null
      let firstPendingAt = 0
      const schedule = () => {
        if (!alive) return
        const now = Date.now()
        lastNoticeAt = now
        if (!firstPendingAt) firstPendingAt = now
        if (timer) clearTimeout(timer)
        const fireAt = Math.max(
          Math.min(now + DEBOUNCE_MS, firstPendingAt + MAX_WAIT_MS),
          lastRunAt + MIN_READ_GAP_MS,
        )
        timer = setTimeout(() => {
          firstPendingAt = 0
          timer = null
          run(true)
        }, Math.max(0, fireAt - now))
      }

      const sub = subscribeFn(collection, schedule)
      const linkedSubs = linkedCollections(include, collection, shared).map((l) =>
        l.shared
          ? db.subscribeShared(l.collection, onLinked(l.collection))
          : db.subscribe(l.collection, onLinked(l.collection)),
      )

      function onLinked(linkedCollection) {
        return (ev) => {
          if (linkedChangeMatters(ev, shownLinks.get(linkedCollection))) schedule()
        }
      }

      let lastRecoveryAt = 0
      const recover = () => {
        if (!alive) return
        const now = Date.now()
        if (now - lastRecoveryAt < RECOVERY_MIN_GAP_MS) return
        lastRecoveryAt = now
        schedule()
      }

      const offResync = onRealtimeResync(recover)
      const hasDom = typeof document !== 'undefined' && typeof window !== 'undefined'
      const onVisible = () => {
        if (document.visibilityState === 'visible') recover()
      }
      const onOnline = () => recover()

      if (hasDom) {
        try {
          document.addEventListener('visibilitychange', onVisible)
          window.addEventListener('online', onOnline)
        } catch {
          // تجاهل في البيئات غير الداعمة
        }
      }

      return () => {
        alive = false
        if (timer) clearTimeout(timer)
        if (renewTimer) clearTimeout(renewTimer)
        try {
          offResync()
        } catch {
          // تجاهل
        }
        if (hasDom) {
          try {
            document.removeEventListener('visibilitychange', onVisible)
            window.removeEventListener('online', onOnline)
          } catch {
            // تجاهل
          }
        }
        try {
          if (sub && sub.unsubscribe) sub.unsubscribe()
        } catch {
          // تجاهل
        }
        for (const s of linkedSubs) {
          try {
            if (s && s.unsubscribe) s.unsubscribe()
          } catch {
            // تجاهل
          }
        }
      }
    }, [collection, filtersKey, includeKey, limit, order, epoch])

    return { data, loading, error, refetch }
  }
}

export const useLiveShared = createLiveHook(
  (c, f, o) => db.selectShared(c, f, o),
  (c, cb) => db.subscribeShared(c, cb),
  true,
)

export const useLive = createLiveHook(
  (c, f, o) => db.select(c, f, o),
  (c, cb) => db.subscribe(c, cb),
  false,
)
