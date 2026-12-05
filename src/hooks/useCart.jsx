import { createContext, useContext, useEffect, useMemo, useState, useCallback } from 'react'

const CART_KEY = 'fakhama_cart_v1'
const COUPON_KEY = 'fakhama_coupon_v1'

const CartContext = createContext(null)

function readJSON(key, fallback) {
  try {
    const raw = localStorage.getItem(key)
    if (!raw) return fallback
    const parsed = JSON.parse(raw)
    return parsed ?? fallback
  } catch {
    return fallback
  }
}

export function CartProvider({ children }) {
  const [items, setItems] = useState(() => {
    const v = readJSON(CART_KEY, [])
    return Array.isArray(v) ? v : []
  })
  const [coupon, setCoupon] = useState(() => readJSON(COUPON_KEY, null))

  useEffect(() => {
    try {
      localStorage.setItem(CART_KEY, JSON.stringify(items))
    } catch {
      /* ignore */
    }
  }, [items])

  useEffect(() => {
    try {
      if (coupon) localStorage.setItem(COUPON_KEY, JSON.stringify(coupon))
      else localStorage.removeItem(COUPON_KEY)
    } catch {
      /* ignore */
    }
  }, [coupon])

  const add = useCallback((entry) => {
    if (!entry) return
    const itemId = entry.id || entry.itemId || ''
    const notes = String(entry.notes || '').trim()

    const parts = []
    if (entry.optionLabel) parts.push(String(entry.optionLabel).trim())
    if (entry.size) parts.push(String(entry.size).trim())
    if (entry.rice) parts.push(String(entry.rice).trim())
    if (Array.isArray(entry.extras) && entry.extras.length) {
      const exTxt = entry.extras
        .map((ex) => (ex.qty > 1 ? `${ex.label} ×${ex.qty}` : ex.label))
        .filter(Boolean)
        .join(' + ')
      if (exTxt) parts.push(exTxt)
    }

    const optionLabel = parts.filter(Boolean).join(' | ')
    const optionId = entry.optionId || optionLabel || 'std'
    const key = `${itemId}:${optionId}:${notes}`
    const addQty = Math.max(1, Number(entry.qty) || 1)
    const unitPrice = Math.max(0, Number(entry.price ?? entry.unitPrice) || 0)

    setItems((prev) => {
      const found = prev.find((p) => p.key === key)
      if (found) {
        return prev.map((p) => (p.key === key ? { ...p, qty: p.qty + addQty } : p))
      }
      return [
        ...prev,
        {
          key,
          id: itemId,
          name: entry.name || '',
          optionId,
          optionLabel,
          price: unitPrice,
          priceOnRequest: !!entry.priceOnRequest,
          qty: addQty,
          notes,
          image: entry.image || '',
          size: entry.size || '',
          sizes: entry.sizes || [],
          rice: entry.rice || '',
          riceOptions: entry.riceOptions || [],
          extras: entry.extras || [],
        },
      ]
    })
  }, [])

  const setQty = useCallback((key, qty) => {
    const nextQty = Math.max(0, Number(qty) || 0)
    setItems((prev) =>
      prev
        .map((p) => (p.key === key ? { ...p, qty: nextQty } : p))
        .filter((p) => p.qty > 0)
    )
  }, [])

  const remove = useCallback((key) => {
    setItems((prev) => prev.filter((p) => p.key !== key))
  }, [])

  const clear = useCallback(() => {
    setItems([])
    setCoupon(null)
  }, [])

  const value = useMemo(() => {
    const count = items.reduce((s, i) => s + (Number(i.qty) || 0), 0)
    const subtotal = items.reduce((s, i) => s + (Number(i.price) || 0) * (Number(i.qty) || 0), 0)

    let discount = 0
    if (coupon && subtotal > 0) {
      const val = Number(coupon.value) || 0
      discount =
        coupon.type === 'percent'
          ? Math.round((subtotal * val) / 100)
          : val
      discount = Math.max(0, Math.min(discount, subtotal))
    }

    return {
      items,
      count,
      subtotal,
      coupon,
      discount,
      total: Math.max(0, subtotal - discount),
      add,
      addToCart: add,
      setQty,
      remove,
      clear,
      setCoupon,
    }
  }, [items, coupon, add, setQty, remove, clear])

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>
}

export function useCart() {
  const ctx = useContext(CartContext)
  if (!ctx) throw new Error('useCart must be used inside CartProvider')
  return ctx
}
