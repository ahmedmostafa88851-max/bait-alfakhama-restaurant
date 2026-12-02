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
    try { localStorage.setItem(CART_KEY, JSON.stringify(items)) } catch { /* ignore */ }
  }, [items])

  useEffect(() => {
    try {
      if (coupon) localStorage.setItem(COUPON_KEY, JSON.stringify(coupon))
      else localStorage.removeItem(COUPON_KEY)
    } catch { /* ignore */ }
  }, [coupon])

  const add = useCallback((entry) => {
    const notes = (entry.notes || '').trim()
    const key = `${entry.id}:${entry.optionId || 'std'}:${notes}`
    setItems((prev) => {
      const found = prev.find((p) => p.key === key)
      if (found) {
        return prev.map((p) => (p.key === key ? { ...p, qty: p.qty + (entry.qty || 1) } : p))
      }
      return [...prev, {
        key,
        id: entry.id,
        name: entry.name,
        optionId: entry.optionId,
        optionLabel: entry.optionLabel,
        price: Number(entry.price) || 0,
        priceOnRequest: !!entry.priceOnRequest,
        qty: entry.qty || 1,
        notes,
        image: entry.image || '',
      }]
    })
  }, [])

  const setQty = useCallback((key, qty) => {
    setItems((prev) => prev
      .map((p) => (p.key === key ? { ...p, qty: Math.max(0, qty) } : p))
      .filter((p) => p.qty > 0))
  }, [])

  const remove = useCallback((key) => {
    setItems((prev) => prev.filter((p) => p.key !== key))
  }, [])

  const clear = useCallback(() => {
    setItems([])
    setCoupon(null)
  }, [])

  const value = useMemo(() => {
    const count = items.reduce((s, i) => s + i.qty, 0)
    const subtotal = items.reduce((s, i) => s + i.price * i.qty, 0)
    let discount = 0
    if (coupon) {
      discount = coupon.type === 'percent'
        ? Math.round(subtotal * (Number(coupon.value) || 0)) / 100
        : Number(coupon.value) || 0
      discount = Math.min(discount, subtotal)
    }
    return {
      items, count, subtotal, coupon, discount, total: subtotal - discount,
      add, setQty, remove, clear, setCoupon,
    }
  }, [items, coupon, add, setQty, remove, clear])

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>
}

export function useCart() {
  const ctx = useContext(CartContext)
  if (!ctx) throw new Error('useCart must be used inside CartProvider')
  return ctx
}
