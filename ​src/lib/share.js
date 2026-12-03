import { db } from './db.js';

function digitsOnly(phone) {
  return String(phone || '').replace(/[^\d]/g, '');
}

export function isInAppBrowser(ua) {
  const s = ua || (typeof navigator !== 'undefined' && navigator.userAgent) || '';
  return /Instagram|FBAN|FBAV|FB_IAB|FBIOS|Messenger|MicroMessenger|TikTok|musical_ly|Bytedance|\bLine\//i.test(s);
}

function openUrl(url) {
  if (isInAppBrowser()) {
    window.location.href = url;
    return;
  }
  const w = window.open(url, '_blank', 'noopener');
  if (!w) window.location.href = url;
}

function waSafeText(text) {
  return String(text)
    .replace(/[\u{10000}-\u{10FFFF}\u200D\uFE0F]/gu, '')
    .replace(/[ \t]{2,}/g, ' ')
    .replace(/^[ \t]+|[ \t]+$/gm, '');
}

export const share = {
  whatsapp(phone, text = '') {
    const num = digitsOnly(phone);
    const clean = waSafeText(text);
    const q = clean ? `?text=${encodeURIComponent(clean)}` : '';
    openUrl(`https://wa.me/${num}${q}`);
  },

  whatsappOrder({ phone, text = '', record, collection = 'orders', groupId, visibleTo, id } = {}) {
    let saved = Promise.resolve({ saved: false });
    if (record && typeof record === 'object') {
      try {
        const slug = String(collection).toLowerCase().replace(/[^a-z0-9_-]+/g, '-').replace(/^[^a-z0-9]+/, '').slice(0, 41) || 'orders';
        saved = db.insertShared(collection, record, id, {
          groupId: groupId || `key:${slug}`,
          visibleTo: visibleTo || 'creator-and-admin',
          keepalive: true,
        }).then(
          () => ({ saved: true }),
          () => ({ saved: false }),
        );
      } catch {
        // استمرار فتح واتساب حتى لو تعذر الحفظ الفوري
      }
    }
    this.whatsapp(phone, text);
    return saved;
  },

  sms(phone, body = '') {
    const q = body ? `?&body=${encodeURIComponent(body)}` : '';
    openUrl(`sms:${phone}${q}`);
  },

  email({ to = '', subject = '', body = '' } = {}) {
    const params = [];
    if (subject) params.push(`subject=${encodeURIComponent(subject)}`);
    if (body) params.push(`body=${encodeURIComponent(body)}`);
    openUrl(`mailto:${to}${params.length ? '?' + params.join('&') : ''}`);
  },

  async link({ title = '', text = '', url = '' } = {}) {
    if (typeof navigator !== 'undefined' && navigator.share) {
      try { await navigator.share({ title, text, url }); return 'shared'; }
      catch (e) { if (e && e.name === 'AbortError') return 'failed'; }
    }
    return (await this.copy(url || text)) ? 'copied' : 'failed';
  },

  async copy(text) {
    try { await navigator.clipboard.writeText(String(text ?? '')); return true; }
    catch { return false; }
  },
};
