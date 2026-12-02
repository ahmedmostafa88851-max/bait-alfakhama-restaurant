// ثوابت المطعم: الأقسام، حالات الطلب، أدوات التنسيق

export const BRAND = {
  name: 'مطاعم بيت الفخامة',
  shortName: 'بيت الفخامة',
  tagline: 'مندي • مظبي • مدفون • سفر ملكية',
  // بدون صورة شعار مرفوعة: يظهر الشعار الافتراضي (المونوغرام الذهبي البسيط)
  logo: '',
}

// شعار قديم مزدحم التفاصيل — يُتجاهَل تلقائيًا لصالح الشعار الافتراضي الجديد
export const LEGACY_LOGO = 'https://api.whacka.app/storage/v1/object/public/app-images/ff81edd2-69c5-497a-b004-fe58cfd2f931/images/fakhama_emblem.png?v=dcc524d954'

// صورة الشعار المرفوعة فعليًا (فارغة = استخدم الشعار الافتراضي)
export function customLogo(settings) {
  const url = String(settings?.logo || '').trim()
  if (!url || url === LEGACY_LOGO) return ''
  return url
}

export const WHATSAPP_NUMBERS = ['966538496663', '966539737778', '966558286866']
export const PHONE_NUMBERS = ['0538496663', '0539737778', '0558286866']

export const CATEGORIES = [
  {
    key: 'chicken',
    name: 'الدجاج',
    hint: 'مندي • فحم • مظبي • مدفون',
    icon: 'drumstick',
    image: 'https://images.unsplash.com/photo-1781334266250-a7e72fdf539f?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&q=80&w=900',
  },
  {
    key: 'meat',
    name: 'اللحوم',
    hint: 'تيوس بلدية • مندي • حنيذ',
    icon: 'beef',
    image: 'https://images.unsplash.com/photo-1777716003985-68fed08d0c7e?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&q=80&w=900',
  },
  {
    key: 'grills',
    name: 'المشويات',
    hint: 'كباب • شيش طاووق • أوصال',
    icon: 'flame',
    note: 'يستغرق وقت تحضير المشويات من 15 – 25 دقيقة',
    image: 'https://api.whacka.app/storage/v1/object/public/app-images/ff81edd2-69c5-497a-b004-fe58cfd2f931/a99a3df0-c1ff-4f34-b90f-4aab8971e8e1.jpg',
  },
  {
    key: 'idam',
    name: 'الإيدامات',
    hint: 'ملوخية • بامية • مشكل',
    icon: 'soup',
    image: 'https://images.unsplash.com/photo-1542528180-0c79567c66de?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&q=80&w=900',
  },
  {
    key: 'salads',
    name: 'السلطات والمقبلات',
    hint: 'فتوش • حمص • متبل',
    icon: 'salad',
    image: 'https://images.unsplash.com/photo-1767114915974-3481fa23cbb0?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&q=80&w=900',
  },
  {
    key: 'desserts',
    name: 'الحلويات',
    hint: 'تيراميسو • كراميل • فواكه',
    icon: 'cake',
    image: 'https://images.unsplash.com/photo-1605490813174-3f981e2651a2?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&q=80&w=900',
  },
  {
    key: 'drinks',
    name: 'العصائر والمشروبات',
    hint: 'عصائر طازجة • مشروبات غازية',
    icon: 'cup',
    image: 'https://images.unsplash.com/photo-1613478223719-2ab802602423?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&q=80&w=900',
  },
]

const U = (id) => `https://images.unsplash.com/${id}?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&q=80&w=900`

export const CATEGORY_IMAGES = {
  chicken: [
    U('photo-1781334266250-a7e72fdf539f'),
    U('photo-1757715377796-2a368ec7499e'),
    U('photo-1775039983802-b3eb3f68cd2c'),
    U('photo-1708184528306-f75a0a5118ee'),
  ],
  meat: [
    U('photo-1777716003985-68fed08d0c7e'),
    U('photo-1734987052573-0fbe611842ae'),
    U('photo-1692106914406-093b0df73a10'),
  ],
  grills: [
    'https://api.whacka.app/storage/v1/object/public/app-images/ff81edd2-69c5-497a-b004-fe58cfd2f931/a99a3df0-c1ff-4f34-b90f-4aab8971e8e1.jpg',
    'https://api.whacka.app/storage/v1/object/public/app-images/ff81edd2-69c5-497a-b004-fe58cfd2f931/90965e0f-072e-436e-bde7-9916983b6d6b.jpg',
    'https://api.whacka.app/storage/v1/object/public/app-images/ff81edd2-69c5-497a-b004-fe58cfd2f931/2897281e-1821-427d-89d7-7c62d8313b4c.jpg',
  ],
  idam: [
    U('photo-1542528180-0c79567c66de'),
    U('photo-1653983194833-7a10838b12f4'),
  ],
  salads: [
    U('photo-1767114915974-3481fa23cbb0'),
    U('photo-1653983194833-7a10838b12f4'),
  ],
  desserts: [
    U('photo-1605490813174-3f981e2651a2'),
    U('photo-1631206753348-db44968fd440'),
    U('photo-1681564334698-8c85a9b4b1f8'),
  ],
  drinks: [
    U('photo-1613478223719-2ab802602423'),
    U('photo-1689066117649-0ca9762fc92c'),
    U('photo-1641659735894-45046caad624'),
  ],
}

export const IMAGE_CREDITS = [
  'Nawfal Sha', 'X F', 'Louis Hansel', 'Chetanya Sharma',
  'Hanxiao Xu', 'Mateusz Feliksik', 'Saile Ilyas',
  '2SIF', 'salahgraphic', 'moerschy', 'RitaE',
]

// أحجام الدجاج الأساسية (تُستخدم كقيمة افتراضية وللعرض المختصر في شريط الأقسام)
export const CHICKEN_BASE_SIZES = [
  { id: 'full', label: 'حبة دجاج سادة', note: '', price: 30, group: 'size' },
  { id: 'half', label: 'نصف دجاج سادة', note: '', price: 15, group: 'size' },
]

// خيارات الرز — بالترتيب المعتمد والأسعار (تُضاف على سعر الطبق)
export const RICE_CHOICES = [
  { id: 'rice_basmati', label: 'رز بشاور', note: '', price: 7, group: 'choice' },
  { id: 'rice_mandi', label: 'رز مندي', note: '', price: 7, group: 'choice' },
  { id: 'rice_bukhari', label: 'رز بخاري', note: '', price: 7, group: 'choice' },
  { id: 'rice_matlotha_basmati', label: 'رز مثلوثة بشاور', note: '', price: 9, group: 'choice' },
  { id: 'rice_matlotha_mandi', label: 'رز مثلوثة مندي', note: '', price: 9, group: 'choice' },
]

// «بدون رز» — يظهر في قسم اللحوم فقط، مع تنبيه (لحفظ النعمة)
export const NO_RICE_CHOICE = {
  id: 'rice_none', label: 'بدون رز', note: 'لحفظ النعمة', price: 0, group: 'choice',
}

// إضافات جانبية ثابتة تظهر داخل نافذة تفاصيل الصنف فقط (اختيار متعدد)
export const SIDE_EXTRAS = [
  { id: 'side_onion', label: 'كشنة بصل', price: 3 },
  { id: 'side_sauce', label: 'دقة / صوص حار', price: 3 },
  { id: 'side_idam_small', label: 'إيدام — صغير', price: 4 },
  { id: 'side_idam_large', label: 'إيدام — كبير', price: 6 },
  { id: 'side_dessert_small', label: 'حلى صغير', price: 3 },
  { id: 'side_dessert_large', label: 'حلى كبير', price: 6 },
]

// الأقسام التي تظهر فيها الإضافات الجانبية، وما يظهر داخل كل قسم
// المشويات: كل الإضافات (كشنة، صوص، إيدام، حلى صغير وكبير)
// الإيدامات: بدون «إيدام صغير/كبير» (لأنها من نفس القسم) مع إضافة الحلى
// الحلويات: بدون أي إضافات إطلاقًا
// العصائر: بدون أي إضافات مالحة
export const SIDE_EXTRAS_BY_CATEGORY = {
  chicken: ['side_onion', 'side_sauce', 'side_idam_small', 'side_idam_large', 'side_dessert_small', 'side_dessert_large'],
  meat: ['side_onion', 'side_sauce', 'side_idam_small', 'side_idam_large', 'side_dessert_small', 'side_dessert_large'],
  grills: ['side_onion', 'side_sauce', 'side_idam_small', 'side_idam_large', 'side_dessert_small', 'side_dessert_large'],
  idam: ['side_onion', 'side_sauce', 'side_dessert_small', 'side_dessert_large'],
  desserts: [],
  drinks: [],
}

export const SIDE_EXTRAS_CATEGORIES = Object.keys(SIDE_EXTRAS_BY_CATEGORY)

// أقسام لا تظهر فيها أي إضافات محفوظة داخل الصنف (حلويات)
export const NO_ADDONS_CATEGORIES = ['desserts']

// كلمات تدل على إضافة مالحة — تُخفى في العصائر
export const SAVORY_EXTRA_WORDS = ['كشنة', 'بصل', 'إيدام', 'صوص', 'حار', 'دقة', 'مخلل', 'سلطة']

// الأقسام التي تُخفي الإضافات المالحة المحفوظة داخل الصنف
export const NO_SAVORY_ADDONS_CATEGORIES = ['drinks']

// رز مجاني مع اللحوم (بدون أي زيادة على سعر الطبق)
export const FREE_RICE_CATEGORIES = ['meat']

export function sideExtrasFor(category) {
  const ids = SIDE_EXTRAS_BY_CATEGORY[category]
  if (!ids || !ids.length) return []
  return SIDE_EXTRAS.filter((e) => ids.includes(e.id))
}

export function isSavoryExtra(opt) {
  const t = `${opt?.label || ''} ${opt?.id || ''}`
  return SAVORY_EXTRA_WORDS.some((w) => t.includes(w))
}

// الإضافات المحفوظة داخل الصنف بعد تطبيق قواعد القسم
export function visibleExtraOptions(category, options) {
  const list = options || []
  if (NO_ADDONS_CATEGORIES.includes(category)) return []
  if (NO_SAVORY_ADDONS_CATEGORIES.includes(category)) return list.filter((o) => !isSavoryExtra(o))
  if (category === 'idam') return list.filter((o) => !String(o.label || '').includes('إيدام'))
  return list
}

export const STATUSES = [
  { key: 'جديد', label: 'جديد', chip: 'bg-amber-400/15 text-amber-300 border-amber-400/40', dot: 'bg-amber-400' },
  { key: 'مقبول', label: 'مقبول', chip: 'bg-sky-400/15 text-sky-300 border-sky-400/40', dot: 'bg-sky-400' },
  { key: 'قيد التحضير', label: 'قيد التحضير', chip: 'bg-orange-400/15 text-orange-300 border-orange-400/40', dot: 'bg-orange-400' },
  { key: 'مع المندوب', label: 'مع المندوب', chip: 'bg-violet-400/15 text-violet-300 border-violet-400/40', dot: 'bg-violet-400' },
  { key: 'في الطريق إلى العميل', label: 'في الطريق إلى العميل', chip: 'bg-indigo-400/15 text-indigo-300 border-indigo-400/40', dot: 'bg-indigo-400' },
  { key: 'مكتمل', label: 'مكتمل', chip: 'bg-emerald-400/15 text-emerald-300 border-emerald-400/40', dot: 'bg-emerald-400' },
  { key: 'ملغي', label: 'ملغي', chip: 'bg-rose-400/15 text-rose-300 border-rose-400/40', dot: 'bg-rose-400' },
]

export const STATUS_STEPS = ['جديد', 'مقبول', 'قيد التحضير', 'مع المندوب', 'في الطريق إلى العميل', 'مكتمل']

export const ORDER_TYPE_LABEL = {
  delivery: 'توصيل للمنزل',
  pickup: 'استلام من المطعم',
}

export const PAYMENT_LABEL = {
  cash: 'الدفع عند الاستلام كاش',
  card: 'مدى / شبكة عند الاستلام',
}

export function statusMeta(key) {
  return STATUSES.find((s) => s.key === key) || STATUSES[0]
}

export function money(n) {
  const v = Number(n) || 0
  const txt = Number.isInteger(v) ? String(v) : v.toFixed(2)
  return `${txt} ر.س`
}

export function optionPrice(opt) {
  return Number(opt?.price) || 0
}

// اختصارات أسماء الأحجام الطويلة في بطاقة المنيو (الاسم الكامل يظهر داخل صفحة الصنف)
const SHORT_SIZE_LABEL = {
  'حبة دجاج سادة': 'حبة',
  'نصف دجاج سادة': 'نصف حبة',
}

export function itemPriceLabel(item) {
  if (item?.priceOnRequest) return 'السعر عند التأكيد'
  const all = item?.options || []
  const opts = all.filter((o) => (o.group || 'size') === 'size')
  if (!opts.length) return money(0)
  if (opts.length === 1) return money(opts[0].price)
  return opts.map((o) => `${SHORT_SIZE_LABEL[o.label] || o.label} ${money(o.price)}`).join(' • ')
}

export function formatDate(iso) {
  if (!iso) return ''
  try {
    return new Intl.DateTimeFormat('ar-SA-u-nu-latn', {
      day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit',
    }).format(new Date(iso))
  } catch {
    return ''
  }
}

// تطبيع صف الطلب: يقبل الشكل المتداخل (customer / address) والشكل المسطّح
// (customerName / customerPhone / district / street / paymentMethod / totalAmount)
// فيظهر الطلب في لوحة الإدارة أياً كان مصدره.
export function orderView(raw) {
  const o = raw || {}
  const customer = o.customer || {}
  const address = o.address || {}
  const items = Array.isArray(o.items) ? o.items : []
  const customerName = customer.name || o.customerName || ''
  const customerPhone = customer.phone || o.customerPhone || ''
  const district = address.district || o.district || o.neighborhood || ''
  const street = address.street || o.street || ''
  return {
    ...o,
    orderNo: o.orderNo || o.orderNumber || '',
    items,
    customerName,
    customerPhone,
    district,
    street,
    addressText: [district, street].filter(Boolean).join(' — '),
    paymentLabel: o.paymentLabel || PAYMENT_LABEL[o.payment] || o.paymentMethod || '',
    amount: Number(o.total ?? o.totalAmount ?? 0) || 0,
  }
}

export function orderItemsSummary(items) {
  return (items || [])
    .map((it) => `${it.name}${it.optionLabel ? ` (${it.optionLabel})` : ''} × ${it.qty}`)
    .join(' • ')
}

export function buildOrderMessage(order, settings) {
  const lines = []
  lines.push(`*طلب جديد من ${BRAND.name}*`)
  lines.push(`رقم الطلب: ${order.orderNo}`)
  lines.push(`نوع الطلب: ${ORDER_TYPE_LABEL[order.orderType] || order.orderType}`)
  lines.push('')
  lines.push('*الأصناف:*')
  ;(order.items || []).forEach((it) => {
    const lineTotal = (Number(it.price) || 0) * (Number(it.qty) || 0)
    const nameParts = [it.name]
    if (it.optionLabel) nameParts.push(`(${it.optionLabel})`)
    lines.push(`- ${nameParts.join(' ')} × ${it.qty} = ${money(lineTotal)}${it.price === 0 ? ' (السعر عند التأكيد)' : ''}`)
    if (it.notes) lines.push(`   ملاحظات: ${it.notes}`)
  })
  lines.push('')
  lines.push(`المجموع: ${money(order.subtotal)}`)
  if (order.discount) lines.push(`الخصم${order.couponCode ? ` (${order.couponCode})` : ''}: -${money(order.discount)}`)
  if (order.orderType === 'delivery') lines.push(`رسوم التوصيل: ${money(order.deliveryFee)}`)
  lines.push(`*الإجمالي: ${money(order.total)}*`)
  lines.push(`طريقة الدفع: ${PAYMENT_LABEL[order.payment] || order.payment}`)
  lines.push('')
  lines.push(`الاسم: ${order.customer?.name || ''}`)
  lines.push(`الجوال: ${order.customer?.phone || ''}`)
  if (order.orderType === 'delivery') {
    lines.push(`الحي: ${order.address?.district || ''}`)
    lines.push(`الشارع / المبنى: ${order.address?.street || ''}`)
  }
  if (order.location?.link) lines.push(`موقع العميل: ${order.location.link}`)
  if (order.notes) lines.push(`ملاحظات عامة: ${order.notes}`)
  return lines.join('\n')
}
