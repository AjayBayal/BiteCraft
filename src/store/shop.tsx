import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import type { Product } from '../data/catalogue'
import { totals } from '../data/pricing'
import { useAccount } from './account'
import { useCatalogue } from './catalogue'

export type Cart = Record<string, number>
export type Payment = 'UPI' | 'Credit/Debit Card' | 'Cash on Delivery'
export interface Order {
  id: string
  date: string
  lines: { id: string; quantity: number; price: number }[]
  summary: ReturnType<typeof totals>
  payment: Payment
  owner?: number
}
type Overlay = { type: 'cart' | 'search' | 'menu' | 'compare' } | { type: 'quick'; id: string } | null

function useStored<T,>(key: string, initial: T) {
  const [value, setValue] = useState<T>(() => {
    try {
      const stored = localStorage.getItem('bitecraft:' + key)
      return stored === null ? initial : JSON.parse(stored) as T
    } catch {
      return initial
    }
  })
  useEffect(() => {
    try { localStorage.setItem('bitecraft:' + key, JSON.stringify(value)) } catch { /* Shopping remains available in memory. */ }
  }, [key, value])
  return [value, setValue] as const
}
function cartLines(cart: Cart, byId: Record<string, Product | undefined>) {
  return Object.entries(cart).flatMap(([id, quantity]) => {
    const product = byId[id]
    return product && Number.isInteger(quantity) && quantity > 0 ? [{ product, quantity }] : []
  })
}
function useShopState() {
  const { byId } = useCatalogue()
  const { user, status } = useAccount()
  const [cart, setCart] = useStored<Cart>('cart', {})
  const [saved, setSaved] = useStored<string[]>('saved', [])
  const [wishlist, setWishlist] = useStored<string[]>('wishlist', [])
  const [recent, setRecent] = useStored<string[]>('recent', [])
  const [orders, setOrders] = useStored<Order[]>('orders', [])
  const [coupon, setCoupon] = useStored('coupon', '')
  const [compare, setCompare] = useState<string[]>([])
  const [overlay, setOverlay] = useState<Overlay>(null)
  const [toast, setToast] = useState('')
  const lines = cartLines(cart, byId)
  const subtotal = lines.reduce((sum, line) => sum + line.quantity * line.product.price, 0)
  const visibleOrders = status === 'loading' ? [] : orders.filter(order => order.owner === user?.id)
  const toastTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)

  useEffect(() => () => clearTimeout(toastTimer.current), [])
  function notify(message: string) {
    setToast(message)
    clearTimeout(toastTimer.current)
    toastTimer.current = setTimeout(() => setToast(''), 3200)
  }
  function add(items: string | string[], quantity = 1, showCart = false) {
    const ids = (typeof items === 'string' ? [items] : items).filter(id => byId[id])
    if (!ids.length) return
    setCart(previous => {
      const next = { ...previous }
      for (const id of ids) next[id] = (next[id] ?? 0) + quantity
      return next
    })
    notify(ids.length === 1 ? byId[ids[0]]!.name + ' added to your bag.' : 'Items added to your bag.')
    if (showCart) setOverlay({ type: 'cart' })
  }
  function setQuantity(id: string, quantity: number) {
    setCart(previous => {
      const next = { ...previous }
      if (quantity > 0) next[id] = quantity
      else delete next[id]
      return next
    })
  }
  function toggleWish(id: string) {
    const exists = wishlist.includes(id)
    setWishlist(previous => exists ? previous.filter(item => item !== id) : [...previous, id])
    notify(exists ? 'Removed from your wishlist.' : 'Saved to your wishlist.')
  }
  function moveToWishlist(id: string) {
    setWishlist(previous => previous.includes(id) ? previous : [...previous, id])
    setQuantity(id, 0)
    notify('Moved to your wishlist.')
  }
  function saveForLater(id: string) {
    setSaved(previous => previous.includes(id) ? previous : [...previous, id])
    setQuantity(id, 0)
    notify('Saved for later.')
  }
  function restore(id: string) {
    add(id)
    removeSaved(id)
  }
  function removeSaved(id: string) { setSaved(previous => previous.filter(item => item !== id)) }
  function view(id: string) { setRecent(previous => [id, ...previous.filter(item => item !== id)].slice(0, 8)) }
  function toggleCompare(id: string) {
    if (compare.includes(id)) setCompare(previous => previous.filter(item => item !== id))
    else if (compare.length < 3) {
      setCompare(previous => [...previous, id])
      setOverlay({ type: 'compare' })
    } else notify('You can compare up to three products.')
  }
  function placeOrder(payment: Payment) {
    if (!lines.length) return null
    const order = {
      id: 'BC-' + crypto.randomUUID().slice(0, 8).toUpperCase(),
      date: new Date().toISOString(),
      lines: lines.map(({ product, quantity }) => ({ id: product.id, quantity, price: product.price })),
      payment,
      summary: totals(subtotal, coupon),
      owner: user?.id,
    }
    setOrders(previous => [order, ...previous])
    setCart({})
    setCoupon('')
    return order
  }
  return { cart, lines, subtotal, saved, wishlist, recent, orders: visibleOrders, coupon, setCoupon, compare, overlay, setOverlay, toast,
    notify, add, setQuantity, toggleWish, moveToWishlist, saveForLater, restore, removeSaved, view, toggleCompare, placeOrder }
}

const ShopContext = createContext<ReturnType<typeof useShopState> | null>(null)
export function ShopProvider({ children }: { children: ReactNode }) {
  const shop = useShopState()
  return <ShopContext.Provider value={shop}>{children}</ShopContext.Provider>
}
export function useShop() {
  const shop = useContext(ShopContext)
  if (!shop) throw new Error('ShopProvider is required')
  return shop
}

