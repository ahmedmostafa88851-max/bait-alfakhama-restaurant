// src/lib/calories.js

function toNum(v, fallback = 0) {
  if (typeof v === 'number') return Number.isFinite(v) ? v : fallback
  if (typeof v === 'string') {
    const n = Number(v.replace(/[^\d.-]/g, ''))
    return Number.isFinite(n) ? n : fallback
  }
  return fallback
}

function canon(str = '') {
  return String(str || '')
    .replace(/[\u064B-\u065F\u0670]/g, '')
    .replace(/[إأآا]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase()
}

export function formatCalories(cal) {
  const n = Math.max(0, Math.round(toNum(cal, 0)))
  if (!n) return ''
  return `${n.toLocaleString('en-US')} سعرة`
}

// تقدير سعرات وحدة واحدة من الصنف حسب نوعه، طريقة تحضيره، والحجم
export function estimateUnitCalories(item, sizeLabel = '', mult = 1) {
  if (!item) return 0
  const explicit = toNum(item?.calories ?? item?.kcal, 0)
  const text = canon(`${item?.name || ''} ${item?.category || ''} ${item?.desc || ''}`)
  const sizeText = canon(sizeLabel)
  const m = Math.max(0.25, toNum(mult, 1))

  if (explicit > 0) {
    return Math.round(explicit * m)
  }

  // سمبوسة (الصحن 6 حبات)
  if (/سمبوس/.test(text)) {
    if (/جبن/.test(sizeText)) return Math.round(690 * m)
    if (/دجاج/.test(sizeText)) return Math.round(660 * m)
    return Math.round(740 * m)
  }

  // كبة
  if (/كبه|كبة/.test(text)) {
    return Math.round(680 * m)
  }

  // دجاج (900 جرام للدجاجة الكاملة حسب طريقة التحضير)
  if (/دجاج|فروج|شواي|شوايه|فحم/.test(text)) {
    let fullChickenCalories = 1250
    if (/مضغوط|مقلي|بروست|سمن/.test(text)) {
      fullChickenCalories = 1450
    } else if (/مندي|حنيذ/.test(text)) {
      fullChickenCalories = 1300
    } else if (/مظبي|شواي|شوايه|فحم|مشو/.test(text)) {
      fullChickenCalories = 1150
    }
    return Math.round(fullChickenCalories * m)
  }

  // أطباق اللحوم
  if (/لحم|تيس|حاشي|نعيمي|هرفي|ذبيح|مندي|مظبي|مضغوط|حنيذ/.test(text)) {
    if (/ربع/.test(sizeText)) return 2450
    if (/(نص|نصف)/.test(sizeText)) return 4900
    if (/(تيس|ذبيح|كامل|وليم)/.test(sizeText)) return 9800
    if (/كيلو\s*ونص/.test(sizeText)) return 3600
    if (/كيلو/.test(sizeText)) return 2400
    return Math.round(720 * m)
  }

  // مشويات
  if (/مشو|كباب|اوصال|شيش|ريش|طرب/.test(text)) {
    return Math.round(640 * m)
  }

  // سلطات ومقبلات وإيدامات وحلويات
  if (/سلط/.test(text)) return Math.round(180 * m)
  if (/متبل|حمص|بابا/.test(text)) return Math.round(290 * m)
  if (/ايدام|مرق/.test(text)) return Math.round(260 * m)
  if (/حلى|حلويات|كنافه|بسبوس/.test(text)) return Math.round(420 * m)

  return Math.round(450 * m)
}

export function estimateRiceCalories(riceLabel = '', qty = 1) {
  const q = Math.max(0, toNum(qty, 0))
  if (!q) return 0
  const rText = canon(riceLabel)
  if (/مثلوث/.test(rText)) return Math.round(370 * q)
  if (/عسير|بخار/.test(rText)) return Math.round(340 * q)
  if (/مندي/.test(rText)) return Math.round(320 * q)
  if (/بشاور/.test(rText)) return Math.round(310 * q)
  return Math.round(320 * q)
}

export function estimateExtraCalories(extraLabel = '', qty = 1) {
  const q = Math.max(0, toNum(qty, 0))
  if (!q) return 0
  const eText = canon(extraLabel)
  if (/حلى/.test(eText)) return Math.round(380 * q)
  if (/لبن|زبادي|خيار/.test(eText)) return Math.round(130 * q)
  if (/سلط/.test(eText)) return Math.round(110 * q)
  if (/كشن/.test(eText)) return Math.round(160 * q)
  if (/دق|صوص|حار/.test(eText)) return Math.round(45 * q)
  if (/ايدام|مرق/.test(eText)) return Math.round(220 * q)
  return Math.round(120 * q)
}

// السعرات المعروضة على كرت الصنف في المنيو الخارجي
export function getCardCaloriesText(item) {
  if (!item) return ''
  const cal = estimateUnitCalories(item, '', 1)
  return cal > 0 ? `~ ${formatCalories(cal)}` : ''
}

// السعرات الإجمالية داخل ItemSheet حسب الاختيارات الحالية
export function calculateSheetCalories({
  item,
  sizeRows = [],
  sizeCounts = {},
  riceOptions = [],
  riceCounts = {},
  sideExtras = [],
  extraCounts = {},
  orderQty = 1,
}) {
  if (!item) return 0

  let sizeCal = 0
  for (const row of sizeRows) {
    const c = toNum(sizeCounts[row.id], 0)
    if (c > 0) {
      sizeCal += estimateUnitCalories(item, row.label, (row.mult || 1) * c)
    }
  }
  if (sizeCal === 0) {
    sizeCal = estimateUnitCalories(item, '', 1)
  }

  let riceCal = 0
  for (const r of riceOptions) {
    const c = toNum(riceCounts[r.id], 0)
    if (c > 0) {
      riceCal += estimateRiceCalories(r.label, c)
    }
  }

  let extraCal = 0
  for (const ex of sideExtras) {
    const c = toNum(extraCounts[ex.id], 0)
    if (c > 0) {
      extraCal += estimateExtraCalories(ex.label, c)
    }
  }

  const perOrder = Math.max(0, sizeCal + riceCal + extraCal)
  return perOrder * Math.max(1, toNum(orderQty, 1))
}
