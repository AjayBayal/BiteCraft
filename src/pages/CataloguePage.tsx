import { useState } from 'react'
import { Search, SlidersHorizontal, X } from 'lucide-react'
import { useParams, useSearchParams } from 'react-router-dom'
import { categories, collections, matchesSearch, profiles, type Kind, type Product } from '../data/catalogue'
import { Dialog, PageHeading, SearchField, usePageTitle } from '../components/common'
import { ProductGrid } from '../components/product'
import { useCatalogue } from '../store/catalogue'
import { NotFound } from './InfoPages'

const priceRanges = [
  { id: 'under-50', label: 'Under ₹50', min: 0, max: 49.99 },
  { id: '50-75', label: '₹50–₹75', min: 50, max: 75 },
  { id: '76-100', label: '₹76–₹100', min: 76, max: 100 },
  { id: 'above-100', label: 'Above ₹100', min: 100.01, max: Infinity },
]
type FilterKey = 'type' | 'protein' | 'price' | 'collection' | 'profile'
const filters: { id: FilterKey; title: string; options: { id: string; label: string }[] }[] = [
  { id: 'type', title: 'Product type', options: Object.entries(categories).map(([id, value]) => ({ id, label: value.name })) },
  { id: 'protein', title: 'Protein per serving', options: [5, 12, 18].map(value => ({ id: String(value), label: value + ' g' })) },
  { id: 'price', title: 'Price', options: priceRanges },
  { id: 'collection', title: 'Collection', options: collections.map(item => ({ id: item.id, label: item.name })) },
  { id: 'profile', title: 'Flavour profile', options: profiles.map(value => ({ id: value, label: value })) },
]
const match: Record<FilterKey, (product: Product, id: string) => boolean> = {
  type: (product, id) => product.kind === id,
  protein: (product, id) => product.protein === Number(id),
  price: (product, id) => priceRanges.some(range => range.id === id && product.price >= range.min && product.price <= range.max),
  collection: (product, id) => product.collection === id,
  profile: (product, id) => product.profiles.some(profile => profile === id),
}
const sorts = [
  ['featured', 'Featured'],
  ['price-up', 'Price: low to high'],
  ['price-down', 'Price: high to low'],
  ['protein', 'Protein: high to low'],
  ['alphabetical', 'Alphabetical'],
]
const sorters: Record<string, (a: Product, b: Product) => number> = {
  'price-up': (a, b) => a.price - b.price,
  'price-down': (a, b) => b.price - a.price,
  protein: (a, b) => b.protein - a.protein,
  alphabetical: (a, b) => a.name.localeCompare(b.name),
}
const intros = {
  bars: 'Dessert-inspired flavours, from chocolate lava to your favourite mithai.',
  wafers: 'Crispy layers and creamy fruit-flavoured centres.',
  kids: 'Shop five playful flavours by the pouch or try them all in the Bini Assorted Value Pack.',
  packs: 'Five Bini flavours, ten little snacks and a jungle maze inside.',
}

export function CollectionPage() {
  const { collection } = useParams()
  const selected = collections.find(item => item.id === collection)
  return selected ? <CataloguePage key={collection} collection={selected} /> : <NotFound />
}

export function CataloguePage({ kind, collection, search = false }: { kind?: Kind; collection?: typeof collections[number]; search?: boolean }) {
  const { products } = useCatalogue()
  const [params, setParams] = useSearchParams()
  const [mobileFilters, setMobileFilters] = useState(false)
  const title = search ? 'Search results' : collection?.name ?? (kind === 'kids' ? 'BiteCraft Bini' : kind ? categories[kind].name : 'Shop All')
  usePageTitle(title)
  const query = params.get('q') ?? ''
  const sort = params.get('sort') ?? 'featured'
  const groups = filters.filter(group => !(kind && kind !== 'kids' && group.id === 'type') && !(collection && group.id === 'collection'))
    .map(group => kind === 'kids' && group.id === 'type' ? { ...group, options: group.options.filter(option => ['kids', 'packs'].includes(option.id)) } : group)
  const active = groups.flatMap(group => group.options.filter(option => params.getAll(group.id).includes(option.id)).map(option => ({ ...option, group: group.id })))
  const results = products.filter(product =>
    (!kind || product.kind === kind || (kind === 'kids' && product.kind === 'packs')) &&
    (!collection || product.collection === collection.id) &&
    matchesSearch(product, query) &&
    groups.every(group => {
      const values = active.filter(option => option.group === group.id)
      return !values.length || values.some(option => match[group.id](product, option.id))
    })
  )
  if (sorters[sort]) results.sort(sorters[sort])
  function toggle(group: FilterKey, id: string) {
    const next = new URLSearchParams(params)
    if (next.getAll(group).includes(id)) next.delete(group, id)
    else next.append(group, id)
    setParams(next, { replace: true })
  }
  function update(key: string, value: string) {
    const next = new URLSearchParams(params)
    if (value) next.set(key, value)
    else next.delete(key)
    setParams(next, { replace: true })
  }
  const filterPanel = <ProductFilters groups={groups} selected={params} change={toggle} clear={() => setParams({}, { replace: true })} />
  return <div className={'wrap page catalogue ' + (kind === 'kids' ? 'kids-page' : '')}>
    <PageHeading title={title} intro={kind ? intros[kind] : search || collection ? undefined : 'Find your favourite from protein bars, fruit wafers and BiteCraft Bini.'} trail={collection ? [['Shop All', '/shop'], title] : [title]} />
    <div className="catalogue-layout">
      <aside className="desktop-filters" aria-label="Product filters">{filterPanel}</aside>
      <div className="catalogue-results">
        <div className="catalogue-controls">
          <SearchField aria-label="Search catalogue" placeholder="Search flavours…" value={query} onChange={event => update('q', event.target.value)} />
          <button className="button secondary mobile-filters" type="button" onClick={() => setMobileFilters(true)}><SlidersHorizontal size={17} /> Filters{active.length ? ' (' + active.length + ')' : ''}</button>
          <label className="sort-label"><span>Sort by</span><select value={sort} onChange={event => update('sort', event.target.value)}>{sorts.map(([id, label]) => <option key={id} value={id}>{label}</option>)}</select></label>
        </div>
        <div className="results-meta" aria-live="polite"><span>{results.length} {results.length === 1 ? 'product' : 'products'}{query.trim() ? ' for “' + query.trim() + '”' : ''}</span>
          {active.map(item => <button type="button" className="chip" onClick={() => toggle(item.group, item.id)} key={item.group + item.id}>{item.label}<X size={14} /><span className="sr-only">Remove filter</span></button>)}
        </div>
        {results.length ? <ProductGrid products={results} /> : <div className="empty"><Search size={35} /><h2>No matching snacks</h2><p>Try a different flavour or clear your filters.</p><button className="button primary" onClick={() => setParams({}, { replace: true })}>Clear filters</button></div>}
      </div>
    </div>
    {mobileFilters && <Dialog title="Filter products" variant="drawer" close={() => setMobileFilters(false)}>{filterPanel}<button className="button primary" type="button" onClick={() => setMobileFilters(false)}>Show {results.length} products</button></Dialog>}
  </div>
}

function ProductFilters({ groups, selected, change, clear }: {
  groups: typeof filters; selected: URLSearchParams; change: (group: FilterKey, id: string) => void; clear: () => void
}) {
  return <div className="filters"><div className="filter-head"><strong>Filters</strong><button type="button" className="link-button" onClick={clear}>Clear all</button></div>
    {groups.map(group => <fieldset key={group.id}><legend>{group.title}</legend>{group.options.map(option => <label key={option.id}>
      <input type="checkbox" checked={selected.getAll(group.id).includes(option.id)} onChange={() => change(group.id, option.id)} />{option.label}
    </label>)}</fieldset>)}
  </div>
}

