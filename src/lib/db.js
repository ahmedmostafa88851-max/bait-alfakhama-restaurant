/**
 * Database helper — direct Supabase persistence on `public.app_data`
 * with backward-compatible `db` API methods and local fallback cache.
 */

import { createClient } from '@supabase/supabase-js'

const SUPABASE_URL =
  import.meta.env.VITE_SUPABASE_URL ||
  'https://hgvdfxwryrgiltjeojiw.supabase.co'

const SUPABASE_ANON_KEY =
  import.meta.env.VITE_SUPABASE_ANON_KEY ||
  'sb_publishable_22uvtFKPYNze_6kRmn-ilg_CL5FlJt8'

const TABLE_NAME = 'app_data'

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
  },
})

const _listeners = new Map()
let _subSeq = 0

function _storageKey(collection) {
  return `bait_alfakhama_app_data__${collection}`
}

function _readLocal(collection) {
  try {
    const raw = localStorage.getItem(_storageKey(collection))
    if (!raw) return []
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

function _writeLocal(collection, rows) {
  try {
    localStorage.setItem(_storageKey(collection), JSON.stringify(rows))
  } catch {
    // ignore storage quota errors
  }
}

function _makeId() {
  return `${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`
}

function _matchFilters(row, filters = {}) {
  if (!filters || typeof filters !== 'object') return true
  for (const [k, v] of Object.entries(filters)) {
    if (v === undefined || v === null || v === '') continue
    if (row[k] !== v) return false
  }
  return true
}

function _applyOrder(rows, order) {
  if (!order) return rows
  const list = rows.slice()
  const parts = String(order).trim().split(/\s+/)
  const field = parts[0]
  const dir = (parts[1] || 'asc').toLowerCase() === 'desc' ? -1 : 1
  if (!field) return list
  list.sort((a, b) => {
    const av = a?.[field]
    const bv = b?.[field]
    if (av == null && bv == null) return 0
    if (av == null) return 1
    if (bv == null) return -1
    if (av < bv) return -1 * dir
    if (av > bv) return 1 * dir
    return 0
  })
  return list
}

function _emit(collection, event) {
  const set = _listeners.get(collection)
  if (!set) return
  for (const cb of [...set]) {
    try {
      cb(event)
    } catch {
      // ignore listener error
    }
  }
}

function _mergeRows(baseRows = [], extraRows = []) {
  const map = new Map()
  for (const r of Array.isArray(baseRows) ? baseRows : []) {
    if (r && r.id != null) map.set(String(r.id), r)
  }
  for (const r of Array.isArray(extraRows) ? extraRows : []) {
    if (r && r.id != null) {
      const idStr = String(r.id)
      const prev = map.get(idStr)
      map.set(idStr, prev ? { ...prev, ...r } : r)
    }
  }
  return Array.from(map.values())
}

async function _fetchCollectionRows(collection) {
  const localRows = _readLocal(collection)
  const { data, error } = await supabase
    .from(TABLE_NAME)
    .select('key, data, updated_at')
    .eq('key', collection)
    .maybeSingle()

  if (error) {
    console.warn(`[db] read "${collection}" from Supabase failed, using local cache:`, error.message)
    return localRows
  }

  const payload = data?.data
  const remoteRows = Array.isArray(payload)
    ? payload
    : Array.isArray(payload?.rows)
      ? payload.rows
      : []

  const merged = collection === 'banners' ? _mergeRows(remoteRows, localRows) : remoteRows
  _writeLocal(collection, merged)
  return merged
}

async function _saveCollectionRows(collection, rows) {
  const cleanRows = Array.isArray(rows) ? rows : []
  _writeLocal(collection, cleanRows)

  const { error } = await supabase
    .from(TABLE_NAME)
    .upsert(
      {
        key: collection,
        data: cleanRows,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'key' }
    )

  if (error) {
    console.error(`[db] write "${collection}" to Supabase failed:`, error.message)
    throw new Error(
      `تعذر الحفظ على قاعدة بيانات السيرفر (${error.message}). تأكد من صحة مفتاح Supabase وصلاحيات جدول app_data.`
    )
  }

  return cleanRows
}

export const db = {
  async insert(tableName, data, id) {
    const rows = await _fetchCollectionRows(tableName)
    const now = new Date().toISOString()
    const item = {
      ...(data && typeof data === 'object' ? data : { value: data }),
      id: id ?? data?.id ?? _makeId(),
      createdAt: data?.createdAt || now,
      updatedAt: now,
    }
    const next = [...rows.filter((r) => String(r.id) !== String(item.id)), item]
    await _saveCollectionRows(tableName, next)
    _emit(tableName, { type: 'INSERT', data: item })
    return item
  },

  async insertMany(tableName, items = []) {
    const rows = await _fetchCollectionRows(tableName)
    const now = new Date().toISOString()
    const created = (Array.isArray(items) ? items : []).map((d) => ({
      ...(d && typeof d === 'object' ? d : { value: d }),
      id: d?.id ?? _makeId(),
      createdAt: d?.createdAt || now,
      updatedAt: now,
    }))
    const ids = new Set(created.map((x) => String(x.id)))
    const next = [...rows.filter((r) => !ids.has(String(r.id))), ...created]
    await _saveCollectionRows(tableName, next)
    _emit(tableName, { type: 'INSERT_MANY', data: created })
    return created
  },

  async select(tableName, filters = {}, options = {}) {
    const all = await _fetchCollectionRows(tableName)
    let filtered = all.filter((r) => _matchFilters(r, filters))
    filtered = _applyOrder(filtered, options?.order)
    const offset = Math.max(0, Number(options?.offset || 0))
    const limit = options?.limit != null ? Math.max(0, Number(options.limit)) : filtered.length
    return filtered.slice(offset, offset + limit)
  },

  async selectAll(tableName, filters = {}, options = {}) {
    return this.select(tableName, filters, { ...options, limit: undefined, offset: 0 })
  },

  async get(tableName, id) {
    const rows = await _fetchCollectionRows(tableName)
    const targetStr = String(id ?? '').trim()
    const cleanTarget = targetStr.replace(/^#?BF-?/i, '').trim()
    return (
      rows.find((r) => {
        if (!r || !targetStr) return false
        const candidates = [r.id, r.orderNo, r.orderNumber, r.code]
          .filter((v) => v !== undefined && v !== null && String(v).trim() !== '')
          .map((v) => String(v).trim())
        return candidates.includes(targetStr) || (cleanTarget && candidates.includes(cleanTarget))
      }) || null
    )
  },

  async update(tableName, id, patch = {}) {
    const rows = await _fetchCollectionRows(tableName)
    const targetStr = String(id ?? '').trim()
    const cleanTarget = targetStr.replace(/^#?BF-?/i, '').trim()

    const matchesItem = (r) => {
      if (!r || !targetStr) return false
      const candidates = [r.id, r.orderNo, r.orderNumber, r.code]
        .filter((v) => v !== undefined && v !== null && String(v).trim() !== '')
        .map((v) => String(v).trim())
      return candidates.includes(targetStr) || (cleanTarget && candidates.includes(cleanTarget))
    }

    let updated = null
    const next = rows.map((r) => {
      if (!matchesItem(r)) return r
      updated = {
        ...r,
        ...(patch && typeof patch === 'object' ? patch : {}),
        id: r.id,
        updatedAt: new Date().toISOString(),
      }
      return updated
    })
    if (!updated) return null
    await _saveCollectionRows(tableName, next)
    _emit(tableName, { type: 'UPDATE', data: updated })
    return updated
  },

  async upsert(tableName, data, id) {
    const targetId = id ?? data?.id ?? _makeId()
    const existing = await this.get(tableName, targetId)
    if (existing) {
      return this.update(tableName, targetId, data)
    }
    return this.insert(tableName, data, targetId)
  },

  async delete(tableName, id) {
    const rows = await _fetchCollectionRows(tableName)
    const next = rows.filter((r) => String(r.id) !== String(id))
    await _saveCollectionRows(tableName, next)
    _emit(tableName, { type: 'DELETE', data: { id } })
    return true
  },

  async count(tableName, filters = {}) {
    const list = await this.select(tableName, filters)
    return list.length
  },

  async sum(tableName, field, filters = {}) {
    const list = await this.select(tableName, filters)
    return list.reduce((acc, row) => acc + (Number(row?.[field]) || 0), 0)
  },

  async avg(tableName, field, filters = {}) {
    const list = await this.select(tableName, filters)
    if (!list.length) return 0
    const total = await this.sum(tableName, field, filters)
    return total / list.length
  },

  async search(tableName, query, options = {}) {
    const q = String(query || '').trim().toLowerCase()
    const rows = await _fetchCollectionRows(tableName)
    if (!q) return rows
    const fields = Array.isArray(options?.fields) && options.fields.length ? options.fields : null
    return rows.filter((row) => {
      const target = fields
        ? fields.map((f) => row?.[f]).join(' ')
        : JSON.stringify(row)
      return String(target).toLowerCase().includes(q)
    })
  },

  async increment(tableName, id, field, by = 1) {
    const current = await this.get(tableName, id)
    if (!current) return null
    const nextVal = (Number(current?.[field]) || 0) + Number(by || 1)
    return this.update(tableName, id, { [field]: nextVal })
  },

  async batch(ops = []) {
    const results = []
    for (const op of Array.isArray(ops) ? ops : []) {
      if (!op || !op.type || !op.collection) continue
      if (op.type === 'insert') results.push(await this.insert(op.collection, op.data, op.id))
      else if (op.type === 'update') results.push(await this.update(op.collection, op.id, op.data))
      else if (op.type === 'upsert') results.push(await this.upsert(op.collection, op.data, op.id))
      else if (op.type === 'delete') results.push(await this.delete(op.collection, op.id))
    }
    return results
  },

  async insertShared(tableName, data, id) { return this.insert(tableName, data, id) },
  async insertManyShared(tableName, items) { return this.insertMany(tableName, items) },
  async selectShared(tableName, filters, options) { return this.select(tableName, filters, options) },
  async selectAllShared(tableName, filters, options) { return this.selectAll(tableName, filters, options) },
  async getShared(tableName, id) { return this.get(tableName, id) },
  async updateShared(tableName, id, data) { return this.update(tableName, id, data) },
  async upsertShared(tableName, data, id) { return this.upsert(tableName, data, id) },
  async deleteShared(tableName, id) { return this.delete(tableName, id) },
  async countShared(tableName, filters) { return this.count(tableName, filters) },
  async sumShared(tableName, field, filters) { return this.sum(tableName, field, filters) },
  async avgShared(tableName, field, filters) { return this.avg(tableName, field, filters) },
  async searchShared(tableName, query, options) { return this.search(tableName, query, options) },
  async incrementShared(tableName, id, field, by) { return this.increment(tableName, id, field, by) },

  subscribe(tableName, callback) {
    if (!_listeners.has(tableName)) _listeners.set(tableName, new Set())
    _listeners.get(tableName).add(callback)

    let channel = null
    try {
      const channelName = `realtime_${TABLE_NAME}_${tableName}_${++_subSeq}`
      channel = supabase
        .channel(channelName)
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: TABLE_NAME, filter: `key=eq.${tableName}` },
          async () => {
            const latest = await _fetchCollectionRows(tableName)
            callback({ type: 'SYNC', rows: latest })
          }
        )
      channel.subscribe((status, err) => {
        if (err) {
          console.warn(`[db] realtime subscription warning for "${tableName}":`, err.message || err)
        }
      })
    } catch (e) {
      console.warn(`[db] realtime subscription skipped for "${tableName}":`, e?.message || e)
    }

    const unsubscribe = () => {
      _listeners.get(tableName)?.delete(callback)
      if (channel) {
        try {
          supabase.removeChannel(channel)
        } catch {
          // ignore cleanup error
        }
      }
    }

    unsubscribe.unsubscribe = unsubscribe
    return unsubscribe
  },

  subscribeShared(tableName, callback) {
    return this.subscribe(tableName, callback)
  },
  }
