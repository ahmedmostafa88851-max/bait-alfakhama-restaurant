/**
 * Storage helper — fetch remote files and upload local files to
 * project-scoped persistent storage. Returns a URL: permanent and public, or —
 * with { private: true } — one that opens only for people who can read the
 * row it is saved in (the server swaps in a working link on every read;
 * src/lib/files/private-files.ts).
 *
 * Failures throw the SDK's standard Error: .message = the server's sentence,
 * .status, .code — PAYLOAD_TOO_LARGE (also a file over the per-file cap,
 * refused on the device before it is sent), QUOTA_EXCEEDED (storage ceiling),
 * DAILY_LIMIT, RATE_LIMITED, HOST_NOT_APPROVED / SECRET_MISSING (fromUrl with
 * headers), UPSTREAM_FAILED / RESPONSE_TOO_LARGE (the remote file), BAD_REQUEST …;
 * TIMEOUT / NETWORK carry no status (the server never answered).
 */

import { getAuthHeaders, getHeaders } from './_headers'
import { absorbSessionRenewal } from './_session-expiry'
import { showWriteLimitNotice } from './_write-notice'
import { showIntegrationNotice } from './_integration-notice'
import { sdkFetch } from './_fetch'
import { withVisitorCheck } from './_visitor-check'
import { throwFromResponse } from './_errors'
import { overUploadCap } from './_too-large'

function uploadMaxMb() {
  const env = (typeof import.meta !== 'undefined' && import.meta.env) || {}
  const n = Number(env.VITE_WHACKA_UPLOAD_MAX_MB)
  return Number.isFinite(n) && n > 0 ? n : 25
}

const API_BASE = import.meta.env.VITE_API_BASE || ''
const PROJECT_ID = import.meta.env.VITE_PROJECT_ID
const UPLOAD_TIMEOUT_MS = 120_000
const uploadTimeoutMs = () => Math.round(UPLOAD_TIMEOUT_MS * Math.max(1, uploadMaxMb() / 25))

export const storage = {
  async fromUrl(source, options = {}) {
    const spec = source && typeof source === 'object' ? source : null
    const url = spec ? '' : String(source || '')
    console.log('[storage] fromUrl:', spec ? `action ${spec.action}` : url.substring(0, 80))

    const body = spec ? { action: spec.action, params: spec.params || {} } : { url }
    if (options.filename) body.filename = options.filename
    if (options.private) body.private = true
    if (!spec && options.headers && typeof options.headers === 'object') body.headers = options.headers

    const res = await withVisitorCheck((extra) => sdkFetch(`${API_BASE}/api/app/${PROJECT_ID}/storage/from-url`, {
      method: 'POST',
      headers: { ...getHeaders(), ...extra },
      body: JSON.stringify(body),
    }, { timeoutMs: uploadTimeoutMs(), route: 'storage/from-url' }))
    absorbSessionRenewal(res)

    if (!res.ok) {
      try {
        await throwFromResponse(res, 'Failed to fetch and store URL', 'storage/from-url')
      } catch (e) {
        if (e.status === 429) showWriteLimitNotice({ kind: (e.code === 'QUOTA_EXCEEDED') ? 'uploadFull' : 'upload' })
        else if (e.code === 'HOST_NOT_APPROVED') showIntegrationNotice({ kind: 'hostPending' })
        else if (e.code === 'SECRET_MISSING') showIntegrationNotice({ kind: 'secretMissing' })
        throw e
      }
    }

    const data = await res.json()
    console.log('[storage] fromUrl done:', data.url)
    return data
  },

  async upload(blob, filename = 'file.bin', options = {}) {
    if (filename && typeof filename === 'object') {
      options = filename
      filename = (blob && blob.name) || 'file.bin'
    }
    if (!blob || typeof blob.size !== 'number') {
      const err = new Error('الملف غير صالح للرفع')
      err.code = 'BAD_REQUEST'
      throw err
    }
    console.log('[storage] upload:', filename, `(${blob.size} bytes)`)

    const maxMb = uploadMaxMb()
    if (blob.size > maxMb * 1024 * 1024) throw overUploadCap('storage/upload', blob.size, maxMb)

    const formData = new FormData()
    formData.append('file', blob, filename)
    if (options && options.private) formData.append('private', 'true')

    const res = await sdkFetch(`${API_BASE}/api/app/${PROJECT_ID}/storage/upload`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: formData,
    }, { timeoutMs: uploadTimeoutMs(), route: 'storage/upload' })
    absorbSessionRenewal(res)

    if (!res.ok) {
      try {
        await throwFromResponse(res, 'Upload failed', 'storage/upload')
      } catch (e) {
        if (e.status === 429) showWriteLimitNotice({ kind: (e.code === 'QUOTA_EXCEEDED') ? 'uploadFull' : 'upload' })
        throw e
      }
    }

    const data = await res.json()
    console.log('[storage] upload done:', data.url)
    return data
  },
}
