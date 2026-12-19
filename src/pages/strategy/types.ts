import { readApi, type Session } from '../../store/api'

export type Numeric = number | null | undefined
export type Metrics = Record<string, number | string | null | undefined>
export interface Point extends Metrics { name: string }
export interface RecordItem { key: string; label: string; group: string; classification: string; data: Record<string, unknown> }
export interface Product { id: string; name: string; kind: string; price: number; mrp: number; weight: number; protein: number; front: string; flavour: string; description: string; texture: string; ingredients: string | null; nutrition: { nutrient: string; serving: string }[] }
export interface Initial {
  ready: boolean; records: RecordItem[]; products: Product[]; cases: string[]
  promotion: { discount: number; minimum: number; freeShipping: number; shipping: number }
  kinds: Record<string, string>; segments: Record<string, string>; classifications: Record<string, string>
  controls: Record<string, { label: string; min: number; max: number; value: number; unit: string }>
}
export interface Actual { summary: Metrics; count: number; months: Point[]; skus: Point[]; channels: Point[]; categories: Point[] }
export interface Result {
  summary: Metrics; months: Point[]; quarters: Point[]; categories: Point[]; channels: Point[]; skus: Point[]
  pairs: (Point & { sku: string; channel: string; channelName: string; kind: string })[]
  channelTerms: Point[]; campaign: Point[]; campaignTotal: Metrics; monthlySkus: Point[]
  comparisons?: Metrics[]; baseline?: Metrics; sensitivity?: Point[]
  unitDecision?: { name: string; channel: string; sku: string; current: Metrics; costs: Metrics; bundles: Array<{ quantity: number; basket: number; contribution: number; after_cac: number; coupon: boolean; free_shipping: boolean }>; minimum_price: Numeric; maximum_discount: Numeric }
  market: { points: Point[]; tam: number; sam: number; som: number; samShare: number; somShare: number; fx: number; cagr: number; competitors: Point[] }
  actual: Actual
}
export interface Survey {
  count: number; total: number; excluded: number; segments: Record<string, number>; feedback: string[]
  questions: Array<{ id: number; label: string; question: string; answered: number; missing: number; multi: boolean; ube: boolean; items: Array<{ name: string; count: number; share: number }> }>
  crossTab: Array<{ row: string; column: string; count: number }>
  rows: Array<{ id: number; number: number; excluded: boolean; reason: string; segment: string; answers: Record<string, string | string[] | null> }>
}
export interface Scenario { id: number; name: string; case: string; overrides: Record<string, string> }
export type Filters = Record<string, string>
export type Overrides = Record<string, number>
export type ModelRequest = { case: string; filters: Filters; overrides?: Overrides; compare?: boolean; simulate?: boolean }
export type ExportType = 'csv' | 'xlsx' | 'pdf'
export const endpoint = 'admin/strategy/'
export const names = (s: string) => s.replace(/[_-]/g, ' ').replace(/\b\w/g, text => text.toUpperCase())
const inr = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 })
const preciseINR = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2 })
const numbers = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 })
export const numeric = (value: unknown) => value !== '' && value != null && Number.isFinite(Number(value)) ? Number(value) : null
export const money = (v: unknown, precision = false) => { const n = numeric(v); return n === null ? '—' : (precision ? preciseINR : inr).format(n) }
export const count = (v: unknown) => { const n = numeric(v); return n === null ? '—' : numbers.format(n) }
export const percent = (v: unknown) => { const n = numeric(v); return n === null ? '—' : (n * 100).toLocaleString('en-IN', { maximumFractionDigits: 2 }) + '%' }
export const multiple = (v: unknown) => { const n = numeric(v); return n === null ? '—' : n.toFixed(2) + '×' }
export const term = (v: unknown) => v == null || v === '' ? '—' : String(v)
export const errorText = (e: unknown) => e instanceof Error ? e.message : 'The request could not be completed.'

async function csrf() { return (await readApi<Session>('session/')).csrfToken }
export async function upload(kind: string, file: File) {
  const body = new FormData()
  body.set('file', file)
  const response = await fetch('/api/' + endpoint + 'import/' + kind + '/', { method: 'POST', headers: { 'X-CSRFToken': await csrf() }, body })
  const data = await response.json().catch(() => null)
  if (!response.ok || !data) throw new Error(data?.error ?? 'Import failed.')
  return data as { added: number; duplicates: number; message: string }
}
export async function download(encoding: ExportType, payload: ModelRequest) {
  const response = await fetch('/api/' + endpoint + 'export/' + encoding + '/', {
    method: 'POST', headers: { 'X-CSRFToken': await csrf(), 'Content-Type': 'application/json' }, body: JSON.stringify(payload),
  })
  if (!response.ok) throw new Error((await response.json().catch(() => null))?.error ?? 'Could not export the report.')
  const object = URL.createObjectURL(await response.blob())
  const link = document.createElement('a')
  link.href = object
  link.download = response.headers.get('Content-Disposition')?.match(/filename="([^"]+)"/)?.[1] ?? 'bitecraft-strategy.' + encoding
  link.click()
  window.setTimeout(() => URL.revokeObjectURL(object), 1000)
}

