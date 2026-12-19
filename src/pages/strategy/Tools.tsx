import { useEffect, useState, type FormEvent } from 'react'
import { ExternalLink, FileDown, RotateCcw, Save, Upload } from 'lucide-react'
import { readApi, writeApi } from '../../store/api'
import { count, download, endpoint, errorText, money, names, numeric, percent, term, upload, type ExportType, type Initial, type ModelRequest, type Overrides, type RecordItem, type Result, type Scenario } from './types'
import { Card, Graph, Info, Panel, Table } from './ui'

export function ExportButtons({ payload }: { payload: ModelRequest }) {
  const [busy, setBusy] = useState<ExportType>()
  const [error, setError] = useState('')
  async function exportAs(encoding: ExportType) {
    try { setBusy(encoding); setError(''); await download(encoding, payload) }
    catch (e) { setError(errorText(e)) }
    finally { setBusy(undefined) }
  }
  return <div><div className="st-actions">{([['csv', 'CSV'], ['xlsx', 'Excel'], ['pdf', 'PDF']] as const).map(([encoding, label]) => <button key={encoding} className="st-button" type="button" disabled={!!busy} onClick={() => { void exportAs(encoding) }}><FileDown size={15} />{busy === encoding ? 'Preparing…' : label}</button>)}</div>{error && <p className="st-error" role="alert">{error}</p>}</div>
}

function fromCase(value: unknown, variant: string) {
  return value && typeof value === 'object' && variant in value ? Reflect.get(value, variant) : value
}
export function Simulator({ initial, model, payload, overrides, change, setCase }: { initial: Initial; model: Result; payload: ModelRequest; overrides: Overrides; change: (values: Overrides) => void; setCase: (value: string) => void }) {
  const [name, setName] = useState('')
  const [scenarios, setScenarios] = useState<Scenario[]>([])
  const [selected, select] = useState('')
  const [feedback, setFeedback] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  async function refresh() { setScenarios((await readApi<{ scenarios: Scenario[] }>(endpoint + 'scenarios/')).scenarios) }
  useEffect(() => { void refresh().catch(e => setError(errorText(e))) }, [])
  const baseline = model.baseline ?? model.summary
  const unit = model.unitDecision
  const driver = (key: string) => numeric(fromCase(initial.records.find(row => row.key === key)?.data.value, payload.case))
  const channelId = payload.filters.channel || 'd2c'
  const channel = initial.records.find(row => row.key === channelId && row.group === 'channel')
  const channelValues = (channel?.data.values ?? {}) as Record<string, unknown>
  const sku = initial.products.find(product => product.id === unit?.sku)
  const cost = (initial.records.find(row => row.key === sku?.id && row.group === 'cost')?.data.values ?? {}) as Record<string, unknown>
  const defaults: Record<string, unknown> = {
    selling_price: sku?.price, manufacturing: fromCase(cost.manufacturing, payload.case), packaging: fromCase(cost.packaging, payload.case),
    tax: fromCase(cost.tax, payload.case), discount: 0, commission: fromCase(channelValues.commission, payload.case),
    logistics: fromCase(channelValues.fulfilment, payload.case), marketing_budget: driver('marketing_monthly'),
    cac: baseline.cac, conversion: undefined, monthly_sales: driver('organic'), quantity: fromCase(channelValues.quantity, payload.case),
    growth: driver('growth'), fixed: driver('fixed'),
  }
  async function save(event: FormEvent) {
    event.preventDefault()
    try {
      setBusy(true); setFeedback(''); setError('')
      const item = await writeApi<{ id: number; name: string }>(endpoint + 'scenarios/', { name, overrides, case: payload.case })
      select(String(item.id)); setFeedback('Saved ' + item.name + '.'); await refresh()
    } catch (e) { setError(errorText(e)) }
    finally { setBusy(false) }
  }
  function useSaved(id: string) {
    select(id)
    const scenario = scenarios.find(value => String(value.id) === id)
    if (!scenario) return
    setCase(scenario.case); change(Object.fromEntries(Object.entries(scenario.overrides).map(([key, value]) => [key, Number(value)]))); setName(scenario.name); setFeedback('Loaded ' + scenario.name + '.')
  }
  return <>
    <div className="st-kpi-grid"><Card label="Simulated revenue" value={money(model.summary.revenue)} info="Revenue immediately recalculated using the active scenario overrides." /><Card label="Operating profit" value={money(model.summary.profit)} info="Simulated operating profit after expenses." /><Card label="Contribution margin" value={percent(model.summary.margin)} info="Simulated contribution divided by simulated net revenue." /><Card label="Peak working capital" value={money(model.summary.working_capital)} info="Highest estimated receivables and inventory funding gap in the forecast." /></div>
    <div className="st-columns st-columns-main"><Panel title="Scenario inputs" kicker="What-if planner" sub={unit ? 'Product inputs apply to ' + unit.name + '. Channel inputs apply to ' + unit.channel + '. Acquisition, demand and fixed costs apply across the forecast.' : 'Choose an active SKU and channel to adjust the underlying model.'} right={<button className="st-button" type="button" onClick={() => { change({}); setFeedback('Reset to the selected case.'); select('') }}><RotateCcw size={15} />Reset</button>}>
      <div className="st-controls">{Object.entries(initial.controls).map(([key, control]) => {
        const value = overrides[key] ?? numeric(defaults[key]) ?? control.value
        const step = ['monthly_sales', 'quantity'].includes(key) ? 1 : 0.01
        function update(raw: string) {
          const n = numeric(raw)
          if (n !== null && n >= control.min && n <= control.max) change({ ...overrides, [key]: n })
        }
        return <div className="st-control" key={key}>
          <label htmlFor={'st-value-' + key}>{control.label} <small>{control.unit}</small></label>
          <input id={'st-value-' + key} key={value} type="number" min={control.min} max={control.max} step={step} defaultValue={Math.round(value * 100) / 100} onBlur={event => update(event.target.value)} onKeyDown={event => { if (event.key === 'Enter') event.currentTarget.blur() }} />
          <input aria-label={control.label + ' slider'} type="range" min={control.min} max={control.max} step={step === 1 ? 1 : control.max >= 5000 ? 50 : 0.1} value={Math.max(control.min, Math.min(control.max, value))} onChange={event => update(event.target.value)} />
          {Object.hasOwn(overrides, key) && <button type="button" className="st-reset-field" aria-label={'Reset ' + control.label} onClick={() => change(Object.fromEntries(Object.entries(overrides).filter(([field]) => field !== key)))}>Reset</button>}
        </div>
      })}</div>
    </Panel><Panel title="Baseline vs simulated" sub="The baseline uses the selected case and filters without any overrides.">
      <Table rows={['revenue', 'cogs', 'contribution', 'profit', 'working_capital', 'breakeven_units', 'cash']} columns={[{ title: 'Metric', render: names }, { title: 'Baseline', render: key => key === 'breakeven_units' ? count(baseline[key]) : money(baseline[key]) }, { title: 'Simulated', render: key => key === 'breakeven_units' ? count(model.summary[key]) : money(model.summary[key]) }]} />
      {Number(model.summary.profit) < 0 && <p className="st-warning">The modeled operating result is negative.</p>}
      {!model.summary.recovery && <p className="st-warning">The opening investment is unrecovered within the selected period.</p>}
      {model.summary.breakeven_units == null && <p className="st-warning">The forecast has no positive contribution after acquisition spend to cover fixed expenses.</p>}
    </Panel></div>
    <div className="st-columns"><Panel title="Price sensitivity" sub="Operating profit at −10%, current, and +10% for the selected SKU. Other inputs remain at their modeled values.">
      <Graph data={model.sensitivity ?? []} series={[{ key: 'profit', label: 'Operating profit' }]} label="Price sensitivity for operating profit" />
    </Panel><Panel title="Saved scenarios" sub="Saved scenarios are private to your staff account. Saving an existing name updates that scenario.">
      <form className="st-inline-form" onSubmit={save}><label>Scenario name<input required maxLength={100} value={name} onChange={event => setName(event.target.value)} /></label><button className="st-button st-button-primary" disabled={busy}><Save size={15} />Save scenario</button></form>
      <label className="st-field">Load a scenario<select value={selected} onChange={event => useSaved(event.target.value)}><option value="">Select a saved scenario</option>{scenarios.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
      {feedback && <p role="status" className="st-success">{feedback}</p>}{error && <p role="alert" className="st-error">{error}</p>}
      <ExportButtons payload={{ ...payload, overrides }} />
    </Panel></div>
  </>
}

function Editor({ item, close, refresh }: { item: RecordItem; close: () => void; refresh: () => void }) {
  const [name, setName] = useState(item.label)
  const [data, setData] = useState(item.data)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  async function save(event: FormEvent) {
    event.preventDefault()
    try { setBusy(true); setError(''); await writeApi(endpoint + 'records/' + item.key + '/', { label: name, data }, 'PUT'); refresh(); close() }
    catch (e) { setError(errorText(e)) }
    finally { setBusy(false) }
  }
  function editValue(field: string, value: unknown, onChange: (next: unknown) => void, path: string) {
    if (Array.isArray(value)) return <label key={path}>{names(field)}<input value={value.join(', ')} onChange={event => onChange(event.target.value.split(',').map(x => x.trim()).filter(Boolean))} /></label>
    if (value && typeof value === 'object') return <fieldset key={path}><legend>{names(field)}</legend><div className="st-editor-grid">{Object.entries(value).map(([key, child]) => editValue(key, child, next => onChange({ ...value, [key]: next }), path + '_' + key))}</div></fieldset>
    const text = term(value) === '—' ? '' : String(value)
    const optionalNumeric = item.group === 'competitor' && ['mrp', 'price', 'weight', 'protein', 'kcal', 'sugar'].includes(field)
    const set = (s: string) => onChange(s === '' && optionalNumeric ? null : s)
    return <label key={path}>{names(field)}{text.length > 92 || ['method', 'note', 'opportunity', 'ingredients'].includes(field) ? <textarea rows={3} maxLength={2500} value={text} onChange={event => set(event.target.value)} /> : <input value={text} maxLength={2500} onChange={event => set(event.target.value)} />}</label>
  }
  return <Panel title={'Edit ' + item.label} sub="Updates modify the internal strategy register. Dependent forecasts recalculate when saved.">
    <form onSubmit={save}><label className="st-field">Record name<input required maxLength={160} value={name} onChange={event => setName(event.target.value)} /></label>
      <div className="st-editor-grid">{Object.entries(data).map(([key, value]) => editValue(key, value, next => setData(prev => ({ ...prev, [key]: next })), key))}</div>
      {error && <p role="alert" className="st-error">{error}</p>}
      <div className="st-actions"><button className="st-button st-button-primary" disabled={busy}><Save size={15} />Save record</button><button className="st-button" type="button" onClick={close}>Cancel</button></div>
    </form>
  </Panel>
}

export function DataTools({ initial, payload, refresh, result }: { initial: Initial; payload: ModelRequest; refresh: () => void; result: Result }) {
  const [group, setGroup] = useState('')
  const [kind, setKind] = useState('actual')
  const [editing, edit] = useState<RecordItem>()
  const [error, setError] = useState('')
  const [feedback, setFeedback] = useState('')
  const [busy, setBusy] = useState(false)
  const classification = payload.filters.classification
  const rows = initial.records.filter(row => (!group || row.group === group) && (!classification || row.classification === classification))
  async function importFile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    const file = new FormData(form).get('file')
    if (!(file instanceof File) || !file.size) { setError('Choose a CSV or Excel file.'); return }
    try { setBusy(true); setError(''); setFeedback(''); const value = await upload(kind, file); setFeedback(value.message); form.reset(); refresh() }
    catch (e) { setError(errorText(e)) }
    finally { setBusy(false) }
  }
  return <>
    <div className="st-columns"><Panel title="Import data" sub="Upload verified actual observations, edits to existing research records, or the private survey.">
      <form onSubmit={importFile} className="st-inline-form"><label>Dataset<select value={kind} onChange={event => setKind(event.target.value)}><option value="actual">Actual observations</option><option value="research">Research and assumptions</option><option value="survey">Survey responses</option></select></label>
        <label>CSV or Excel file<input name="file" type="file" required accept=".csv,.xlsx" /></label><button className="st-button st-button-primary" disabled={busy}><Upload size={15} />{busy ? 'Importing…' : 'Import'}</button>
      </form>{kind === 'survey' ? <p className="st-note">The XLSX must contain a Form_Responses tab with 23 question columns. An Index column is optional.</p> : <div className="st-actions">{['csv', 'xlsx'].map(ext => <a className="st-button" href={'/api/' + endpoint + 'template/' + kind + '/' + ext + '/'} key={ext}><FileDown size={15} />{ext.toUpperCase()} template</a>)}</div>}
      {error && <p role="alert" className="st-error">{error}</p>}{feedback && <p role="status" className="st-success">{feedback}</p>}
    </Panel><Panel title="Reports" sub="Export the selected forecast or actual observations. Use the Actual data filter for an actuals report.">
      <ExportButtons payload={payload} />
      <p className="st-note">{count(result.actual.count)} actual records match the selected period and filters. Survey responses are protected by the staff-only survey view.</p>
    </Panel></div>
    {editing && <Editor key={editing.key} item={editing} close={() => edit(undefined)} refresh={refresh} />}
    <Panel title="Research and assumption register" sub="Open source links to review published evidence. Model assumptions include three editable cases." right={<select aria-label="Research group" value={group} onChange={event => setGroup(event.target.value)}><option value="">All record types</option>{[...new Set(initial.records.map(row => row.group))].map(key => <option key={key} value={key}>{names(key)}</option>)}</select>}>
      <Table rows={rows} search={row => row.label + ' ' + row.key + ' ' + JSON.stringify(row.data)} label="Search research records" columns={[{ title: 'Record', value: row => row.label, render: row => <><strong>{row.label}</strong><small className="block">{row.key}</small></> },
        { title: 'Data type', render: row => <span className="st-pill">{initial.classifications[row.classification]}</span> },
        { title: 'Metric / unit', render: row => row.data.value ? <>{['conservative', 'base', 'optimistic'].map(key => term(fromCase(row.data.value, key))).join(' / ')} {term(row.data.unit)}</> : names(row.group) },
        { title: 'Method and source', render: row => <>{term(row.data.method ?? row.data.note ?? row.data.status)} {row.group === 'source' && <a className="st-text-link" href={String(row.data.url)} target="_blank" rel="noreferrer">Source <ExternalLink size={13} /></a>}{Array.isArray(row.data.sources) && row.data.sources.map(key => { const source = initial.records.find(item => item.key === key && item.group === 'source'); return source && <a key={key} className="st-text-link" href={String(source.data.url)} target="_blank" rel="noreferrer">{source.label} <ExternalLink size={12} /></a> })}</> },
        { title: 'Research date', render: row => term(row.data.researched) }, { title: 'Action', render: row => <button className="st-button" type="button" onClick={() => { edit(row); window.scrollTo({ top: 0, behavior: 'smooth' }) }}>Edit</button> },
      ]} />
    </Panel>
  </>
}

export function ActiveFilterInfo() {
  return <Info text="Month, SKU, category, channel and segment slice projections and actuals. Survey uses the segment filter. Market benchmarks and the launch campaign remain whole-market and brand-level references." />
}

