import { useEffect, useState } from 'react'
import { ArrowRight, Leaf, MapPin } from 'lucide-react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { categories, collections, productPath, proteinLabel, type Product } from '../data/catalogue'
import { money } from '../data/pricing'
import { useShop } from '../store/shop'
import { useCatalogue } from '../store/catalogue'
import { FAQAccordion, Breadcrumb, QuantitySelector, usePageTitle } from '../components/common'
import { AddButton, NutritionTable, ProductGallery, ProductGrid, WishlistButton } from '../components/product'
import { NotFound } from './InfoPages'

export function ProductPage() {
  const { slug = '' } = useParams()
  const { byId } = useCatalogue()
  const product = byId[slug]
  return product ? <ProductDetail key={slug} product={product} /> : <NotFound />
}

function ProductDetail({ product }: { product: Product }) {
  usePageTitle(product.name)
  const { products, byId } = useCatalogue()
  const { id, kind } = product
  const { view, recent, add } = useShop()
  const navigate = useNavigate()
  const [quantity, setQuantity] = useState(1)
  const [pin, setPin] = useState('')
  const [pinMessage, setPinMessage] = useState('')
  const collection = collections.find(item => item.id === product.collection)!
  const variants = products.filter(item => item.collection === product.collection && item.kind === kind)
  const related = product.related.flatMap(item => byId[item] ? [byId[item]!] : [])
  const viewed = recent.filter(item => item !== id).slice(0, 4).flatMap(item => byId[item] ? [byId[item]!] : [])
  useEffect(() => { view(id) }, [id])

  return <div className="wrap page product-page">
    <Breadcrumb trail={[[kind === 'packs' ? 'BiteCraft Bini' : categories[kind].name, kind === 'packs' ? '/bini' : categories[kind].path], product.name]} />
    <div className="product-detail">
      <ProductGallery product={product} />
      <div className="product-info">
        <Link className="eyebrow" to={'/collections/' + collection.id}>{collection.name}</Link>
        <h1>{product.name}</h1><p className="product-label">{product.type} {product.flavour !== product.name && ' · ' + product.flavour}</p>
        <div className="price-row"><strong className="price">{money(product.price)}</strong><small>Inclusive of taxes</small></div>
        <div className="spec-pills"><span>{proteinLabel(product)}</span><span>{product.weight} g</span>{product.vegetarian && <span><Leaf size={15} /> Vegetarian concept</span>}<span>{product.sugar} concept</span></div>
        <p>{product.description}</p>
        {variants.length > 1 && <div className="field"><label htmlFor="product-flavour">Flavour</label><select id="product-flavour" value={id} onChange={event => navigate(productPath(byId[event.target.value]!))}>{variants.map(variant => <option key={variant.id} value={variant.id}>{variant.flavour}</option>)}</select></div>}
        <div className="purchase-row"><QuantitySelector value={quantity} onChange={setQuantity} /><AddButton product={product} quantity={quantity} open /><WishlistButton product={product} /></div>
        <button type="button" className="button primary buy-now" onClick={() => { add(id, quantity); navigate('/checkout') }}>Buy now <ArrowRight size={18} /></button>
        <form className="pin-form" onSubmit={event => { event.preventDefault(); setPinMessage(/^[1-9]\d{5}$/.test(pin.trim()) ? 'Demo delivery available for PIN ' + pin.trim() + '.' : 'Enter a valid six-digit Indian PIN code.') }}>
          <label htmlFor="delivery-pin"><MapPin size={18} /> Check demo delivery</label>
          <div><input id="delivery-pin" inputMode="numeric" autoComplete="postal-code" maxLength={6} placeholder="Enter PIN code" value={pin} onChange={event => { setPin(event.target.value); setPinMessage('') }} /><button type="submit" className="button secondary">Check</button></div>
          {pinMessage && <p role="status">{pinMessage}</p>}
        </form>
      </div>
    </div>
    <section className="detail-accordions">
      <h2>Inside the pack</h2>
      <FAQAccordion items={[
        ['Description', <><p>{product.description}</p><ul>{product.features.map(feature => <li key={feature}>{feature}</li>)}</ul></>],
        ['Ingredients', <p>{product.ingredients ?? 'The full ingredient list for this flavour is pending final formulation.'}</p>],
        ['Nutritional information', <NutritionTable product={product} />],
        ['Allergen information', <p>{product.allergens ?? 'A final allergen declaration is pending for this flavour.'}</p>],
        ['Storage instructions', <p>{product.storage}</p>],
        ['Product specifications', <dl className="spec-list"><div><dt>Brand</dt><dd>{product.brand}</dd></div><div><dt>Net weight</dt><dd>{product.weight} g</dd></div><div><dt>Serving size</dt><dd>{product.serving} g</dd></div><div><dt>Texture</dt><dd>{product.texture}</dd></div><div><dt>MRP</dt><dd>{money(product.mrp)}</dd></div></dl>],
        ['Product FAQ', <p>Explore <Link className="underlined" to={categories[kind].path}>more in {categories[kind].name}</Link> or visit <Link className="underlined" to="/faq">our full FAQs</Link>. This item is part of the BiteCraft academic product concept.</p>],
      ]} />
    </section>
    <section className="section"><h2>You may also like</h2><ProductGrid products={related} /></section>
    {!!viewed.length && <section className="section"><h2>Recently viewed</h2><ProductGrid products={viewed} /></section>}
  </div>
}

