import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { byId as defaultsById, products as defaults, type Product } from '../data/catalogue'
import { readApi, type CatalogueResponse, type Listing } from './api'

const originalCatalogue = { listings: [], hiddenSlugs: [], reviews: [] } satisfies CatalogueResponse

function fromListing(listing: Listing): Product | undefined {
  const template = defaultsById[listing.template]
  if (!template) return
  const { slug, name, description, price } = listing
  return {
    ...template, id: slug, slug, name, description, price,
    mrp: Math.max(price, template.mrp),
    keywords: [name, ...template.keywords],
  }
}

function useCatalogueState() {
  const [remote, setRemote] = useState<CatalogueResponse>(originalCatalogue)
  async function refreshCatalogue() {
    const data = await readApi<CatalogueResponse>('catalogue/')
    setRemote(data)
  }

  useEffect(() => {
    void refreshCatalogue().catch(() => { /* The supplied catalogue is also available as a local presentation preview. */ })
  }, [])

  const catalogue = useMemo(() => {
    const items = new Map(defaults.map(product => [product.id, product]))
    for (const slug of remote.hiddenSlugs) items.delete(slug)
    for (const listing of remote.listings) {
      const product = fromListing(listing)
      if (product) items.set(product.id, product)
    }
    const products = Array.from(items.values())
    const byId = Object.fromEntries(items) as Record<string, Product | undefined>
    return { products, byId, reviews: remote.reviews }
  }, [remote])
  return { ...catalogue, refreshCatalogue }
}

const CatalogueContext = createContext<ReturnType<typeof useCatalogueState> | null>(null)

export function CatalogueProvider({ children }: { children: ReactNode }) {
  const catalogue = useCatalogueState()
  return <CatalogueContext.Provider value={catalogue}>{children}</CatalogueContext.Provider>
}

export function useCatalogue() {
  const catalogue = useContext(CatalogueContext)
  if (!catalogue) throw new Error('CatalogueProvider is required')
  return catalogue
}

