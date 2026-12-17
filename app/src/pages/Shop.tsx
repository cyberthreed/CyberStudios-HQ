import { useState } from 'react'
import { addDays, daysUntil, money, niceDate, niceTime, rows, todayKey, uid, update, useData, ymd, type CalEvent, type Client, type Invoice, type Product, type ProductStatus, type Store } from '../store'
import { AddLine, Card, Page, Sheet, Tabs, useTab, type Col } from '../ui'
import { openRecord } from '../record'

const PRODUCT_STATUSES: ProductStatus[] = ['idea', 'making', 'listed', 'sold out', 'retired']

/** Shop & Products: what you sell, who you sell to, invoices, goals, meetings and the content calendar. */
export default function Shop({ go }: { go: (p: string) => void }) {
  const d = useData()
  const [tab, setTab] = useTab<'products' | 'clients' | 'okrs' | 'meetings'>('shop', 'products')
  const cur = d.currency
  const storeOpts: [string, string][] = [['', '—'], ...d.stores.map(s => [s.name, s.name] as [string, string])]
  const unpaid = d.invoices.filter(i => !i.paid)
  const late = unpaid.filter(i => i.due && daysUntil(i.due) < 0)

  return <Page title="🍓 Shop & Products" sub={`${d.products.filter(p => p.status === 'listed').length} listed · ${money(unpaid.reduce((n, i) => n + i.amount, 0), cur)} waiting to be paid`}
    right={<Tabs tabs={[['products', '🛍️ products'], ['clients', '🧾 clients & invoices'], ['okrs', '🎯 OKRs'], ['meetings', '☕ meetings & content']]} value={tab} set={setTab} />}>
    {tab === 'products' && <div className="grid">
      <Card className="s12" title="🛍️ products">
        <div className="stats" style={{ marginBottom: 12 }}>{PRODUCT_STATUSES.map(s => <div key={s} className="stat"><b>{d.products.filter(p => p.status === s).length}</b><small>{s}</small></div>)}</div>
        <AddLine placeholder="new product…" onAdd={name => rows.add('products', { id: uid(), name, store: d.stores[0]?.name || '', price: 0, status: 'idea', link: '' }, false)} />
        <Sheet<Product> rows={d.products} rowClass={p => p.status === 'retired' ? 'muted' : ''}
          cols={[{ key: 'name', label: 'product', width: '26%' }, { key: 'store', label: 'store', type: 'select', options: storeOpts }, { key: 'price', label: `price (${cur})`, type: 'number', width: 100 },
            { key: 'stock', label: 'stock', type: 'number', width: 80 }, { key: 'status', label: 'status', type: 'select', options: PRODUCT_STATUSES }, { key: 'link', label: 'link', type: 'link' }] as Col<Product>[]}
          onOpen={id => openRecord('products', id)} onSet={(id, p) => rows.set('products', id, p)} onRemove={id => rows.remove('products', id)} empty="no products yet" />
      </Card>
      <Card className="s12" title="🏪 stores" extra={<small>Etsy, Gumroad, your own site…</small>}>
        <AddLine placeholder="store name…" onAdd={name => rows.add('stores', { id: uid(), name, link: '', notes: '' }, false)} />
        <Sheet<Store> rows={d.stores} cols={[{ key: 'name', label: 'store' }, { key: 'link', label: 'link', type: 'link' }, { key: 'notes', label: 'notes', width: '40%' }]}
          onOpen={id => openRecord('stores', id)} onSet={(id, p) => rows.set('stores', id, p)} onRemove={id => rows.remove('stores', id)} empty="no stores yet" />
      </Card>
    </div>}

    {tab === 'clients' && <div className="grid">
      <Card className="s12" title="🧾 invoices" extra={<small style={late.length ? { color: '#ff5f8f' } : undefined}>{late.length ? `${late.length} late!` : 'tick paid when the money lands'}</small>}>
        <div className="stats" style={{ marginBottom: 12 }}>
          <div className="stat"><b>{money(unpaid.reduce((n, i) => n + i.amount, 0), cur)}</b><small>waiting</small></div>
          <div className="stat"><b>{money(late.reduce((n, i) => n + i.amount, 0), cur)}</b><small>late</small></div>
          <div className="stat"><b>{money(d.invoices.filter(i => i.paid && i.date.slice(0, 4) === todayKey().slice(0, 4)).reduce((n, i) => n + i.amount, 0), cur)}</b><small>paid this year</small></div>
        </div>
        <AddLine placeholder="what's the invoice for?" onAdd={what => rows.add('invoices', { id: uid(), client: d.clients[0]?.name || '', what, amount: 0, date: todayKey(), due: ymd(addDays(new Date(), 14)), paid: false })} />
        <Sheet<Invoice> onOpen={id => openRecord('invoices', id)} rows={[...d.invoices].sort((a, b) => Number(a.paid) - Number(b.paid) || (a.due || '').localeCompare(b.due || ''))}
          rowClass={i => i.paid ? 'muted' : i.due && daysUntil(i.due) < 0 ? 'late' : ''}
          cols={[{ key: 'what', label: 'for', width: '26%' }, { key: 'client', label: 'client', type: 'select', options: [['', '—'], ...d.clients.map(c => [c.name, c.name] as [string, string])] },
            { key: 'amount', label: `amount (${cur})`, type: 'number', width: 110 }, { key: 'date', label: 'sent', type: 'date' }, { key: 'due', label: 'due', type: 'date' }, { key: 'paid', label: 'paid', type: 'check', width: 50 }] as Col<Invoice>[]}
          onSet={(id, p) => {
            rows.set('invoices', id, p)
            const inv = d.invoices.find(i => i.id === id)
            if (p.paid && inv && inv.amount && confirm(`Add ${money(inv.amount, cur)} to Money as studio income?`))
              rows.add('money', { id: uid(), date: todayKey(), amount: inv.amount, out: false, book: 'studio', category: 'invoices', note: `${inv.what}${inv.client ? ' · ' + inv.client : ''}` })
          }} onRemove={id => rows.remove('invoices', id)} empty="no invoices yet" />
      </Card>
      <Card className="s12" title="🤝 clients">
        <AddLine placeholder="client name…" onAdd={name => rows.add('clients', { id: uid(), name, contact: '', notes: '' }, false)} />
        <Sheet<Client> rows={d.clients} cols={[{ key: 'name', label: 'client' }, { key: 'contact', label: 'contact' }, { key: 'notes', label: 'notes', type: 'long', width: '45%' }]}
          onOpen={id => openRecord('clients', id)} onSet={(id, p) => rows.set('clients', id, p)} onRemove={id => rows.remove('clients', id)} empty="no clients yet" />
      </Card>
    </div>}

    {tab === 'okrs' && <Okrs />}
    {tab === 'meetings' && <Meetings go={go} />}
  </Page>
}

function Okrs() {
  const d = useData()
  const q = `Q${Math.floor(new Date().getMonth() / 3) + 1} ${new Date().getFullYear()}`
  const setOkr = (id: string, fn: (o: typeof d.okrs[number]) => void) => update(x => { const o = x.okrs.find(y => y.id === id); if (o) fn(o) })
  return <div className="grid"><Card className="s12" title="🎯 OKRs" extra={<small>objectives and the key results that prove them</small>}>
    <AddLine placeholder="an objective (big goal for the quarter)…" onAdd={objective => rows.add('okrs', { id: uid(), objective, quarter: q, results: [] }, false)} />
    {d.okrs.length ? d.okrs.map(o => {
      const avg = o.results.length ? Math.round(o.results.reduce((n, r) => n + r.progress, 0) / o.results.length) : 0
      return <div key={o.id} className="okr">
        <div className="row">
          <input className="field" style={{ flex: 1, fontWeight: 900 }} defaultValue={o.objective} onBlur={e => e.target.value.trim() && setOkr(o.id, x => { x.objective = e.target.value.trim() })} aria-label="Objective" />
          <input className="field" style={{ width: 90 }} defaultValue={o.quarter} onBlur={e => setOkr(o.id, x => { x.quarter = e.target.value.trim() })} aria-label="Quarter" />
          <span className="pill">{avg}%</span>
          <button className="x" aria-label="Remove objective" onClick={() => { if (confirm('Remove this objective?')) rows.remove('okrs', o.id) }}>✕</button>
        </div>
        {o.results.map(r => <div key={r.id} className="hbar">
          <span><input className="field" style={{ width: '100%', padding: '3px 6px' }} defaultValue={r.text} onBlur={e => setOkr(o.id, x => { const y = x.results.find(z => z.id === r.id); if (y) y.text = e.target.value })} aria-label="Key result" /></span>
          <div className="bar"><i style={{ width: r.progress + '%' }} /></div>
          <input type="range" min={0} max={100} step={5} value={r.progress} onChange={e => setOkr(o.id, x => { const y = x.results.find(z => z.id === r.id); if (y) y.progress = Number(e.target.value) })} aria-label="Progress" />
          <button className="x" aria-label="Remove key result" onClick={() => setOkr(o.id, x => { x.results = x.results.filter(z => z.id !== r.id) })}>✕</button>
        </div>)}
        <button className="link" onClick={() => setOkr(o.id, x => { x.results.push({ id: uid(), text: '', progress: 0 }) })}>+ key result</button>
      </div>
    }) : <p className="empty">no objectives yet</p>}
  </Card></div>
}

function Meetings({ go }: { go: (p: string) => void }) {
  const d = useData()
  const [date, setDate] = useState(todayKey())
  const [time, setTime] = useState('')
  const today = todayKey()
  const meetings = d.events.filter(e => e.meeting).sort((a, b) => (a.date + (a.time || '')).localeCompare(b.date + (b.time || '')))
  const next = meetings.filter(m => m.date >= today), past = meetings.filter(m => m.date < today).reverse()
  const setEv = (id: string, patch: Partial<CalEvent>) => update(x => { const e = x.events.find(y => y.id === id); if (e) Object.assign(e, patch) })
  const soon = d.posts.filter(p => p.date && p.date >= today && daysUntil(p.date) <= 14).sort((a, b) => (a.date! + (a.time || '')).localeCompare(b.date! + (b.time || '')))
  const row = (m: CalEvent) => <div key={m.id} className="okr">
    <div className="row"><b className="grow">{m.title}</b><span className="pill">{niceDate(m.date)}{m.time ? ' ' + niceTime(m.time) : ''}</span>
      <button className="x" aria-label="Remove meeting" onClick={() => update(x => { x.events = x.events.filter(y => y.id !== m.id) })}>✕</button></div>
    <textarea className="field" style={{ width: '100%', marginTop: 6, minHeight: 60, resize: 'vertical', font: 'inherit' }} placeholder="agenda, notes, follow-ups…" defaultValue={m.notes || ''} onBlur={e => setEv(m.id, { notes: e.target.value })} aria-label="Notes" />
  </div>
  return <div className="grid">
    <Card className="s7" title="☕ meetings" extra={<small>they show on the calendar too</small>}>
      <AddLine placeholder="meeting with…" onAdd={title => update(x => { x.events.push({ id: uid(), title, date, time: time || undefined, kind: 'dev', meeting: true }) })}>
        <input className="field" type="date" value={date} onChange={e => setDate(e.target.value || today)} aria-label="Date" />
        <input className="field" type="time" value={time} onChange={e => setTime(e.target.value)} aria-label="Time" />
      </AddLine>
      {next.length ? next.map(row) : <p className="empty">no meetings coming up</p>}
      {past.length > 0 && <><div className="group-h">past meetings</div>{past.slice(0, 10).map(row)}</>}
    </Card>
    <Card className="s5" title="🗓️ content calendar" extra={<button className="link" onClick={() => go('social')}>social studio →</button>}>
      {soon.length ? soon.map(p => <div key={p.id} className="rel"><div className="count">{new Date(p.date + 'T12:00').getDate()}<small>{new Date(p.date + 'T12:00').toLocaleDateString(undefined, { weekday: 'short' }).toUpperCase()}</small></div>
        <div className="grow"><b>{p.title}</b><br /><span className="scope">{p.status}{p.platform ? ' · ' + p.platform : ''}{p.time ? ' · ' + niceTime(p.time) : ''}</span></div></div>)
        : <p className="empty">no posts dated in the next 2 weeks</p>}
    </Card>
  </div>
}
