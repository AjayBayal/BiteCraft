import { useState, type FormEvent } from 'react'
import { ArrowLeft, ArrowRight, Check, CreditCard, LockKeyhole, Smartphone, Wallet } from 'lucide-react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { productPath } from '../data/catalogue'
import { money } from '../data/pricing'
import { useShop, type Order, type Payment } from '../store/shop'
import { useCatalogue } from '../store/catalogue'
import { useAccount } from '../store/account'
import { CartItems, CartSummary, SavedItems, SummaryLines } from '../components/cart'
import { Empty, PageHeading, usePageTitle } from '../components/common'
import { ProductGrid } from '../components/product'

export function CartPage() {
  usePageTitle('Shopping cart')
  const { lines } = useShop()
  return <div className="wrap page"><PageHeading title="Shopping cart" />
    {lines.length ? <div className="checkout-layout"><div className="cart-main"><CartItems /><Link className="text-link" to="/shop"><ArrowLeft size={18} /> Continue shopping</Link></div><CartSummary /></div>
      : <Empty title="Your bag is empty" message="Find a flavour you’d love to try." />}
    <SavedItems />
  </div>
}

export function WishlistPage() {
  usePageTitle('Your wishlist')
  const { byId } = useCatalogue()
  const { wishlist, add, toggleWish } = useShop()
  const items = wishlist.flatMap(id => byId[id] ? [byId[id]!] : [])
  return <div className="wrap page"><PageHeading title="Your wishlist" />
    {items.length ? <>
      <div className="section-heading wishlist-heading"><p>{items.length} saved {items.length === 1 ? 'flavour' : 'flavours'}</p><button className="button primary" type="button" onClick={() => add(wishlist, 1, true)}>Add all to cart</button></div>
      <ProductGrid products={items} />
      <section className="wishlist-moves" aria-label="Move wishlist items"><h2>Move to cart</h2>{items.map(item => <div key={item.id}><span>{item.name}</span><button className="link-button" onClick={() => { toggleWish(item.id); add(item.id) }}>Move to cart</button></div>)}</section>
    </> : <Empty title="Save something delicious" message="Tap the heart on a product to keep it here for later." />}
  </div>
}

const steps = ['Customer details', 'Delivery address', 'Order review', 'Simulated payment']
const regions = [
  'Andaman and Nicobar Islands', 'Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chandigarh', 'Chhattisgarh',
  'Dadra and Nagar Haveli and Daman and Diu', 'Delhi', 'Goa', 'Gujarat', 'Haryana', 'Himachal Pradesh', 'Jammu and Kashmir',
  'Jharkhand', 'Karnataka', 'Kerala', 'Ladakh', 'Lakshadweep', 'Madhya Pradesh', 'Maharashtra', 'Manipur', 'Meghalaya',
  'Mizoram', 'Nagaland', 'Odisha', 'Puducherry', 'Punjab', 'Rajasthan', 'Sikkim', 'Tamil Nadu', 'Telangana',
  'Tripura', 'Uttar Pradesh', 'Uttarakhand', 'West Bengal',
]

export function CheckoutPage() {
  usePageTitle('Checkout')
  const { lines, placeOrder } = useShop()
  const { user } = useAccount()
  const navigate = useNavigate()
  const [step, setStep] = useState(0)
  const [details, setDetails] = useState({ name: user?.name ?? '', mobile: '', email: user?.email ?? '', address: '', city: '', state: '', pin: '' })
  const [pay, setPay] = useState<Payment>('UPI')
  const [submitting, setSubmitting] = useState(false)
  function update(key: keyof typeof details, value: string) { setDetails(previous => ({ ...previous, [key]: value })) }
  function advance(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (step < steps.length - 1) {
      setStep(step + 1)
      return
    }
    if (submitting) return
    setSubmitting(true)
    const order = placeOrder(pay)
    if (order) navigate('/order-confirmation/' + order.id, { replace: true })
  }
  return <div className="wrap page"><PageHeading title="Checkout" trail={ [['Shopping cart', '/cart'], 'Checkout'] } />
    {!lines.length ? <Empty title="Your bag is empty" message="Add a product to begin checkout." /> : <>
      <ol className="checkout-steps" aria-label="Checkout progress">{steps.map((name, index) => <li key={name} aria-current={index === step ? 'step' : undefined}><span>{index < step ? <Check size={16} /> : index + 1}</span>{name}</li>)}</ol>
      <div className="checkout-layout">
        <form className="checkout-form surface" onSubmit={advance} key={step} autoComplete="off">
          <h2>{steps[step]}</h2>
          {step === 0 && <>
            <p>Use sample details for this academic demonstration.</p>
            <label className="field">Full name<input value={details.name} onChange={event => update('name', event.target.value)} required pattern=".*\S.*" maxLength={100} /></label>
            <label className="field">Mobile number<input type="tel" inputMode="numeric" title="Enter a 10-digit Indian mobile number" placeholder="10-digit Indian mobile number" value={details.mobile} onChange={event => update('mobile', event.target.value)} required pattern="[6-9][0-9]{9}" maxLength={10} /></label>
            <label className="field">Email<input type="email" value={details.email} onChange={event => update('email', event.target.value)} required /></label>
          </>}
          {step === 1 && <>
            <label className="field">Delivery address<textarea rows={3} value={details.address} onChange={event => update('address', event.target.value)} required minLength={5} maxLength={300} /></label>
            <div className="form-columns">
              <label className="field">City<input value={details.city} onChange={event => update('city', event.target.value)} required pattern=".*\S.*" maxLength={100} /></label>
              <label className="field">State or union territory<select value={details.state} onChange={event => update('state', event.target.value)} required><option value="">Select your state</option>{regions.map(region => <option key={region}>{region}</option>)}</select></label>
            </div>
            <label className="field">PIN code<input inputMode="numeric" title="Enter a six-digit Indian PIN code" placeholder="Six-digit Indian PIN" value={details.pin} onChange={event => update('pin', event.target.value)} required pattern="[1-9][0-9]{5}" maxLength={6} /></label>
          </>}
          {step === 2 && <>
            <div className="review-details"><h3>Customer</h3><p>{details.name} · {details.mobile}<br />{details.email}</p><h3>Delivery address</h3><p>{details.address}<br />{details.city}, {details.state} {details.pin}</p></div>
            <ul className="order-lines">{lines.map(({ product, quantity }) => <li key={product.id}><span>{product.name} × {quantity}</span><strong>{money(product.price * quantity)}</strong></li>)}</ul>
          </>}
          {step === 3 && <>
            <p className="simulation-note"><LockKeyhole size={18} /> Demo payment. No money is collected.</p>
            <fieldset className="payment-options"><legend>Choose a payment method</legend>
              {([{ name: 'UPI', Icon: Smartphone }, { name: 'Credit/Debit Card', Icon: CreditCard }, { name: 'Cash on Delivery', Icon: Wallet }] as const).map(({ name, Icon }) =>
                <label key={name}><input name="payment" type="radio" value={name} checked={pay === name} onChange={() => setPay(name)} /><Icon size={20} />{name}</label>
              )}
            </fieldset>
          </>}
          <div className="step-actions">{step > 0 && <button type="button" className="button secondary" onClick={() => setStep(step - 1)}><ArrowLeft size={17} /> Back</button>}
            <button className="button primary" type="submit" disabled={submitting}>{step === steps.length - 1 ? 'Place demo order' : 'Continue'} <ArrowRight size={17} /></button></div>
        </form>
        <CartSummary checkout />
      </div>
    </>}
  </div>
}

export function ConfirmationPage() {
  usePageTitle('Order confirmation')
  const { orderId } = useParams()
  const { orders } = useShop()
  const order = orders.find(item => item.id === orderId)
  return <div className="wrap page confirmation"><PageHeading title="Order confirmation" />
    {order ? <section className="surface confirmation-card">
      <div className="confirmation-check"><Check size={35} /></div><h2>Your demo order is confirmed.</h2><p>Order {order.id} · {order.payment}</p>
      <OrderItems order={order} /><SummaryLines summary={order.summary} /><Link className="button primary" to="/shop">Continue shopping <ArrowRight size={17} /></Link>
    </section> : <Empty title="Order unavailable" message="Your demo orders are available on the device where you placed them." action="View order history" to="/account/orders" />}
  </div>
}

function OrderItems({ order }: { order: Order }) {
  const { byId } = useCatalogue()
  return <ul className="order-lines">{order.lines.map(line => {
    const product = byId[line.id]
    if (!product) return null
    return <li key={line.id}><Link to={productPath(product)}>{product.name} × {line.quantity}</Link><strong>{money(line.price * line.quantity)}</strong></li>
  })}</ul>
}

export function OrderHistory() {
  usePageTitle('Order history')
  const { orders } = useShop()
  return <div className="wrap page"><PageHeading title="Order history" trail={ [['My account', '/account'], 'Order history'] } />
    {orders.length ? <div className="order-history">{orders.map(order => <article className="surface" key={order.id}>
      <div className="section-heading"><div><h2>{order.id}</h2><small>{new Date(order.date).toLocaleDateString('en-IN', { dateStyle: 'medium' })} · {order.payment}</small></div><strong>{money(order.summary.total)}</strong></div>
      <OrderItems order={order} /><Link className="text-link" to={'/order-confirmation/' + order.id}>View confirmation <ArrowRight size={17} /></Link>
    </article>)}</div> : <Empty title="No demo orders yet" message="Place a demo order to see it here." />}
  </div>
}

