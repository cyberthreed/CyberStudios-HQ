import { useState } from 'react'
import { money, rows, todayKey, uid, update, useData, type Book, type Budget, type Money as Entry } from '../store'
import { Card, Page, Sheet, Tabs, useTab, type Col } from '../ui'

const BOOKS: [Book, string][] = [['personal', '🏠 personal'], ['studio', '🎨 studio'], ['hustle', '💅 side hustles']]
const monthOf = (s: string) => s.slice(0, 7)
const niceMonth = (m: string) => new Date(m + '-15T12:00').toLocaleDateString(undefined, { month: 'long', year: 'numeric' })
const shiftMonth = (m: string, n: number) => { const t = new Date(m + '-15T12:00'); t.setMonth(t.getMonth() + n); return t.toISOString().slice(0, 7) }

/** Money: personal budget, studio money and side-hustle income, month by month. Only on this computer. */
export default function Money() {
  const d = useData()
  const [book, setBook] = useTab<Book>('money', 'personal')
  const [month, setMonth] = useState(monthOf(todayKey()))
  const cur = d.currency
  const inBook = d.money.filter(m => m.book === book)
  const list = inBook.filter(m => monthOf(m.date) === month).sort((a, b) => b.date.localeCompare(a.date))
  const sum = (l: Entry[], out: boolean) => l.filter(m => m.out === out).reduce((n, m) => n + m.amount, 0)
  const inc = sum(list, false), spent = sum(list, true)
  const cats = [...new Set(d.money.map(m => m.category).filter(Boolean))].sort()
  const byCat = Object.entries(list.filter(m => m.out).reduce<Record<string, number>>((o, m) => { o[m.category || 'other'] = (o[m.category || 'other'] || 0) + m.amount; return o }, {})).sort((a, b) => b[1] - a[1])
  const months = Array.from({ length: 6 }, (_, i) => shiftMonth(month, i - 5))
  const trend = months.map(m => ({ m, in: sum(inBook.filter(x => monthOf(x.date) === m), false), out: sum(inBook.filter(x => monthOf(x.date) === m), true) }))
  const top = Math.max(1, ...trend.map(t => Math.max(t.in, t.out)))

  return <Page title="💸 Money" sub="only on this computer, never uploaded"
    right={<div className="row"><Tabs tabs={BOOKS} value={book} set={setBook} />
      <label className="scope">currency <input className="field" style={{ width: 52, textAlign: 'center' }} defaultValue={cur} onBlur={e => update(x => { x.currency = e.target.value.trim() || '$' })} /></label></div>}>
    <div className="grid">
      <Card className="s12" title={<span className="row"><button className="btn ghost" onClick={() => setMonth(shiftMonth(month, -1))} aria-label="Previous month">‹</button>{niceMonth(month)}
        <button className="btn ghost" onClick={() => setMonth(shiftMonth(month, 1))} aria-label="Next month">›</button>{month !== monthOf(todayKey()) && <button className="link" onClick={() => setMonth(monthOf(todayKey()))}>this month</button>}</span>}>
        <div className="stats">
          <div className="stat"><b>{money(inc, cur)}</b><small>{book === 'hustle' ? 'hustle income' : 'money in'}</small></div>
          <div className="stat"><b>{money(spent, cur)}</b><small>money out</small></div>
          <div className="stat"><b style={{ color: inc - spent < 0 ? '#ff5f8f' : undefined }}>{money(inc - spent, cur)}</b><small>{inc - spent < 0 ? 'over' : 'left over'}</small></div>
        </div>
      </Card>

      <Card className="s7" title="✍️ add money in or out"><AddMoney book={book} cats={cats} month={month} />
        <Sheet<Entry> rows={list} cols={[{ key: 'date', label: 'date', type: 'date' }, { key: 'out', label: 'type', type: 'select', options: [['true', 'out'], ['false', 'in']] },
          { key: 'amount', label: `amount (${cur})`, type: 'number', width: 110 }, { key: 'category', label: 'category' }, { key: 'note', label: 'note', width: '30%' }] as Col<Entry>[]}
          rowClass={m => m.out ? '' : 'good'}
          onSet={(id, p) => rows.set('money', id, 'out' in p ? { out: String(p.out) === 'true' } : p)} onRemove={id => rows.remove('money', id)} empty={`nothing in ${niceMonth(month)} yet`} />
      </Card>

      <div className="s5" style={{ display: 'grid', gap: 16, alignContent: 'start' }}>
        {book === 'personal' ? <Budgets month={month} spentBy={Object.fromEntries(byCat)} /> :
          <Card title="🧁 where it went">{byCat.length ? byCat.map(([c, n]) => <div key={c} className="hbar"><span>{c}</span><div className="bar"><i style={{ width: (n / byCat[0][1]) * 100 + '%' }} /></div><em>{money(n, cur)}</em></div>)
            : <p className="empty">no spending this month</p>}</Card>}
        <Card title={book === 'hustle' ? '💅 side-hustle income, last 6 months' : '📈 last 6 months'}>
          <div className="cols">{trend.map(t => <div key={t.m} title={`in ${money(t.in, cur)} · out ${money(t.out, cur)}`}>
            <span>{book === 'hustle' ? money(t.in, cur) : ''}</span>
            <div style={{ display: 'flex', gap: 3, alignItems: 'flex-end', height: '100%', width: '100%', justifyContent: 'center' }}>
              <i style={{ height: (t.in / top) * 100 + '%' }} />{book !== 'hustle' && <i style={{ height: (t.out / top) * 100 + '%', background: 'var(--accent2)' }} />}</div>
            <span>{new Date(t.m + '-15T12:00').toLocaleDateString(undefined, { month: 'short' })}</span></div>)}</div>
          {book !== 'hustle' && <p className="legend" style={{ marginTop: 8 }}><span style={{ ['--c' as string]: 'var(--accent)' }}>in</span><span style={{ ['--c' as string]: 'var(--accent2)' }}>out</span></p>}
        </Card>
      </div>
    </div>
  </Page>
}

function AddMoney({ book, cats, month }: { book: Book; cats: string[]; month: string }) {
  const [amount, setAmount] = useState('')
  const [out, setOut] = useState(book === 'personal')
  const [category, setCategory] = useState('')
  const [note, setNote] = useState('')
  const [date, setDate] = useState(todayKey())
  const add = () => {
    const n = Number(amount)
    if (!n) return
    rows.add('money', { id: uid(), date: monthOf(date) === month || month === monthOf(todayKey()) ? date : month + '-01', amount: Math.abs(n), out, book, category: category.trim(), note: note.trim() })
    setAmount(''); setNote('')
  }
  return <div className="add">
    <div className="seg"><button className={out ? 'on' : ''} onClick={() => setOut(true)}>− out</button><button className={!out ? 'on' : ''} onClick={() => setOut(false)}>+ in</button></div>
    <input className="field" style={{ width: 110, flex: 'none' }} type="number" step="any" placeholder="amount" value={amount} onChange={e => setAmount(e.target.value)} onKeyDown={e => e.key === 'Enter' && add()} aria-label="Amount" />
    <input className="field" style={{ width: 140, flex: 'none' }} list="money-cats" placeholder="category" value={category} onChange={e => setCategory(e.target.value)} aria-label="Category" />
    <datalist id="money-cats">{cats.map(c => <option key={c} value={c} />)}</datalist>
    <input className="field" placeholder="note" value={note} onChange={e => setNote(e.target.value)} onKeyDown={e => e.key === 'Enter' && add()} aria-label="Note" />
    <input className="field" style={{ flex: 'none' }} type="date" value={date} onChange={e => setDate(e.target.value || todayKey())} aria-label="Date" />
    <button className="btn" onClick={add}>add</button>
  </div>
}

function Budgets({ month, spentBy }: { month: string; spentBy: Record<string, number> }) {
  const d = useData()
  const total = d.budgets.reduce((n, b) => n + b.amount, 0)
  const spent = d.budgets.reduce((n, b) => n + (spentBy[b.category] || 0), 0)
  return <Card title="🐷 monthly budget" extra={<small>{money(spent, d.currency)} of {money(total, d.currency)} in {niceMonth(month).split(' ')[0]}</small>}>
    {d.budgets.map(b => { const s = spentBy[b.category] || 0; return <div key={b.id} className="hbar"><span>{b.category}</span>
      <div className="bar"><i className={s > b.amount ? 'over' : ''} style={{ width: Math.min(100, b.amount ? (s / b.amount) * 100 : 0) + '%' }} /></div><em>{money(s, d.currency)} / {money(b.amount, d.currency)}</em></div> })}
    <div className="group-h">edit budget</div>
    <Sheet<Budget> rows={d.budgets} cols={[{ key: 'category', label: 'category', placeholder: 'food, rent, fun…' }, { key: 'amount', label: 'per month', type: 'number', width: 110 }]}
      onSet={(id, p) => rows.set('budgets', id, p)} onRemove={id => rows.remove('budgets', id)} empty="no budget yet. Categories match the ones you type when adding money." />
    <button className="link" onClick={() => rows.add('budgets', { id: uid(), category: '', amount: 0 }, false)}>+ category</button>
  </Card>
}
