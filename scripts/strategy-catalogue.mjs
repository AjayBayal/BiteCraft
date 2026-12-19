import { mkdir, writeFile } from 'node:fs/promises'
import { createServer } from 'vite'

const server = await createServer({
  configFile: false,
  optimizeDeps: { noDiscovery: true, include: [] },
  server: { middlewareMode: true, ws: false, watch: null },
  appType: 'custom',
})
try {
  const { products } = await server.ssrLoadModule('/src/data/catalogue.ts')
  const { promotion } = await server.ssrLoadModule('/src/data/pricing.ts')
  await mkdir('backend/storefront/data', { recursive: true })
  await writeFile('backend/storefront/data/catalogue.json', JSON.stringify({ products, promotion }, null, 2) + '\n')
  console.log('Refreshed the strategy catalogue from the storefront source.')
} finally {
  await server.close()
}

