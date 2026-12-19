import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { ArrowLeft, ArrowUpRight, BarChart3, Boxes, Calculator, ChartNoAxesCombined, ChevronDown, CircleDollarSign, Database, Globe2, LayoutDashboard, Maximize, Menu, Minimize, Moon, PanelLeftClose, SlidersHorizontal, Sun, Truck, Users } from 'lucide-react'
import { readApi, writeApi } from '../../store/api'
import { useAccount } from '../../store/account'
import { usePageTitle } from '../../components/common'
import { Channels, Consumer, Economics, Forecast, Market, Marketing, Overview, Products, Readiness } from './Modules'
import { ActiveFilterInfo, DataTools, ExportButtons, Simulator } from './Tools'
import { endpoint, errorText, names, type Filters, type Initial, type ModelRequest, type Overrides, type Result } from './types'
import './strategy.css'

const sections = [
  { key: 'overview', label: 'Overview', title: 'Executive overview', text: 'Track demand, profitability, and operating performance across the BiteCraft portfolio.', icon: LayoutDashboard, group: 'Intelligence' },
  { key: 'market', label: 'Market intelligence', title: 'Market intelligence', text: 'Size the India opportunity, compare competitors, and review research behind the positioning.', icon: Globe2, group: 'Intelligence' },
  { key: 'consumer', label: 'Consumer & STP', title: 'Consumer analytics & STP', text: 'Explore the primary survey, customer segments, and product concept preferences.', icon: Users, group: 'Intelligence' },
  { key: 'products', label: 'Product strategy', title: 'Product strategy', text: 'Compare the active catalogue, concept specifications, and SKU-level demand.', icon: Boxes, group: 'Commercial' },
  { key: 'economics', label: 'Unit economics', title: 'Unit economics & pricing', text: 'Model landed cost, channel charges, contribution, and viable selling prices.', icon: Calculator, group: 'Commercial' },
  { key: 'channels', label: 'Distribution', title: 'Distribution & channel margins', text: 'Compare economics for 11 routes to market and plan the Jaipur launch.', icon: Truck, group: 'Commercial' },
  { key: 'marketing', label: 'Marketing', title: 'Marketing & campaign analytics', text: 'Plan the first 90 days, from launch awareness to acquisition and retention.', icon: BarChart3, group: 'Commercial' },
  { key: 'forecast', label: '12-month forecast', title: '12-month forecast', text: 'Review monthly, quarterly, and annual scenarios across the portfolio.', icon: ChartNoAxesCombined, group: 'Planning' },
  { key: 'simulator', label: 'Business simulator', title: 'Business simulator', text: 'Test pricing, operating costs, acquisition, and volume against the selected baseline.', icon: CircleDollarSign, group: 'Planning' },
  { key: 'data', label: 'Data & reports', title: 'Data, sources & reports', text: 'Maintain research and assumptions, import observations, and export strategy reports.', icon: Database, group: 'Planning' },
]

export default function StrategyPage() {
  usePageTitle('Business strategy | BiteCraft')
  const { status, user, refresh } = useAccount()
  if (status === 'loading') return <main className="st-access"><span role="status">Checking staff access…</span></main>
  if (status === 'offline') return <main className="st-access"><h1>Strategy dashboard unavailable</h1><p>The frontend could not reach the BiteCraft API.</p><button className="st-button" type="button" onClick={() => { void refresh() }}>Try again</button></main>
  if (!user?.isAdmin) return <main className="st-access"><h1>BiteCraft strategy</h1><p>Sign in with your BiteCraft staff account to open the strategy dashboard.</p><Link className="st-button st-button-primary" to="/admin?return=strategy">Staff sign in <ArrowUpRight size={17} /></Link></main>
  return <Dashboard name={user.name || user.email} />
}

function Dashboard({ name }: { name: string }) {
  const [params, setParams] = useSearchParams()
  const active = sections.find(section => section.key === params.get('view')) ?? sections[0]
  const [initial, setInitial] = useState<Initial>()
  const [result, setResult] = useState<Result>()
  const [variant, setCase] = useState('base')
  const [filters, setFilters] = useState<Filters>({})
  const [overrides, setOverrides] = useState<Overrides>({})
  const [collapsed, setCollapsed] = useState(false)
  const [menu, setMenu] = useState(false)
  const [filterOpen, setFilterOpen] = useState(false)
  const [presentation, setPresentation] = useState(false)
  const [dark, setDark] = useState(() => window.localStorage.getItem('bitecraft-strategy-theme') === 'dark')
  const [busy, setBusy] = useState(true)
  const [error, setError] = useState('')
  const [version, setVersion] = useState(0)
  const payload = useMemo<ModelRequest>(() => ({
    case: variant, filters, compare: active.key === 'forecast' && filters.classification !== 'actual',
    simulate: active.key === 'simulator',
    ...(active.key === 'simulator' ? { overrides } : {}),
  }), [variant, filters, active.key, overrides])
  const refresh = useCallback(() => { setVersion(value => value + 1) }, [])
  useEffect(() => {
    let ongoing = true
    setError('')
    readApi<Initial>(endpoint).then(data => { if (ongoing) { setInitial(data); if (!data.ready) setBusy(false) } })
      .catch(e => { if (ongoing) { setError(errorText(e)); setBusy(false) } })
    return () => { ongoing = false }
  }, [version])

  useEffect(() => {
    if (!initial?.ready) return
    let ongoing = true
    setBusy(true)
    setError('')
    const timeout = window.setTimeout(() => {
      writeApi<Result>(endpoint + 'analysis/', payload).then(data => { if (ongoing) setResult(data) })
        .catch(e => { if (ongoing) setError(errorText(e)) })
        .finally(() => { if (ongoing) setBusy(false) })
    }, active.key === 'simulator' ? 160 : 30)
    return () => { ongoing = false; window.clearTimeout(timeout) }
  }, [initial, payload, active.key])
  useEffect(() => { window.localStorage.setItem('bitecraft-strategy-theme', dark ? 'dark' : 'light') }, [dark])
  useEffect(() => {
    const close = (event: KeyboardEvent) => { if (event.key === 'Escape') { setPresentation(false); setMenu(false) } }
    window.addEventListener('keydown', close)
    return () => window.removeEventListener('keydown', close)
  }, [])

  function setFilter(key: string, value: string) {
    setFilters(old => ({ ...old, [key]: value, ...(key === 'kind' && old.sku ? { sku: '' } : {}) }))
  }
  function navigate(key: string) {
    setParams(key === 'overview' ? {} : { view: key }); setMenu(false)
    window.scrollTo({ top: 0, behavior: 'instant' })
  }
  const props = initial && result ? { initial, result, filters, setFilter } : undefined
  const matchingChannels = initial?.records.filter(r => r.group === 'channel').map(r => [r.key, r.label]) ?? []
  const filterCount = Object.values(filters).filter(Boolean).length
  const cls = filters.classification
  const classLabel = cls ? initial?.classifications[cls] ?? names(cls) : active.key === 'consumer' ? 'Primary survey' : active.key === 'market' || active.key === 'data' ? 'Mixed evidence' : 'Projected performance'
  const analytical = !cls || ['assumption', 'calculated', 'projected'].includes(cls)
  function content() {
    if (initial && !initial.ready) return <Readiness title="Populate strategy data" text="Run the Django migrations and the populate_strategy command to load the BiteCraft strategy model." />
    if (!props) return <div className="st-loading" role="status"><div /><div /><div /><div /><p>{error ? 'Strategy data could not be loaded.' : 'Loading the strategy model…'}</p></div>
    if ((!analytical && !['market', 'data', 'consumer', 'forecast', 'overview'].includes(active.key)) ||
        (cls && cls !== 'primary' && active.key === 'consumer') ||
        (cls && !['actual', 'projected', 'calculated', 'assumption'].includes(cls) && ['overview', 'forecast'].includes(active.key)) ||
        (['actual', 'primary'].includes(cls) && active.key === 'market')) {
      return <Readiness title="Choose a data classification" text={classLabel + ' records do not appear in this module. Clear the classification filter or open Data & reports.'} />
    }
    switch (active.key) {
      case 'market': return <Market {...props} />
      case 'consumer': return <Consumer {...props} />
      case 'products': return <Products {...props} />
      case 'economics': return <Economics {...props} />
      case 'channels': return <Channels {...props} />
      case 'marketing': return <Marketing {...props} />
      case 'forecast': return <Forecast {...props} />
      case 'simulator': return <Simulator initial={props.initial} model={props.result} payload={payload} change={setOverrides} setCase={setCase} overrides={overrides} />
      case 'data': return <DataTools initial={props.initial} payload={payload} refresh={refresh} result={props.result} />
      default: return <Overview {...props} />
    }
  }
  return <div className={'st-shell' + (dark ? ' st-dark' : '') + (collapsed ? ' st-collapsed' : '') + (menu ? ' st-menu-open' : '') + (presentation ? ' st-presentation' : '')}>
    {menu && <button className="st-overlay" type="button" aria-label="Close navigation" onClick={() => setMenu(false)} />}
    <aside className="st-sidebar" aria-label="Strategy modules">
      <div className="st-brand"><span className="st-mark"><ChartNoAxesCombined size={22} /></span><div><strong>BiteCraft</strong><span>Business strategy</span></div><button className="st-collapse" type="button" aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'} onClick={() => setCollapsed(!collapsed)}><PanelLeftClose size={17} /></button></div>
      <nav>{['Intelligence', 'Commercial', 'Planning'].map(group => <div className="st-group" key={group}><span>{group}</span>{sections.filter(module => module.group === group).map(module => <button key={module.key} type="button" title={module.label} aria-label={module.label} aria-current={active.key === module.key ? 'page' : undefined} onClick={() => navigate(module.key)}><module.icon size={18} /><span>{module.label}</span></button>)}</div>)}</nav>
      <Link className="st-back" to="/admin"><ArrowLeft size={17} /><span>Product admin</span></Link>
    </aside>
    <div className="st-workspace">
      <header className="st-header"><div className="st-breadcrumb"><button className="st-icon st-mobile-menu" type="button" aria-label="Open navigation" onClick={() => setMenu(!menu)}><Menu size={21} /></button><span>Admin</span><span aria-hidden="true">/</span><strong>Strategy</strong></div>
        <div className="st-actions"><button type="button" className="st-icon" aria-label={dark ? 'Switch to light theme' : 'Switch to dark theme'} onClick={() => setDark(!dark)}>{dark ? <Sun size={18} /> : <Moon size={17} />}</button>
        <button type="button" className="st-icon" aria-label={presentation ? 'Exit presentation mode' : 'Enter presentation mode'} onClick={() => setPresentation(!presentation)}>{presentation ? <Minimize size={18} /> : <Maximize size={18} />}</button>
        <div title={name} className="st-avatar">{name.slice(0, 1).toUpperCase()}</div></div>
      </header>
      <main className="st-content">
        <div className="st-intro"><div><span className="st-kicker">BiteCraft strategy</span><h1>{active.title}</h1><p>{active.text}</p></div><span className="st-status"><i />{classLabel}</span></div>
        <section className="st-filter" aria-label="Global filters">
          <div className="st-filter-line"><div className="st-filter-status"><SlidersHorizontal size={16} /><strong>Model filters</strong><ActiveFilterInfo />{busy && result && <span role="status" className="st-updating">Updating…</span>}</div>
            <div className="st-actions"><label className="st-case"><span>Scenario</span><select aria-label="Forecast scenario" value={variant} onChange={event => setCase(event.target.value)}>{(initial?.cases ?? ['conservative', 'base', 'optimistic']).map(value => <option key={value} value={value}>{names(value)}{value === 'base' ? ' case' : ''}</option>)}</select></label>
            <button type="button" className="st-button" aria-expanded={filterOpen} onClick={() => setFilterOpen(!filterOpen)}>Filters{filterCount ? ' (' + filterCount + ')' : ''}<ChevronDown size={15} /></button></div>
          </div>
          {filterOpen && initial && <div className="st-filter-fields">
            <label>From month<input type="month" value={filters.from ?? ''} max={filters.to || undefined} onChange={event => setFilter('from', event.target.value)} /></label>
            <label>To month<input type="month" value={filters.to ?? ''} min={filters.from || undefined} onChange={event => setFilter('to', event.target.value)} /></label>
            {([{ key: 'kind', label: 'Category', rows: Object.entries(initial.kinds) },
              { key: 'sku', label: 'SKU', rows: initial.products.filter(p => !filters.kind || p.kind === filters.kind).map(p => [p.id, p.name]) },
              { key: 'channel', label: 'Channel', rows: matchingChannels },
              { key: 'segment', label: 'Customer segment', rows: Object.entries(initial.segments) },
              { key: 'classification', label: 'Data classification', rows: Object.entries(initial.classifications) }]).map(({ key, label, rows }) => <label key={key}>{label}<select value={filters[key] ?? ''} onChange={event => setFilter(key, event.target.value)}><option value="">All</option>{rows.map(([value, text]) => <option key={value} value={value}>{text}</option>)}</select></label>)}
            <button className="st-button" type="button" onClick={() => setFilters({})}>Clear filters</button>
          </div>}
        </section>
        {error && <p className="st-error" role="alert">{error} <button type="button" onClick={refresh}>Retry</button></p>}
        <div className="st-body">{content()}</div>
        {result && ['overview', 'forecast'].includes(active.key) && (!cls || ['actual', 'projected', 'calculated', 'assumption'].includes(cls)) && <footer className="st-footer"><span>BiteCraft · Internal planning</span><ExportButtons payload={payload} /></footer>}
      </main>
    </div>
  </div>
}

