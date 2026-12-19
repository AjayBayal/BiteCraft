import { useEffect, useState } from 'react'
import { ArrowUpRight, Check, ChevronRight, Layers3, Package, ShieldCheck } from 'lucide-react'
import { readApi, writeApi } from '../../store/api'
import { count, endpoint, errorText, money, multiple, names, numeric, percent, term, type Filters, type Initial, type Metrics, type Point, type RecordItem, type Result, type Survey } from './types'
import { Card, Graph, MapChart, Panel, Table, Waterfall, currencies, type Column } from './ui'

export interface ModuleProps { initial: Initial; result: Result; filters: Filters; setFilter: (key: string, value: string) => void }
const format = (key: string, value: unknown) => currencies.includes(key) ? money(value) : count(value)
const titleFor = (key: string) => ({ cogs: 'Landed COGS', fixed: 'Fixed expenses', channel_cost: 'Distribution costs', profit: 'Operating profit', cash_flow: 'Operating cash flow', tax: 'Output GST' }[key] ?? names(key))
function cells(keys: string[]): Column<Point>[] {
  return keys.map(key => ({ title: titleFor(key), value: row => numeric(row[key]), render: row => format(key, row[key]) }))
}
const pointName = (title: string): Column<Point> => ({ title, value: row => row.name, render: row => row.name })
const noActual = <div className="st-empty"><ShieldCheck size={23} /><p>No actual performance has been imported for these filters.</p>Upload the actuals template through Data & reports to review recorded results.</div>
const metrics: { key: string; title: string; render: (value: unknown) => string; formula: string }[] = [
  { key: 'revenue', title: 'Net revenue', render: money, formula: 'Retained sales plus shipping income, excluding GST, after discounts and returns.' },
  { key: 'orders', title: 'Orders', render: count, formula: 'Modeled organic, paid and repeat orders after capacity limits.' },
  { key: 'units', title: 'Units sold', render: count, formula: 'Orders × channel-specific basket size. A value pack is one SKU unit.' },
  { key: 'profit', title: 'Operating profit', render: money, formula: 'Contribution less acquisition spend, fixed expenses and launch listing fees.' },
  { key: 'cogs', title: 'Landed COGS', render: money, formula: 'Manufacturing, quality, testing, inbound logistics and planned wastage.' },
  { key: 'gross', title: 'Gross profit', render: money, formula: 'Net revenue less landed COGS.' },
  { key: 'margin', title: 'Contribution margin', render: percent, formula: 'Revenue less landed COGS and variable channel costs, divided by net revenue.' },
  { key: 'breakeven_units', title: 'Break-even units', render: count, formula: 'Fixed cost divided by blended contribution per unit after marketing, rounded up.' },
  { key: 'aov', title: 'Average order value', render: money, formula: 'Tax-exclusive net revenue divided by retained-order model count.' },
  { key: 'cac', title: 'Paid CAC', render: money, formula: 'Acquisition budget divided by estimated unique first-time paid customers.' },
  { key: 'ltv', title: '12-month contribution LTV', render: money, formula: '12-month or filtered contribution divided by unique modeled new customers. A contribution proxy.' },
  { key: 'roas', title: 'Paid ROAS', render: multiple, formula: 'Paid customers × average order value ÷ acquisition spend. An attribution estimate.' },
  { key: 'repeat_rate', title: 'Repeat order share', render: percent, formula: 'Orders from the returning cohort divided by all orders.' },
]
export function Overview({ result, filters, initial }: ModuleProps) {
  const actual = filters.classification === 'actual'
  const data = actual ? result.actual : result
  if (actual && !result.actual.count) return <Panel title="Actual performance" kicker="Imported observations">{noActual}</Panel>
  const m = data.summary
  const sorted = [...data.channels].sort((a, b) => Number(b.contribution) - Number(a.contribution))
  const channelName = (slug: string) => initial.records.find(item => item.key === slug && item.group === 'channel')?.label ?? names(slug)
  const leading = sorted[0]
  return <>
    <div className="st-kpi-grid">{metrics.map((item, i) => <Card key={item.key} label={item.title} value={item.render(m[item.key])} info={item.formula} accent={i === 0 ? 'st-primary-card' : ''} />)}</div>
    <div className="st-columns st-columns-main"><Panel title="Revenue & profitability" sub="Monthly results in Indian rupees. Select a series in the legend to hide or show it." kicker={actual ? 'Actual observations' : 'Financial outlook'}>
      <Graph data={data.months} series={[{ key: 'revenue', label: 'Revenue' }, { key: 'profit', label: 'Operating profit' }]} label="Revenue and operating profit by month" type="area" />
    </Panel><Panel title="Expense breakdown" sub="Landed product costs, channel charges, marketing and fixed expenses.">
      {['cogs', 'channel_cost', 'marketing', 'fixed'].map((key, i) => <div className="st-expense" key={key}><div><span>{titleFor(key)}</span><strong>{money(m[key])}</strong></div><progress aria-label={titleFor(key)} value={Math.max(0, Number(m[key] ?? 0))} max={Math.max(1, ...['cogs', 'channel_cost', 'marketing', 'fixed'].map(item => Number(m[item] ?? 0)))} data-index={i} /></div>)}
    </Panel></div>
    <div className="st-columns"><Panel title="Category performance"><Graph data={data.categories.map(row => ({ ...row, name: initial.kinds[row.name] ?? row.name }))} series={[{ key: 'revenue', label: 'Revenue' }, { key: 'contribution', label: 'Contribution' }]} label="Revenue and contribution by category" /></Panel>
    <Panel title="Business insights" kicker="Calculated">
      <ul className="st-insights">
        <li><ArrowUpRight size={18} /><div><strong>{leading ? channelName(leading.name) : 'No active channels'}</strong><p>{leading ? money(leading.contribution) + ' in contribution, the highest among selected channels.' : 'Adjust the filters to compare channels.'}</p></div></li>
        <li><Layers3 size={18} /><div><strong>{percent(m.gross_margin)} gross margin</strong><p>{money(m.gross)} remains after landed product costs.</p></div></li>
        {!actual && <li><Package size={18} /><div><strong>{m.operating_breakeven ? 'Operating break-even in ' + m.operating_breakeven : 'Operating break-even beyond the selected horizon'}</strong><p>{money(m.working_capital)} peak modeled working capital.</p></div></li>}
      </ul>
      <Table rows={sorted.map(row => ({ ...row, name: channelName(row.name) }))} columns={[pointName('Channel'), ...cells(['contribution', 'profit'])]} limit={4} />
    </Panel></div>
  </>
}

function links(item: RecordItem, sourceMap: Map<string, RecordItem>) {
  const sourceKeys: string[] = Array.isArray(item.data.sources) ? item.data.sources : []
  return sourceKeys.map(key => {
    const source = sourceMap.get(key)
    return source && <a key={key} className="st-text-link" href={String(source.data.url)} target="_blank" rel="noreferrer">{source.label} <ArrowUpRight size={12} /></a>
  })
}
export function Narrative({ item, initial }: { item: RecordItem; initial: Initial }) {
  const sources = new Map(initial.records.filter(row => row.group === 'source').map(row => [row.key, row]))
  return <article className="st-narrative"><h3>{item.label}</h3><dl>{Object.entries(item.data).filter(([key]) => key !== 'sources').map(([key, value]) => <div key={key}><dt>{names(key)}</dt><dd>{String(value)}</dd></div>)}</dl><div className="st-source-links">{links(item, sources)}</div></article>
}
export function Market({ initial, result, filters }: ModuleProps) {
  const market = result.market
  const maps = [...market.competitors, ...initial.products.filter(p => p.id === 'biscoff-cheesecake' || p.kind === 'wafers').slice(0, 2)]
  const currency = (title: string, key: string): Column<Point> => ({ title, render: row => money(row[key], true), value: row => numeric(row[key]) })
  const cls = filters.classification
  return <>
    {(!cls || ['benchmark', 'assumption', 'calculated', 'projected'].includes(cls)) && <>
      <div className="st-kpi-grid">
        <Card label="India TAM" value={money(market.tam)} info="2024 published India estimate in USD × editable planning exchange rate." />
        <Card label="Serviceable market" value={money(market.sam)} info="India TAM × assumed serviceable share for Jaipur, regional and online channels." />
        <Card label="BiteCraft year-one SOM" value={money(market.som)} info="Selected forecast revenue. Compare with a consistent date, net sales scope and geography." />
        <Card label="Published forecast CAGR" value={market.cagr + '%'} info="Grand View Horizon, 2025–2030. Intermediate chart values are endpoint interpolations." />
      </div>
      <Panel title="India protein bar market" kicker="Market sizing" sub={'USD millions. The publisher reports the 2024 baseline and 2030 forecast. The 2025–2029 values are interpolated. Public historical values for 2018–2023 were unavailable. Planning exchange rate ₹' + market.fx + '/USD. SOM is ' + percent(market.somShare) + ' of modeled SAM.'}>
        <Graph data={market.points} series={[{ key: 'size', label: 'USD million' }]} type="area" currency={false} label="India protein bar market projection" />
      </Panel>
    </>}
    {(!cls || cls === 'research') && <><div className="st-columns"><Panel title="Price–protein positioning" sub="Products with both fields observed are plotted. BiteCraft's protein figures are targets."><MapChart data={maps} x="price" y="protein" xLabel="Selling price (₹)" yLabel="Protein (g)" /></Panel>
    <Panel title="Protein comparison" sub="Published protein per bar or serving, in grams."><Graph data={market.competitors.map(row => ({ ...row, name: names(String(row.key)) }))} series={[{ key: 'protein', label: 'Protein (g)' }]} currency={false} label="Competitive protein content" /></Panel></div>
    <Panel title="Competitor benchmarks" sub="Geography, availability and serving size vary by listing. An em dash indicates a field awaiting verification.">
      <Table rows={market.competitors} search={row => row.name} label="Search competitors" columns={[pointName('Product'), currency('MRP', 'mrp'), currency('Selling price', 'price'), ...cells(['weight', 'protein', 'kcal', 'sugar']), currency('₹ per g protein', 'price_protein'), currency('₹ per 100 g', 'price_weight'), { title: 'Ingredients / source', render: row => <><div>{term(row.ingredients)}</div><small>{term(row.protein_source)}</small></> }, { title: 'Evidence', render: row => {
        const item = initial.records.find(record => record.key === row.key)
        return item && <><div>{term(row.method)}</div>{links(item, new Map(initial.records.map(r => [r.key, r])))}</>
      } }]} />
    </Panel></>}
    {(!cls || cls === 'assumption') && <Panel title="Market environment" sub="Editable internal analysis linked to research and proposed validation."><div className="st-narratives">{initial.records.filter(row => ['swot', 'pestel', 'porter', 'market-gap'].includes(row.key)).map(row => <Narrative key={row.key} item={row} initial={initial} />)}</div></Panel>}
  </>
}

export function Consumer({ initial, filters }: ModuleProps) {
  const [survey, setSurvey] = useState<Survey>()
  const [error, setError] = useState('')
  const [question, setQuestion] = useState(8)
  const [x, setX] = useState(1)
  const [y, setY] = useState(15)
  const [refresh, setRefresh] = useState(0)
  const [review, setReview] = useState<{ id: number; reason: string }>()
  const segment = filters.segment ?? ''
  useEffect(() => {
    let active = true
    setError('')
    readApi<Survey>(endpoint + 'survey/?' + new URLSearchParams({ x: String(x), y: String(y), segment }))
      .then(value => { if (active) setSurvey(value) }).catch(e => { if (active) setError(errorText(e)) })
    return () => { active = false }
  }, [x, y, segment, refresh])
  async function exclude(id: number, excluded: boolean, reason = '') {
    try { await writeApi(endpoint + 'survey/' + id + '/', { excluded, reason }, 'PUT'); setReview(undefined); setRefresh(v => v + 1) }
    catch (e) { setError(errorText(e)) }
  }
  if (error && !survey) return <p role="alert" className="st-error">{error}</p>
  if (!survey) return <p className="st-empty" role="status">Loading primary survey…</p>
  const q = survey.questions.find(item => item.id === question)
  const values = new Map(survey.questions.map(item => [item.id, item]))
  const selectors = survey.questions.filter(item => item.id < 23).map(item => <option key={item.id} value={item.id}>{item.id}. {item.label}</option>)
  const segmentName = (key: string) => initial.segments[key] ?? names(key)
  return <>
    {error && <p role="alert" className="st-error">{error}</p>}
    <div className="st-kpi-grid"><Card label="Responses in view" value={survey.count} info="Included responses after staff exclusions and the segment filter." /><Card label="Stored responses" value={survey.total} info="Rows imported from the Form_Responses tab, with the Index column removed." /><Card label="Survey questions" value={survey.questions.length} info="Twenty-three questions, including one open-feedback item." /><Card label="Excluded responses" value={survey.excluded} info="Staff exclusions include a reason. Source responses are preserved." /></div>
    {survey.count === 0 && <p className="st-empty">No included responses match. Import a private survey through Data & reports or clear the segment filter.</p>}
    <div className="st-columns st-columns-main"><Panel title="Question explorer" kicker="Primary survey" right={<select aria-label="Survey question" value={question} onChange={event => setQuestion(Number(event.target.value))}>{selectors}</select>}>
      {q && <><p className="st-note">{q.question} · {q.answered} answered · {q.missing} missing. {q.multi ? 'Multiple selections. Shares may exceed 100%.' : 'Share of respondents who answered.'}</p>
      {q.id === 23 ? <ul className="st-feedback">{survey.feedback.map((value, index) => <li key={index}>{value}</li>)}</ul> : <div className="st-survey-bars">{q.items.map(item => <div key={item.name}><span>{item.name}</span><strong>{item.count} · {percent(item.share)}</strong><progress aria-label={item.name} value={item.share} max={1} /></div>)}</div>}</>}
    </Panel><Panel title="Segments and buyer profiles" sub="Lifestyle-based grouping of the sample. Forecast segment mix is a separate editable planning assumption.">
      <div className="st-narratives">{Object.entries(initial.segments).map(([key, label]) => <article className="st-narrative" key={key}><h3>{label} <span>{survey.segments[key] ?? 0}</span></h3><p>{({ fitness: 'Primary target for adult bars. Test performance-led messages and gym sampling.', convenience: 'Secondary adult and wafer segment. Test portable office snacks and commute occasions.', explorers: 'Price-sensitive trial audience. Test campus sampling and mixed-flavour bundles.', family: 'Exploratory Bini audience. Validate pack preferences and parent purchase intent separately.' })[key]}</p></article>)}</div>
    </Panel></div>
    <Panel title="Survey cross-tab" sub="Cells count respondents selecting both answers. Multi-select questions can contribute to several cells.">
      <div className="st-inline-form"><label>Rows<select value={x} onChange={e => setX(Number(e.target.value))}>{selectors}</select></label><label>Columns<select value={y} onChange={e => setY(Number(e.target.value))}>{selectors}</select></label></div>
      <Table rows={survey.crossTab} search={row => row.row + ' ' + row.column} columns={[{ title: values.get(x)?.label ?? 'Rows', render: row => row.row }, { title: (values.get(y)?.label ?? 'Columns') + (x === y ? ' (column)' : ''), render: row => row.column }, { title: 'Respondents', render: row => row.count, value: row => row.count }]} />
    </Panel>
    <div className="st-columns"><Panel title="Ube findings" sub="Ube-only items are treated as separate concept research. The trial-choice question also includes an Ube option.">
      <div className="st-narratives">{survey.questions.filter(item => item.ube).map(item => <article className="st-narrative" key={item.id}><h3>{item.label}</h3><p>{item.question}</p>{item.items.map(value => <p key={value.name}>{value.name} · {value.count} ({percent(value.share)})</p>)}</article>)}</div>
    </Panel><Panel title="Positioning and survey fit" sub="Directional convenience sample. Age and lifestyle skew constrain its use for extrapolation.">
      <p className="st-note">Position BiteCraft around a dessert-inspired snack with a clear price and protein target. Test ₹89 adult bars and ₹59 wafers through local trial and tracked repurchase. The survey includes 50 g pricing prompts and alternative protein targets. Current BiteCraft adult bars target 18 g in 60 g, and wafers target 12 g in 45 g.</p>
      <MapChart data={(values.get(15)?.items ?? []).map((item, index) => ({ ...item, concept: index + 1 }))} x="concept" y="count" xLabel="Concept rank" yLabel="Respondents" />
    </Panel></div>
    <Panel title="Private response review" sub="The responses are visible to staff for quality review. Excluded rows remain available here and are removed from aggregates.">
      {review && <form className="st-inline-form" onSubmit={event => { event.preventDefault(); void exclude(review.id, true, review.reason) }}><label>Exclusion reason<input required maxLength={200} value={review.reason} onChange={event => setReview({ ...review, reason: event.target.value })} /></label><button className="st-button st-button-primary">Exclude response</button><button className="st-button" type="button" onClick={() => setReview(undefined)}>Cancel</button></form>}
      <Table rows={survey.rows} search={row => String(row.number) + ' ' + segmentName(row.segment) + ' ' + JSON.stringify(row.answers)} label="Search survey responses" columns={[{ title: 'Sheet row', render: row => row.number, value: row => row.number }, { title: 'Segment', render: row => segmentName(row.segment) }, { title: q?.label ?? 'Selected answer', render: row => Array.isArray(row.answers[question]) ? (row.answers[question] as string[]).join(' · ') : term(row.answers[question]) }, { title: 'Status', render: row => row.excluded ? row.reason : 'Included' }, { title: 'Action', render: row => <button className="st-button" type="button" onClick={() => row.excluded ? void exclude(row.id, false) : setReview({ id: row.id, reason: '' })}>{row.excluded ? 'Restore' : 'Exclude'}</button> }]} />
    </Panel>
  </>
}

export function Products({ initial, result, filters, setFilter }: ModuleProps) {
  const matched = initial.products.filter(p => (!filters.kind || p.kind === filters.kind) && (!filters.sku || p.id === filters.sku))
  const demand = Object.fromEntries(result.skus.map(row => [row.name, row]))
  const framework = initial.records.find(item => item.key === 'product-framework')
  return <>
    <Panel title="Active product portfolio" sub="Catalogue data and product mockups are synced from the storefront. Nutrition values shown are concept targets.">
      <div className="st-products">{matched.map(product => <button key={product.id} className="st-product-card" onClick={() => setFilter('sku', filters.sku === product.id ? '' : product.id)} type="button">
        <img src={product.front} alt={product.name + ' packaging mockup'} loading="lazy" />
        <span>{initial.kinds[product.kind]}</span><strong>{product.name}</strong><small>{money(product.price)} · {product.weight} g · {product.protein ? product.protein + ' g protein' : 'Assorted servings'}</small>
      </button>)}</div>
    </Panel>
    <Panel title="Portfolio comparison" sub="Projected demand, profitability and concept specifications, sortable by SKU.">
      <Table rows={matched} search={row => row.name + ' ' + row.flavour} label="Search product portfolio" columns={[{ title: 'SKU / flavour', render: p => p.name, value: p => p.name }, { title: 'Price', render: p => money(p.price), value: p => p.price }, { title: 'Weight', render: p => p.weight + ' g' }, { title: 'Target protein', render: p => p.protein ? p.protein + ' g' : 'See individual bars', value: p => p.protein }, { title: 'Product concept', render: p => p.description + ' ' + p.texture }, { title: 'Projected units', render: p => count(demand[p.id]?.units), value: p => demand[p.id]?.units }, { title: 'Projected profit', render: p => money(demand[p.id]?.profit), value: p => demand[p.id]?.profit }]} />
    </Panel>
    <div className="st-columns"><Panel title="Product levels and compliance">{framework && <Narrative item={framework} initial={initial} />}</Panel><Panel title="Nutrition and ingredient status" sub="Review target specifications and confirm ingredient and allergen declarations with the manufacturer.">
      <Table rows={matched} search={row => row.name} columns={[{ title: 'SKU', render: row => row.name }, { title: 'Nutrition target', render: row => row.nutrition?.map(n => n.nutrient + ' · ' + n.serving).join(', ') || 'Pending' }, { title: 'Ingredient declaration', render: row => row.ingredients || 'Pending formulation sign-off' }]} />
    </Panel></div>
  </>
}

export function Economics({ result, initial }: ModuleProps) {
  const focus = result.unitDecision
  if (!focus) return <p className="st-empty">Select an active SKU and channel.</p>
  const current = focus.current
  const promotion = initial.promotion
  const contribution = Number(current.contribution)
  const costRows = Object.entries(focus.costs).filter(([key]) => ['ingredients', 'protein', 'manufacturing', 'packaging', 'testing', 'quality', 'inbound', 'warehouse'].includes(key)).map(([name, price]) => ({ name: names(name), price }))
  return <>
    <div className="st-kpi-grid">
      <Card label="Landed cost per unit" value={money(current.landed, true)} info="Manufacturing and inbound cost plus planned wastage. Warehouse cost sits in variable channel costs." />
      <Card label="Contribution per unit" value={money(contribution, true)} info="Tax-exclusive realization after landed and variable channel cost, before marketing and fixed costs." />
      <Card label="Minimum viable price" value={money(focus.minimum_price, true)} info="Tax-inclusive price for positive contribution at the selected SKU, channel and basket assumptions." />
      <Card label="Discount headroom" value={percent(focus.maximum_discount)} info="Price headroom to the modeled minimum, conditional on applicable basket thresholds." />
    </div>
    <div className="st-columns"><Panel title={focus.name + ' · ' + focus.channel} kicker="Cost structure" sub="Per-unit landed cost and separate warehouse allocation."><Graph data={costRows} series={[{ key: 'price', label: 'Cost per unit' }]} label="SKU cost breakdown" /></Panel>
    <Panel title="Margin bridge" sub="Tax-exclusive net revenue, followed by landed and variable costs.">
      <Waterfall revenue={Number(current.revenue)} cogs={Number(current.landed)} channelCosts={Number(current.channel_cost)} />
      <p className="st-note">Net realization {money(current.realization, true)} · Gross profit {money(current.gross, true)} · Markup {percent(current.markup)} · Margin of safety {percent(result.summary.safety)}.</p>
    </Panel></div>
    <Panel title="Basket and promotion thresholds" sub={'For D2C, BITE10 offers ' + percent(promotion.discount) + ' on eligible subtotals of ' + money(promotion.minimum) + '. Standard shipping is ' + money(promotion.shipping) + ', free from ' + money(promotion.freeShipping) + '. Basket estimates use the selected channel’s fulfilment cost per order. Verify larger baskets against carrier weight and zone quotes.'}>
      <Table rows={focus.bundles} columns={[{ title: 'Units / order', render: row => row.quantity, value: row => row.quantity }, { title: 'Basket', render: row => money(row.basket) }, { title: 'Contribution', render: row => money(row.contribution, true) }, { title: 'After paid CAC', render: row => money(row.after_cac, true) }, { title: 'Coupon eligible', render: row => row.coupon ? 'Yes' : '—' }, { title: 'Free shipping', render: row => row.free_shipping ? 'Yes' : '—' }]} />
      <p className="st-note">{focus.bundles.find(row => row.after_cac > 0) ? 'First tested basket with positive contribution after paid CAC: ' + money(focus.bundles.find(row => row.after_cac > 0)?.basket) + '.' : 'No tested basket covered modeled paid CAC. Test organic trial, a larger mixed basket, or lower acquisition costs.'}</p>
    </Panel>
    <Panel title="Break-even and investment recovery" sub={'Operating break-even ' + term(result.summary.operating_breakeven) + ' · Cash recovery ' + term(result.summary.recovery) + ' · Break-even revenue ' + money(result.summary.breakeven_revenue)}>
      <Graph data={result.months} series={[{ key: 'cumulative', label: 'Cumulative operating profit' }, { key: 'cash', label: 'Cumulative cash' }]} type="area" label="Operating break-even and investment recovery" />
    </Panel>
  </>
}

export function Channels({ initial, result }: ModuleProps) {
  const shown = result.channels.map(row => ({ ...row, name: initial.records.find(item => item.group === 'channel' && item.key === row.name)?.label ?? names(row.name) }))
  const pairs = result.pairs
  const channelKeys = [...new Set(pairs.map(row => row.channel))]
  const skuKeys = [...new Set(pairs.map(row => row.sku))]
  return <>
    <Panel title="Channel economics" kicker="Projected profitability" sub="Compare channel contribution, operating profit and peak monthly liquidity requirements.">
      <Graph data={shown} series={[{ key: 'contribution', label: 'Contribution' }, { key: 'profit', label: 'Operating profit' }]} label="Projected contribution by channel" />
      <Table rows={shown} search={row => row.name} label="Search channels" columns={[pointName('Channel'), ...cells(['orders', 'revenue', 'contribution', 'profit', 'working_capital', 'breakeven_units'])]} />
    </Panel>
    <Panel title="SKU × channel profitability" sub="Contribution per unit, after landed and variable channel costs. Select a channel or SKU in the global filters to narrow the matrix.">
      <Table rows={skuKeys} search={sku => initial.products.find(p => p.id === sku)?.name ?? sku} label="Search channel heatmap" columns={[
        { title: 'SKU', render: sku => initial.products.find(p => p.id === sku)?.name ?? sku },
        ...channelKeys.map(channel => ({ title: pairs.find(row => row.channel === channel)?.channelName ?? names(channel),
          render: (sku: string) => { const value = pairs.find(row => row.sku === sku && row.channel === channel)?.contribution; return <span className={Number(value) < 0 ? 'st-heat loss' : 'st-heat gain'}>{money(value, true)}</span> } }))
      ]} />
    </Panel>
    <Panel title="Net realization and trade terms" sub="All commercial terms are planning assumptions until agreed with the platform or partner.">
      <Table rows={pairs} search={row => row.name + ' ' + row.channelName} label="Search SKU-channel models" columns={[pointName('SKU'), { title: 'Channel', render: row => row.channelName }, ...cells(['revenue', 'realization', 'landed', 'contribution']), { title: 'Contribution margin', render: row => percent(Number(row.revenue) ? Number(row.contribution) / Number(row.revenue) : null) }]} />
      <Table rows={result.channelTerms} search={row => row.name} label="Search channel terms" columns={[pointName('Channel'), { title: 'Commission', render: row => term(row.commission) + '%' }, { title: 'Trade margin', render: row => term(row.trade) + '%' }, { title: 'Returns', render: row => term(row.returns) + '%' }, { title: 'Settlement (days)', render: row => count(row.settlement) }, ...['listing', 'platform', 'fulfilment', 'storage'].map(key => ({ title: names(key), render: (row: Point) => money(row[key], true) }))]} />
    </Panel>
    <Panel title="Jaipur-first distribution runway"><div className="st-narratives">{initial.records.filter(r => r.key === 'jaipur-pilot').map(item => <Narrative key={item.key} initial={initial} item={item} />)}</div></Panel>
  </>
}

export function Marketing({ result }: ModuleProps) {
  const [phase, setPhase] = useState('')
  const total = result.campaignTotal
  const rows = result.campaign.filter(row => !phase || row.phase === phase).sort((a, b) => Number(a.start) - Number(b.start))
  const phases = [...new Set(result.campaign.map(row => String(row.phase)))]
  const funnel = [
    ['Impressions', total.impressions], ['Clicks / engagements', total.clicks], ['Conversions', result.campaign.reduce((sum, row) => sum + Number(row.conversions), 0)], ['Unique new customers', total.customers],
  ]
  const costRow = (title: string, key: string): Column<Point> => ({ title, render: row => money(row[key], true) })
  return <>
    <div className="st-kpi-grid"><Card label="90-day marketing budget" value={money(total.spend)} info="Total of the planned activities, allocated to the first three forecast months." /><Card label="Estimated new customers" value={count(total.customers)} info="Attributed conversions × the unique-customer planning factor." /><Card label="Acquisition cost" value={money(total.cac, true)} info="90-day spend divided by estimated unique customers." /><Card label="Attributed revenue" value={money(total.revenue)} info="Estimated unique paid customers × modeled portfolio average order value." /></div>
    <div className="st-columns"><Panel title="Campaign allocation" sub="Costs across digital, creators, sampling and trade activations.">
      <Graph data={phases.map(name => ({ name, spend: result.campaign.filter(row => row.phase === name).reduce((sum, row) => sum + Number(row.spend), 0) }))} series={[{ key: 'spend', label: 'Budget' }]} label="Marketing spend by phase" />
    </Panel><Panel title="Acquisition funnel" sub="Modeled reach estimates can overlap across activities. Funnel stages are connected by each line's rates.">
      <ol className="st-funnel">{funnel.map(([label, value], i) => <li key={String(label)} style={{ width: (100 - i * 8) + '%' }}><span>{label}</span><strong>{count(value)}</strong></li>)}</ol>
      <p className="st-note">Projected year-one LTV:CAC {multiple(result.summary.ltv_cac)} · Paid ROAS {multiple(result.summary.roas)} · Marketing ROI {percent(result.summary.marketing_roi)} · Repeat order share {percent(result.summary.repeat_rate)}.</p>
    </Panel></div>
    <Panel title="90-day campaign calendar" sub="Day 1 is the forecast launch. Offline impressions and clicks represent modeled exposures and engagements." right={<select aria-label="Campaign phase" value={phase} onChange={event => setPhase(event.target.value)}><option value="">All phases</option>{phases.map(p => <option key={p}>{p}</option>)}</select>}>
      <div className="st-calendar">{rows.map(row => <div key={String(row.key)}><span>{row.name}</span><div className="st-calendar-track"><div style={{ left: ((Number(row.start) - 1) / 90 * 100) + '%', width: ((Number(row.end) - Number(row.start) + 1) / 90 * 100) + '%' }} /></div><small>D{row.start}–{row.end}</small></div>)}</div>
      <Table rows={rows} search={row => row.name + ' ' + row.phase} label="Search campaign activities" columns={[pointName('Activity'), ...['phase', 'channel'].map(key => ({ title: names(key), render: (row: Point) => term(row[key]) })), costRow('Spend', 'spend'), ...cells(['impressions', 'reach', 'clicks', 'conversions', 'customers']), { title: 'CTR', render: row => percent(row.ctr) }, { title: 'Conversion rate', render: row => percent(row.conversion) }, costRow('CPC', 'cpc'), costRow('CPM', 'cpm'), costRow('CAC', 'cac'), costRow('Revenue', 'revenue'), { title: 'ROAS', render: row => multiple(row.roas) }, { title: 'Method', render: row => term(row.method) }]} />
    </Panel>
  </>
}

export function Forecast({ result, initial, filters }: ModuleProps) {
  const [period, setPeriod] = useState('months')
  const actual = filters.classification === 'actual'
  const model = actual ? result.actual : result
  if (actual && !result.actual.count) return <Panel title="Actual performance">{noActual}</Panel>
  const data = actual ? model.months : period === 'skus' ? result.monthlySkus : period === 'quarters' ? result.quarters : period === 'annual' ? [{ ...result.summary, name: 'Selected horizon' }] : result.months
  const selected = ['orders', 'units', 'revenue', 'discount', 'tax', 'returns', 'cogs', 'gross', 'channel_cost', 'marketing', 'fixed', 'profit', 'cumulative', 'cash_flow', 'working_capital']
  return <>
    {!actual && <Panel title="Scenario comparison" sub="All three cases use the same catalogue, campaign logic, and financial formulas.">
      {result.comparisons ? <Table<Point> rows={result.comparisons.map(row => ({ ...row, name: names(String(row.case)) }))} columns={[pointName('Scenario'), ...cells(selected.filter(key => ['revenue', 'cogs', 'profit', 'working_capital'].includes(key))), { title: 'Operating break-even', render: row => term(row.operating_breakeven) }, { title: 'Investment recovery', render: row => term(row.recovery) }]} /> : <p className="st-empty" role="status">Calculating scenario comparison…</p>}
    </Panel>}
    <Panel title={actual ? 'Actual financial trend' : '12-month financial outlook'} sub="Cash flow deducts incremental working capital. Investment recovery compares cumulative cash to the opening outlay.">
      <Graph data={model.months} type="area" series={[{ key: 'revenue', label: 'Net revenue' }, { key: 'profit', label: 'Operating profit' }, ...(!actual ? [{ key: 'cash_flow', label: 'Cash flow' }] : [])]} label="Revenue, profitability and cash flow" />
    </Panel>
    <Panel title={actual ? 'Observed monthly results' : 'Forecast detail'} right={!actual && <select aria-label="Forecast granularity" value={period} onChange={event => setPeriod(event.target.value)}><option value="months">Monthly</option><option value="quarters">Quarterly</option><option value="annual">Annual</option><option value="skus">Monthly by SKU</option></select>}>
      <Table rows={data} search={row => row.name + ' ' + term(row.month) + ' ' + (initial.products.find(p => p.id === row.name)?.name ?? '')} label="Search forecast rows" columns={[
        ...(period === 'skus' && !actual ? [{ title: 'Month', render: (row: Point) => term(row.month) }, { title: 'SKU', render: (row: Point) => initial.products.find(p => p.id === row.name)?.name ?? row.name }] : [pointName('Period')]),
        ...cells(actual ? selected.filter(key => !['discount', 'tax', 'returns', 'cumulative', 'cash_flow', 'working_capital'].includes(key)) : selected),
      ]} />
    </Panel>
  </>
}

export function Readiness({ title, text }: { title: string; text: string }) {
  return <Panel title={title}><p className="st-empty"><Check size={18} />{text}<ChevronRight size={16} /></p></Panel>
}
export { noActual }

