import { useEffect, useRef, useState } from 'react'
import { ArrowDown, ArrowRight, ArrowUp, ChevronDown, Heart, Menu, Search, ShoppingBag, UserRound } from 'lucide-react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { collections, matchesSearch, productPath, profiles } from '../data/catalogue'
import { money } from '../data/pricing'
import { useShop } from '../store/shop'
import { useCatalogue } from '../store/catalogue'
import { Dialog, SearchField, ToastNotification } from './common'
import { CartDrawer } from './cart'
import { ProductComparison, ProductQuickView } from './product'
import { WhatsAppChat } from './WhatsAppChat'

const navigation = [
  ['Home', '/'], ['Shop All', '/shop'], ['BiteCraft Bini', '/bini'], ['Our Story', '/about'], ['Contact Us', '/contact'],
]
const shopLinks = [
  ['Shop All', '/shop'], ['Protein Bars', '/protein-bars'], ['Protein Wafers', '/protein-wafers'], ['BiteCraft Bini', '/bini'],
  ['Bini Value Pack', '/bini?type=packs'], ['Find your flavour', '/flavour-quiz'],
]
const supportLinks = [
  ['FAQs', '/faq'], ['Contact', '/contact'], ['Shipping policy', '/shipping-policy'],
  ['Return and refund policy', '/return-policy'], ['Privacy policy', '/privacy-policy'], ['Terms and conditions', '/terms'],
]
const logo = '/assets/logos/bitecraft.webp'

export function AnnouncementBar() {
  return <div className="announcement">Discover 17 delicious flavours across BiteCraft and Bini.</div>
}
function MegaMenu({ close }: { close: () => void }) {
  return <div className="mega-menu wrap" id="shop-menu">
    <div><h3>Shop by Collection</h3>{collections.map(item => <Link key={item.id} to={'/collections/' + item.id} onClick={close}>{item.name}</Link>)}</div>
    <div><h3>Shop by Flavour</h3>{profiles.map(item => <Link key={item} to={'/shop?profile=' + encodeURIComponent(item)} onClick={close}>{item}</Link>)}</div>
    <div><h3>Shop by Protein Content</h3>{[5, 12, 18].map(item => <Link key={item} to={'/shop?protein=' + item} onClick={close}>{item} g per serving</Link>)}
      <Link className="text-link" to="/flavour-quiz" onClick={close}>Find your flavour <ArrowRight size={16} /></Link>
    </div>
    <div className="mega-feature"><h3>BiteCraft Bini</h3><Link to="/bini" onClick={close}>Explore BiteCraft Bini</Link><Link to="/bini?type=packs" onClick={close}>Shop the Bini box <ArrowRight size={15} /></Link></div>
  </div>
}
export function Navbar() {
  const [mega, setMega] = useState(false)
  const navRef = useRef<HTMLElement>(null)
  const location = useLocation()
  const { setOverlay, lines, wishlist } = useShop()
  const count = lines.reduce((sum, item) => sum + item.quantity, 0)
  useEffect(() => { setMega(false) }, [location.key])
  useEffect(() => {
    if (!mega) return
    function outside(event: PointerEvent) { if (!navRef.current?.contains(event.target as Node)) setMega(false) }
    function escape(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setMega(false)
        document.getElementById('shop-menu-toggle')?.focus()
      }
    }
    document.addEventListener('pointerdown', outside)
    document.addEventListener('keydown', escape)
    return () => { document.removeEventListener('pointerdown', outside); document.removeEventListener('keydown', escape) }
  }, [mega])
  return <header className="site-header" ref={navRef}>
    <AnnouncementBar />
    <div className="nav-row wrap">
      <button className="icon-button mobile-menu-button" type="button" aria-label="Open menu" onClick={() => setOverlay({ type: 'menu' })}><Menu size={23} /></button>
      <Link to="/" className="logo" aria-label="BiteCraft home"><img src={logo} alt="BiteCraft" width="170" height="57" /></Link>
      <nav className="desktop-nav" aria-label="Main navigation">
        {navigation.map(([label, path]) => <div className="nav-item" key={path}><NavLink to={path} end>{label}</NavLink>
          {path === '/shop' && <button id="shop-menu-toggle" type="button" className="nav-toggle" aria-label="Shop All menu" aria-expanded={mega} aria-controls="shop-menu" onClick={() => setMega(!mega)}><ChevronDown size={14} /></button>}
        </div>)}
      </nav>
      <div className="nav-icons">
        <button className="icon-button" aria-label="Search" onClick={() => setOverlay({ type: 'search' })}><Search size={21} /></button>
        <Link to="/wishlist" className="icon-button nav-wish" aria-label={'Wishlist, ' + wishlist.length + ' saved'}><Heart size={21} />{!!wishlist.length && <span className="count">{wishlist.length}</span>}</Link>
        <button className="icon-button" aria-label={'Shopping bag, ' + count + ' items'} onClick={() => setOverlay({ type: 'cart' })}><ShoppingBag size={21} />{!!count && <span className="count">{count}</span>}</button>
        <Link to="/account" className="icon-button nav-account" aria-label="My account"><UserRound size={21} /></Link>
      </div>
    </div>
    {mega && <div className="mega-wrap"><MegaMenu close={() => setMega(false)} /></div>}
  </header>
}

function MobileMenu() {
  return <nav className="mobile-nav" aria-label="Mobile navigation">{navigation.map(([label, path]) => <NavLink to={path} key={path} end>{label}<ArrowRight size={16} /></NavLink>)}
    <details><summary>Shop by collection <ArrowDown size={15} /></summary>{collections.map(item => <Link key={item.id} to={'/collections/' + item.id}>{item.name}</Link>)}</details>
    <Link to="/flavour-quiz">Find your flavour <ArrowRight size={16} /></Link>
    <Link to="/account">My account <ArrowRight size={16} /></Link>
  </nav>
}
function SearchModal() {
  const { products } = useCatalogue()
  const [query, setQuery] = useState('')
  const navigate = useNavigate()
  const needle = query.trim()
  const suggestions = needle ? products.filter(product => matchesSearch(product, needle)).slice(0, 5) : []
  return <div className="site-search">
    <form onSubmit={event => { event.preventDefault(); navigate('/search?q=' + encodeURIComponent(needle)) }}>
      <SearchField autoFocus aria-label="Search products" placeholder="Try mango, chocolate or Bini" value={query} onChange={event => setQuery(event.target.value)} />
      <button className="button primary" type="submit">Search</button>
    </form>
    {!needle && <div className="suggestions"><h3>Popular searches</h3><div>{['Chocolate', 'Mango', '18 g', 'Bini'].map(value => <button className="chip" type="button" key={value} onClick={() => setQuery(value)}>{value}</button>)}</div></div>}
    {!!needle && <div className="suggestions" aria-live="polite">{suggestions.length ? <>
      <h3>Matching products</h3>{suggestions.map(item => <Link className="suggested-product" key={item.id} to={productPath(item)}><img src={item.front} alt="" /><span>{item.name}<small>{item.type}</small></span><strong>{money(item.price)}</strong></Link>)}
      <Link className="text-link" to={'/search?q=' + encodeURIComponent(needle)}>See all results <ArrowRight size={17} /></Link>
    </> : <p>No matching products. Try a flavour or a collection name.</p>}</div>}
  </div>
}

function OverlayHost() {
  const { overlay, setOverlay, compare } = useShop()
  const { byId } = useCatalogue()
  const close = () => setOverlay(null)
  if (!overlay) return compare.length ? <button className="button secondary compare-float" onClick={() => setOverlay({ type: 'compare' })}>Compare ({compare.length})</button> : null
  switch (overlay.type) {
    case 'cart': return <Dialog key="cart" title="Your shopping bag" variant="drawer" close={close}><CartDrawer /></Dialog>
    case 'menu': return <Dialog key="menu" title="Menu" variant="drawer drawer-left" close={close}><MobileMenu /></Dialog>
    case 'search': return <Dialog key="search" title="Find your snack" close={close}><SearchModal /></Dialog>
    case 'compare': return <Dialog key="compare" title="Compare products" variant="wide-dialog" close={close}><ProductComparison /></Dialog>
    case 'quick': {
      const product = byId[overlay.id]
      return product ? <Dialog key={product.id} title="Quick view" variant="wide-dialog" close={close}><ProductQuickView product={product} /></Dialog> : null
    }
  }
}

export function Footer() {
  const [subscribed, setSubscribed] = useState(false)
  return <>
    <section className="newsletter"><div className="wrap newsletter-inner">
      <div><p className="eyebrow">The BiteCraft newsletter</p><h2>A little goodness in your inbox.</h2><p>Sign up for flavour launches and news from BiteCraft.</p></div>
      <form onSubmit={event => { event.preventDefault(); event.currentTarget.reset(); setSubscribed(true) }}>
        <label htmlFor="newsletter-email" className="sr-only">Newsletter email</label>
        <div><input id="newsletter-email" type="email" placeholder="Your email address" required onChange={() => setSubscribed(false)} /><button className="button brown" type="submit">Subscribe <ArrowRight size={17} /></button></div>
        {subscribed && <small role="status">You’re on the demo list.</small>}
      </form>
    </div></section>
    <footer className="site-footer"><div className="wrap">
      <div className="footer-grid">
        <Link to="/" className="footer-logo"><img src="/assets/logos/bitecraft-dark.webp" width="250" height="83" alt="BiteCraft. Crafted for Taste. Made for Goodness." /></Link>
        <div><h3>Shop</h3>{shopLinks.map(([label, path]) => <Link key={path} to={path}>{label}</Link>)}</div>
        <div><h3>Collections</h3>{collections.map(item => <Link key={item.id} to={'/collections/' + item.id}>{item.name}</Link>)}</div>
        <div><h3>Customer support</h3>{supportLinks.map(([label, path]) => <Link key={path} to={path}>{label}</Link>)}</div>
      </div>
      <div className="footer-bottom"><small>© BiteCraft. All rights reserved.</small><small>Crafted for Taste. Made for Goodness.</small></div>
    </div></footer>
  </>
}
function ScrollTop() {
  const [visible, setVisible] = useState(false)
  useEffect(() => {
    const update = () => setVisible(window.scrollY > 650)
    window.addEventListener('scroll', update, { passive: true })
    update()
    return () => window.removeEventListener('scroll', update)
  }, [])
  return visible && <button type="button" className="icon-button scroll-top" aria-label="Back to top" onClick={() => window.scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' })}><ArrowUp size={22} /></button>
}

export function Layout() {
  const { pathname, key } = useLocation()
  const { setOverlay } = useShop()
  const main = useRef<HTMLElement>(null)
  useEffect(() => { setOverlay(null) }, [key])
  useEffect(() => { window.scrollTo(0, 0) }, [pathname])
  return <><a className="skip-link" href="#main">Skip to content</a><Navbar /><main id="main" key={pathname} ref={main} tabIndex={-1}><Outlet /></main><Footer /><OverlayHost /><ToastNotification /><ScrollTop />{pathname !== '/admin' && <WhatsAppChat />}</>
}

