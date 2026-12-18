import { useEffect, useRef, useState } from 'react'
import { ArrowRight, Check, Eye, Heart, Scale, ShoppingBag, ZoomIn } from 'lucide-react'
import { Link } from 'react-router-dom'
import { type Product, productPath, proteinLabel } from '../data/catalogue'
import { money } from '../data/pricing'
import { useShop } from '../store/shop'
import { useCatalogue } from '../store/catalogue'
import { Dialog, QuantitySelector } from './common'

export function WishlistButton({ product }: { product: Product }) {
  const { wishlist, toggleWish } = useShop()
  const selected = wishlist.includes(product.id)
  return <button className="icon-button wish" type="button" aria-label={(selected ? 'Remove from wishlist: ' : 'Save to wishlist: ') + product.name} aria-pressed={selected} onClick={() => toggleWish(product.id)}>
    <Heart size={19} fill={selected ? 'currentColor' : 'none'} />
  </button>
}

export function AddButton({ product, quantity = 1, open = false }: { product: Product; quantity?: number; open?: boolean }) {
  const { add } = useShop()
  const [added, setAdded] = useState(false)
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  useEffect(() => () => clearTimeout(timer.current), [])
  return <button type="button" className={'button add-button ' + (added ? 'is-added' : '')} onClick={() => {
    add(product.id, quantity, open)
    setAdded(true)
    clearTimeout(timer.current)
    timer.current = setTimeout(() => setAdded(false), 1400)
  }}>{added ? <Check size={17} /> : <ShoppingBag size={17} />}{added ? 'Added to bag' : 'Add to cart'}</button>
}

export function ProductCard({ product }: { product: Product }) {
  const { setOverlay, toggleCompare, compare } = useShop()
  return <article className="product-card">
    <div className="card-media">
      <Link to={productPath(product)} className="card-picture" aria-label={'View ' + product.name}>
        <img className="front-image" src={product.front} alt={product.name + ' front packaging'} loading="lazy" width="800" height="800" />
        <img className="styled-image" src={product.styled} alt="" loading="lazy" width="800" height="800" />
      </Link>
      <span className="protein-badge">{proteinLabel(product)}</span>
      <WishlistButton product={product} />
    </div>
    <div className="card-body">
      <div className="card-type">{product.type}</div>
      <h3><Link to={productPath(product)}>{product.name}</Link></h3>
      <div className="card-price"><strong>{money(product.price)}</strong><span>{product.weight} g</span></div>
      <AddButton product={product} open />
      <div className="card-tools">
        <button type="button" onClick={() => setOverlay({ type: 'quick', id: product.id })}><Eye size={15} /> Quick view</button>
        <button type="button" aria-pressed={compare.includes(product.id)} onClick={() => toggleCompare(product.id)}><Scale size={15} /> {compare.includes(product.id) ? 'Selected' : 'Compare'}</button>
      </div>
    </div>
  </article>
}
export function ProductGrid({ products, className = '' }: { products: Product[]; className?: string }) {
  return <div className={'product-grid ' + className}>{products.map(product => <ProductCard key={product.id} product={product} />)}</div>
}

export function ProductGallery({ product }: { product: Product }) {
  const images = [{ src: product.front, name: 'Front packaging' }, { src: product.styled, name: 'Styled product' }]
  if (product.back) images.push({ src: product.back, name: 'Back packaging' })
  const [current, setCurrent] = useState(0)
  const [zoom, setZoom] = useState(false)
  const startX = useRef(0)
  const active = images[current]
  return <div className="gallery">
    <div className="gallery-thumbnails" aria-label="Product gallery thumbnails">
      {images.map(({ src, name }, index) => <button type="button" key={name} aria-pressed={current === index} aria-label={name} onClick={() => setCurrent(index)}><img src={src} alt="" /></button>)}
    </div>
    <button type="button" className="gallery-current" aria-label={'Zoom ' + active.name.toLowerCase()} onClick={() => setZoom(true)}
      onTouchStart={event => { startX.current = event.touches[0].clientX }}
      onTouchEnd={event => {
        const delta = event.changedTouches[0].clientX - startX.current
        if (Math.abs(delta) > 42) {
          event.preventDefault()
          setCurrent((current + (delta > 0 ? -1 : 1) + images.length) % images.length)
        }
      }}>
      <img src={active.src} alt={product.name + ' — ' + active.name} /><span className="icon-button" aria-hidden="true"><ZoomIn size={21} /></span>
    </button>
    {zoom && <Dialog title={product.name} close={() => setZoom(false)} variant="zoom-dialog"><img className="zoom-image" src={active.src} alt={product.name + ' — ' + active.name} /></Dialog>}
  </div>
}

export function NutritionTable({ product }: { product: Product }) {
  return <><p>One serving is {product.serving} g{product.kind === 'packs' ? ' (one individual pouch)' : ''}. Per 100 g values are estimates calculated from the serving target.</p>
    <table><thead><tr><th>Nutrient</th><th>Per 100 g</th><th>Per Serving</th></tr></thead><tbody>
      {product.nutrition.map(row => <tr key={row.nutrient}><th scope="row">{row.nutrient}</th><td>{row.hundred}</td><td>{row.serving}</td></tr>)}
    </tbody></table><p>Other nutrition values are pending formulation and testing.</p></>
}

export function ProductQuickView({ product }: { product: Product }) {
  const [quantity, setQuantity] = useState(1)
  return <div className="quick-view"><img src={product.front} alt={product.name} /><div>
    <p className="eyebrow">{product.type}</p><h3>{product.name}</h3><p>{product.description}</p>
    <p>{proteinLabel(product)} · {product.weight} g</p><strong className="price">{money(product.price)}</strong>
    <div className="quick-actions"><QuantitySelector value={quantity} onChange={setQuantity} /><WishlistButton product={product} /></div>
    <AddButton product={product} quantity={quantity} open />
    <Link className="text-link" to={productPath(product)}>Full product details <ArrowRight size={17} /></Link>
  </div></div>
}

export function ProductComparison() {
  const { compare, toggleCompare } = useShop()
  const { byId } = useCatalogue()
  const items = compare.flatMap(id => byId[id] ? [byId[id]!] : [])
  return <div className="comparison">
    {items.length === 0 ? <p>Choose Compare on a product card to start.</p> : <>
      <p>Select up to three products from the catalogue.</p>
      <div className="comparison-table" tabIndex={0} role="region" aria-label="Product comparison table"><table>
        <thead><tr><th scope="col">Product</th>{items.map(item => <th scope="col" key={item.id}>
          <Link to={productPath(item)}><img src={item.front} alt="" />{item.name}</Link>
          <button className="link-button" onClick={() => toggleCompare(item.id)} aria-label={'Remove ' + item.name + ' from comparison'}>Remove</button>
        </th>)}</tr></thead>
        <tbody>{[
          ['Type', (item: Product) => item.type],
          ['Price', (item: Product) => money(item.price)],
          ['Protein', proteinLabel],
          ['Net weight', (item: Product) => item.weight + ' g'],
          ['Flavour', (item: Product) => item.flavour],
          ['Texture', (item: Product) => item.texture],
          ['Sugar positioning', (item: Product) => item.sugar],
        ].map(([label, value]) => <tr key={label as string}><th scope="row">{label as string}</th>{items.map(item => <td key={item.id}>{(value as (item: Product) => string)(item)}</td>)}</tr>)}</tbody>
      </table></div>
    </>}
  </div>
}

