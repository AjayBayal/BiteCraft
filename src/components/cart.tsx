import { useId, useState } from 'react'
import { ArrowRight, Trash2, Truck } from 'lucide-react'
import { Link } from 'react-router-dom'
import { productPath } from '../data/catalogue'
import { money, promotion, totals } from '../data/pricing'
import { useShop } from '../store/shop'
import { useCatalogue } from '../store/catalogue'
import { Empty, QuantitySelector } from './common'

export function CartItems() {
  const shop = useShop()
  return <ul className="cart-lines">{shop.lines.map(({ product, quantity }) => <li key={product.id}>
    <Link to={productPath(product)} className="line-image"><img src={product.front} alt={product.name} /></Link>
    <div className="line-info">
      <Link className="line-name" to={productPath(product)}>{product.name}</Link>
      <small>{product.flavour} · {product.weight} g</small>
      <small>{money(product.price)} each</small>
      <QuantitySelector value={quantity} label={'Quantity for ' + product.name} onChange={value => shop.setQuantity(product.id, value)} />
      <div className="line-tools"><button className="link-button" onClick={() => shop.saveForLater(product.id)}>Save for later</button><button className="link-button" onClick={() => shop.moveToWishlist(product.id)}>Move to wishlist</button></div>
    </div>
    <div className="line-price"><strong>{money(product.price * quantity)}</strong><button type="button" className="icon-button" aria-label={'Remove ' + product.name} onClick={() => shop.setQuantity(product.id, 0)}><Trash2 size={17} /></button></div>
  </li>)}</ul>
}

export function CartSummary({ checkout = false }: { checkout?: boolean }) {
  const { subtotal, coupon, setCoupon } = useShop()
  const summary = totals(subtotal, coupon)
  const [draft, setDraft] = useState(coupon)
  const [error, setError] = useState('')
  const couponId = useId()
  const remaining = Math.max(0, promotion.freeShipping - subtotal)
  return <div className="cart-summary">
    <h2>Order summary</h2>
    {!checkout && <>
      <div className="shipping-progress"><p><Truck size={18} />{remaining ? money(remaining) + ' away from free shipping' : 'Your order qualifies for free shipping'}</p>
        <progress aria-label="Free shipping progress" value={Math.min(subtotal, promotion.freeShipping)} max={promotion.freeShipping} />
      </div>
      <form className="coupon" onSubmit={event => {
        event.preventDefault()
        if (draft.trim().toUpperCase() !== promotion.code) { setError('Enter a valid demo coupon code.'); return }
        if (subtotal < promotion.minimum) { setError('Add ' + money(promotion.minimum - subtotal) + ' to use ' + promotion.code + '.'); return }
        setCoupon(promotion.code)
        setError('')
      }}>
        <label htmlFor={couponId}>Coupon code</label>
        <div><input id={couponId} value={draft} placeholder={promotion.code} onChange={event => { setDraft(event.target.value); setError('') }} /><button className="button secondary" type="submit">Apply</button></div>
        <small>{promotion.code} gives {promotion.discount * 100}% off orders from {money(promotion.minimum)}.</small>
        {error && <p className="form-error" role="alert">{error}</p>}
        {coupon && <p className="coupon-state" role="status">{summary.discount ? coupon + ' applied' : coupon + ' requires ' + money(promotion.minimum)} <button type="button" className="link-button" onClick={() => { setCoupon(''); setDraft(''); setError('') }}>Remove</button></p>}
      </form>
    </>}
    <SummaryLines summary={summary} />
    {!checkout && <Link className="button primary checkout-link" to="/checkout">Proceed to checkout <ArrowRight size={18} /></Link>}
  </div>
}
export function SummaryLines({ summary }: { summary: ReturnType<typeof totals> }) {
  return <dl className="summary-lines">
    <div><dt>Subtotal</dt><dd>{money(summary.subtotal)}</dd></div>
    <div><dt>Discount</dt><dd>{summary.discount ? '−' : ''}{money(summary.discount)}</dd></div>
    <div><dt>Shipping</dt><dd>{summary.shipping ? money(summary.shipping) : 'Free'}</dd></div>
    <div className="summary-total"><dt>Total payable</dt><dd>{money(summary.total)}</dd></div>
  </dl>
}

export function SavedItems() {
  const { saved, restore, removeSaved } = useShop()
  const { byId } = useCatalogue()
  const items = saved.flatMap(id => byId[id] ? [byId[id]!] : [])
  if (!items.length) return null
  return <section className="saved-items"><h2>Saved for later</h2><ul className="cart-lines">{items.map(product => <li key={product.id}>
    <Link className="line-image" to={productPath(product)}><img src={product.front} alt="" /></Link>
    <div className="line-info"><Link className="line-name" to={productPath(product)}>{product.name}</Link><small>{money(product.price)}</small>
      <div className="line-tools"><button className="link-button" onClick={() => restore(product.id)}>Move to cart</button><button className="link-button" onClick={() => removeSaved(product.id)}>Remove</button></div></div>
  </li>)}</ul></section>
}

export function CartDrawer() {
  const { lines, setOverlay } = useShop()
  return <div className="cart-drawer">
    {lines.length ? <><CartItems /><CartSummary /><Link className="text-link" to="/cart">View full cart <ArrowRight size={17} /></Link>
      <button type="button" className="link-button" onClick={() => setOverlay(null)}>Continue shopping</button></> : <Empty title="Your bag is empty" message="Make room for something delicious." />}
    <SavedItems />
  </div>
}

