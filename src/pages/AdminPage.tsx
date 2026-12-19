import { useEffect, useState, type FormEvent } from 'react'
import { Link, Navigate, useSearchParams } from 'react-router-dom'
import { ArrowRight, LogOut, Pencil, Plus, Search, ShieldCheck } from 'lucide-react'
import { byId, products } from '../data/catalogue'
import { money } from '../data/pricing'
import { PageHeading, usePageTitle } from '../components/common'
import { Feedback, PasswordInput, useAccountForm } from '../components/accountForm'
import { useAccount } from '../store/account'
import { readApi, writeApi, type Listing } from '../store/api'
import { useCatalogue } from '../store/catalogue'

const builtIn: Listing[] = products.map(product => ({
  slug: product.slug, template: product.slug, name: product.name, description: product.description,
  price: product.price, published: true,
}))
const newListing: Listing = { slug: '', template: '', name: '', description: '', price: 0, published: false }

export function AdminPage() {
  usePageTitle('BiteCraft admin')
  const { status, user, refresh } = useAccount()
  const { submit, busy, feedback } = useAccountForm()
  const [searchParams] = useSearchParams()
  if (user?.isAdmin && searchParams.get('return') === 'strategy') return <Navigate to="/admin/strategy" replace />
  return <div className="wrap page">
    <PageHeading title={user?.isAdmin ? 'Product dashboard' : 'BiteCraft admin'} />
    {status === 'loading' ? <p role="status">Checking access…</p> : status === 'offline' ? <section className="surface max-w-xl">
      <h2 className="text-3xl!">Admin is temporarily unavailable</h2>
      <button type="button" className="button secondary mt-4" onClick={() => { void refresh() }}>Try again</button>
    </section> : user?.isAdmin ? <>
      <div className="mb-5 flex flex-wrap justify-end gap-3">
        <Link className="button primary" to="/admin/strategy">Business strategy <ArrowRight size={17} /></Link>
        <button className="button secondary" type="button" disabled={busy} onClick={() => { void submit('auth/logout/') }}><LogOut size={17} /> Sign out</button>
      </div>
      <Feedback value={feedback} /><ListingDashboard />
    </> : <form className="surface max-w-xl" onSubmit={event => {
      event.preventDefault()
      const form = new FormData(event.currentTarget)
      void submit('admin/login/', { email: form.get('email'), password: form.get('admin-password') })
    }}>
      <ShieldCheck className="text-rust" size={28} />
      <h2 className="mt-3 text-3xl!">Sign in as an administrator</h2>
      <p className="mt-2">Use your BiteCraft staff credentials to manage product listings.</p>
      <label className="field">Staff email<input name="email" type="email" autoComplete="username" required maxLength={254} /></label>
      <PasswordInput label="Staff password" name="admin-password" autoComplete="current-password" />
      <button className="button primary mt-2" type="submit" disabled={busy}>{busy ? 'Signing in…' : 'Admin sign in'} <ArrowRight size={17} /></button>
      <Feedback value={feedback} />
    </form>}
  </div>
}

function ListingDashboard() {
  const { refreshCatalogue } = useCatalogue()
  const [records, setRecords] = useState<Listing[] | null>(null)
  const [query, setQuery] = useState('')
  const [editing, setEditing] = useState<{ product: Listing; create: boolean } | null>(null)
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')

  async function reload() {
    setError('')
    try { setRecords((await readApi<{ listings: Listing[] }>('admin/listings/')).listings) }
    catch (failure) { setError(failure instanceof Error ? failure.message : 'Could not load product listings.') }
  }

  useEffect(() => { void reload() }, [])

  const listingMap = new Map(builtIn.map(item => [item.slug, item]))
  records?.forEach(item => listingMap.set(item.slug, item))
  const listings = [...listingMap.values()]
  const matches = listings.filter(item => (item.name + ' ' + item.slug).toLowerCase().includes(query.trim().toLowerCase()))

  function edit(product: Listing, create = false) {
    setEditing({ product, create })
    setNotice('')
    setError('')
  }
  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!editing || busy) return
    const { product, create } = editing
    setError('')
    setNotice('')
    setBusy(true)
    try {
      const path = create ? 'admin/listings/' : 'admin/listings/' + product.slug + '/'
      const { listing } = await writeApi<{ listing: Listing }>(path, product, create ? 'POST' : 'PUT')
      setRecords(previous => [...(previous ?? []).filter(item => item.slug !== listing.slug), listing])
      setNotice(listing.name + (listing.published ? ' is published.' : ' is saved as a draft.'))
      setEditing(null)
      await refreshCatalogue()
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'The listing could not be saved.')
    } finally { setBusy(false) }
  }

  return <>
    <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
      <p className="text-sm text-muted">{records && listings.length + ' product listings · ' + listings.filter(item => item.published).length + ' published'}</p>
      <button className="button primary" type="button" disabled={!records || busy} onClick={() => edit(newListing, true)}><Plus size={18} /> Add product</button>
    </div>
    {notice && <p className="form-success mb-3" role="status">{notice}</p>}
    {error && <p className="form-error mb-3" role="alert">{error}</p>}
    {editing && <form onSubmit={save} className="surface mb-5" key={editing.product.slug || 'new'}>
      <h2 className="text-3xl!">{editing.create ? 'Add product' : 'Edit ' + editing.product.name}</h2>
      <div className="grid gap-x-4 sm:grid-cols-2">
        <label className="field">Product template<select required value={editing.product.template} disabled={!editing.create} onChange={event => {
          const template = byId[event.target.value]
          if (template) setEditing({ ...editing, product: { ...editing.product, template: template.id, price: template.price, description: template.description } })
        }}><option value="">Choose packaging and specifications</option>{products.map(product => <option key={product.id} value={product.id}>{product.name}</option>)}</select></label>
        <label className="field">Product URL slug<input required pattern="[a-z0-9]+(?:-[a-z0-9]+)*" maxLength={80} value={editing.product.slug} readOnly={!editing.create} onChange={event => setEditing({ ...editing, product: { ...editing.product, slug: event.target.value } })} /></label>
        <label className="field">Product name<input required maxLength={100} value={editing.product.name} onChange={event => setEditing({ ...editing, product: { ...editing.product, name: event.target.value } })} /></label>
        <label className="field">Selling price (₹)<input required type="number" min={1} max={99999} step={1} value={editing.product.price || ''} onChange={event => setEditing({ ...editing, product: { ...editing.product, price: Number(event.target.value) } })} /></label>
      </div>
      <label className="field">Description<textarea required maxLength={600} rows={4} value={editing.product.description} onChange={event => setEditing({ ...editing, product: { ...editing.product, description: event.target.value } })} /></label>
      <label className="flex min-h-11 items-center gap-2 text-sm font-semibold text-brown"><input type="checkbox" checked={editing.product.published} onChange={event => setEditing({ ...editing, product: { ...editing.product, published: event.target.checked } })} /> Publish in the storefront</label>
      <div className="mt-3 flex flex-wrap gap-2"><button className="button brown" disabled={busy} type="submit">{busy ? 'Saving…' : 'Save listing'}</button><button className="button secondary" disabled={busy} type="button" onClick={() => setEditing(null)}>Cancel</button></div>
    </form>}
    {!records ? error ? <button className="button secondary" type="button" onClick={() => { void reload() }}>Try again</button> : <p role="status">Loading product listings…</p> : <section className="surface">
      <label className="mb-3 flex max-w-md items-center gap-2 text-sm text-brown"><Search size={19} /><input className="w-full" type="search" aria-label="Search admin listings" placeholder="Search product listings" value={query} onChange={event => setQuery(event.target.value)} /></label>
      <div className="overflow-x-auto" role="region" aria-label="Product listings" tabIndex={0}>
        <table className="min-w-[540px]">
          <thead><tr><th scope="col">Product</th><th scope="col">Price</th><th scope="col">Status</th><th scope="col">Action</th></tr></thead>
          <tbody>{matches.map(item => <tr key={item.slug}>
            <th scope="row"><div className="flex items-center gap-2"><img className="size-12 rounded-md object-contain" src={byId[item.template]?.front} alt="" loading="lazy" /><span>{item.name}<small className="block font-normal text-muted">{item.slug}</small></span></div></th>
            <td>{money(item.price)}</td><td><span className={'inline-block rounded-full px-2.5 py-1 text-xs font-semibold ' + (item.published ? 'bg-green/10 text-green' : 'bg-beige text-brown')}>{item.published ? 'Published' : 'Draft'}</span></td>
            <td><button className="link-button inline-flex items-center gap-1" type="button" disabled={busy} onClick={() => edit(item)}><Pencil size={15} /> <span>Edit<span className="sr-only"> {item.name}</span></span></button></td>
          </tr>)}</tbody>
        </table>
      </div>
      {!matches.length && <p className="mt-3">No matching listings.</p>}
    </section>}
  </>
}

