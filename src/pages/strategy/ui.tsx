import { useId, useState, type ReactNode } from 'react'
import { CircleHelp, Search } from 'lucide-react'
import { CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis, BarChart, Bar, AreaChart, Area, Scatter, ScatterChart, ZAxis } from 'recharts'
import { count, money, numeric, term } from './types'

export const palette = ['#ee6f3d', '#459680', '#b5a578', '#9a82bf']
export function Info({ text }: { text: string }) {
  const [open, setOpen] = useState(false)
  const help = useId()
  return <span className="st-help"><button className="st-help-button" type="button" aria-label={text} aria-describedby={open ? help : undefined} onClick={() => setOpen(!open)} onBlur={() => setOpen(false)}><CircleHelp size={14} /></button>{open && <span id={help} role="tooltip" className="st-tooltip">{text}</span>}</span>
}
export function Panel({ title, kicker, sub, children, right }: { title: string; kicker?: string; sub?: string; right?: ReactNode; children: ReactNode }) {
  return <section className="st-panel"><div className="st-panel-heading"><div>{kicker && <div className="st-kicker">{kicker}</div>}<h2>{title}</h2>{sub && <p>{sub}</p>}</div>{right}</div>{children}</section>
}
export function Card({ label, value, info, accent = '' }: { label: string; value: ReactNode; info: string; accent?: string }) {
  return <article className={'st-card ' + accent}><div>{label}<Info text={info} /></div><strong>{value}</strong></article>
}
export type Column<T> = { title: string; render: (row: T) => ReactNode; value?: (row: T) => unknown }
export function Table<T>({ rows, columns, search, label = 'Search table', limit = 15 }: { rows: T[]; columns: Column<T>[]; search?: (row: T) => string; label?: string; limit?: number }) {
  const [query, setQuery] = useState('')
  const [visible, setVisible] = useState(limit)
  const [sort, setSort] = useState<{ column: number; desc: boolean }>()
  const filtered = rows.filter(row => !query || !search || search(row).toLowerCase().includes(query.toLowerCase()))
  if (sort) {
    const value = columns[sort.column].value
    if (value) filtered.sort((a, b) => {
      const x = value(a), y = value(b)
      return (typeof x === 'number' && typeof y === 'number' ? x - y : String(x ?? '').localeCompare(String(y ?? ''), 'en', { numeric: true })) * (sort.desc ? -1 : 1)
    })
  }
  return <div>{search && <label className="st-search"><Search size={16} /><input aria-label={label} placeholder={label} value={query} onChange={e => { setQuery(e.target.value); setVisible(limit) }} /></label>}
    {filtered.length ? <div className="st-table-scroll"><table className="st-table"><thead><tr>{columns.map((col, index) => <th scope="col" key={col.title} aria-sort={sort?.column === index ? sort.desc ? 'descending' : 'ascending' : undefined}>{col.value ? <button type="button" onClick={() => setSort({ column: index, desc: sort?.column === index ? !sort.desc : true })}>{col.title} ↕</button> : col.title}</th>)}</tr></thead>
      <tbody>{filtered.slice(0, visible).map((row, index) => <tr key={index}>{columns.map(col => <td key={col.title}>{col.render(row)}</td>)}</tr>)}</tbody></table></div> : <p className="st-empty">No matching records.</p>}
    {filtered.length > visible && <button className="st-button mt-3" type="button" onClick={() => setVisible(visible + limit)}>Show more ({count(filtered.length - visible)} remaining)</button>}
  </div>
}

export function Graph({ data, series, type = 'bar', currency = true, label }: { data: object[]; series: { key: string; label: string }[]; type?: 'area' | 'bar'; currency?: boolean; label: string }) {
  const [hidden, setHidden] = useState<string[]>([])
  const format = currency ? money : count
  const axis = (value: number) => new Intl.NumberFormat('en-IN', { notation: 'compact', maximumFractionDigits: 1 }).format(value)
  if (!data.length) return <p className="st-empty">No chart data for these filters.</p>
  const common = <>
    <CartesianGrid vertical={false} stroke="var(--st-border)" strokeDasharray="4 4" />
    <XAxis dataKey="name" tick={{ fill: 'var(--st-muted)', fontSize: 11 }} axisLine={false} tickLine={false} minTickGap={14} />
    <YAxis tickFormatter={axis} tick={{ fill: 'var(--st-muted)', fontSize: 11 }} axisLine={false} tickLine={false} width={48} />
    <Tooltip cursor={{ fill: 'var(--st-wash)' }} contentStyle={{ background: 'var(--st-panel)', borderColor: 'var(--st-border)', borderRadius: 10, color: 'var(--st-ink)' }}
      formatter={value => format(value)} labelStyle={{ color: 'var(--st-ink)' }} />
    {series.length > 1 && <Legend verticalAlign="bottom" onClick={item => {
      const key = String(item.dataKey)
      setHidden(old => old.includes(key) ? old.filter(v => v !== key) : old.length < series.length - 1 ? [...old, key] : old)
    }} />}
  </>
  return <div className="st-chart" role="img" aria-label={label}><ResponsiveContainer width="100%" height="100%">
    {type === 'area' ? <AreaChart data={data} margin={{ top: 10, right: 12 }}><defs>{series.map((line, index) => <linearGradient key={line.key} id={'st-fill-' + line.key} x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor={palette[index % palette.length]} stopOpacity={0.24} /><stop offset="100%" stopColor={palette[index % palette.length]} stopOpacity={0.025} /></linearGradient>)}</defs>
      {common}{series.map((line, index) => <Area key={line.key} hide={hidden.includes(line.key)} type="monotone" dataKey={line.key} name={line.label} stroke={palette[index % palette.length]} fill={'url(#st-fill-' + line.key + ')'} strokeWidth={2.2} isAnimationActive={false} />)}
    </AreaChart> : <BarChart data={data} margin={{ top: 10, right: 12 }}>{common}{series.map((line, index) => <Bar key={line.key} hide={hidden.includes(line.key)} name={line.label} dataKey={line.key} fill={palette[index % palette.length]} radius={[4, 4, 0, 0]} maxBarSize={35} isAnimationActive={false} />)}</BarChart>}
  </ResponsiveContainer></div>
}
export function MapChart({ data, x, y, xLabel, yLabel }: { data: object[]; x: string; y: string; xLabel: string; yLabel: string }) {
  const selected = data.filter(item => numeric(Reflect.get(item, x)) !== null && numeric(Reflect.get(item, y)) !== null)
  return <div className="st-chart" role="img" aria-label={xLabel + ' versus ' + yLabel}><ResponsiveContainer width="100%" height="100%">
    <ScatterChart margin={{ top: 12, right: 18, bottom: 20 }}>
      <CartesianGrid stroke="var(--st-border)" strokeDasharray="4 4" />
      <XAxis type="number" dataKey={x} name={xLabel} label={{ value: xLabel, position: 'bottom', fill: 'var(--st-muted)' }} />
      <YAxis type="number" dataKey={y} name={yLabel} label={{ value: yLabel, angle: -90, position: 'insideLeft', fill: 'var(--st-muted)' }} />
      <ZAxis range={[82, 82]} />
      <Tooltip content={({ active, payload }) => active && payload?.length ? <div className="st-tooltip-static">{term(payload[0].payload.name)} · {term(Reflect.get(payload[0].payload, x))} / {term(Reflect.get(payload[0].payload, y))}</div> : null} />
      <Scatter data={selected} fill={palette[0]} isAnimationActive={false} />
    </ScatterChart>
  </ResponsiveContainer></div>
}
export function Waterfall({ revenue, cogs, channelCosts }: { revenue: number; cogs: number; channelCosts: number }) {
  const gross = revenue - cogs
  const contribution = gross - channelCosts
  const rows = [
    { label: 'Net revenue', start: 0, end: revenue, amount: revenue },
    { label: 'Landed COGS', start: revenue, end: gross, amount: -cogs },
    { label: 'Variable channel costs', start: gross, end: contribution, amount: -channelCosts },
    { label: 'Contribution', start: 0, end: contribution, amount: contribution },
  ]
  const low = Math.min(0, gross, contribution)
  const width = Math.max(revenue, gross, contribution, 0) - low || 1
  return <div className="st-waterfall" role="img" aria-label="Financial waterfall from net revenue to unit contribution">
    {rows.map(row => <div key={row.label}><span>{row.label}</span><strong>{money(row.amount, true)}</strong>
      <div className="st-waterfall-track"><div data-loss={row.amount < 0} style={{
        left: (Math.min(row.start, row.end) - low) / width * 100 + '%',
        width: Math.abs(row.end - row.start) / width * 100 + '%',
      }} /></div>
    </div>)}
  </div>
}
export const currencies = ['revenue', 'discount', 'tax', 'returns', 'cogs', 'gross', 'channel_cost', 'marketing', 'fixed', 'contribution', 'profit', 'working_capital', 'cash', 'cash_flow', 'cumulative', 'spend', 'realization', 'landed', 'price']

