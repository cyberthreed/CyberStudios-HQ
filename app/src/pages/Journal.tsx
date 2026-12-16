import { useState } from 'react'
import { addDays, parseYmd, todayKey, update, useData, ymd } from '../store'
import { Card, Page } from '../ui'
import { MOODS, PROMPTS } from './Today'

/** Journal & Mood: a page a day with the prompt of the day, and a mood calendar. */
export default function Journal() {
  const d = useData()
  const today = todayKey()
  const [day, setDay] = useState(today)
  const [month, setMonth] = useState(() => { const t = new Date(); return new Date(t.getFullYear(), t.getMonth(), 1) })
  const [q, setQ] = useState('')
  const date = parseYmd(day)
  const mood = d.mood[day]
  const go = (n: number) => { const k = ymd(addDays(date, n)); if (k <= today) setDay(k) }
  const first = addDays(month, -((month.getDay() + 6) % 7))
  const cells = Array.from({ length: 42 }, (_, i) => addDays(first, i))
  const entries = Object.entries(d.journal).filter(([, t]) => t.trim()).sort((a, b) => b[0].localeCompare(a[0]))
  const found = q.trim() ? entries.filter(([, t]) => t.toLowerCase().includes(q.toLowerCase())) : entries.slice(0, 8)

  return <Page title="📓 Journal & Mood" sub={`${entries.length} entries`}>
    <div className="grid">
      <Card className="s8 journal" title={<span className="row"><button className="btn ghost" onClick={() => go(-1)} aria-label="Day before">‹</button>
        {day === today ? 'today' : date.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric', year: date.getFullYear() !== new Date().getFullYear() ? 'numeric' : undefined })}
        <button className="btn ghost" onClick={() => go(1)} disabled={day >= today} aria-label="Day after">›</button>{day !== today && <button className="link" onClick={() => setDay(today)}>today</button>}</span>}>
        <div className="moods" style={{ justifyContent: 'flex-start', gap: 10, marginBottom: 12 }}>{MOODS.map(m => <button key={m} className={mood === m ? 'on' : ''}
          onClick={() => update(x => { if (x.mood[day] === m) delete x.mood[day]; else x.mood[day] = m })}>{m}</button>)}</div>
        <p className="scope" style={{ margin: '0 0 8px' }}>prompt: <i>{PROMPTS[date.getDay()]}</i></p>
        <textarea key={day} defaultValue={d.journal[day] || ''} placeholder="dear diary…" aria-label="Journal entry"
          onBlur={e => update(x => { if (e.target.value.trim()) x.journal[day] = e.target.value; else delete x.journal[day] })} />
        <p className="scope">saves when you click away</p>
      </Card>

      <Card className="s4" title={<span className="row"><button className="btn ghost" onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() - 1, 1))} aria-label="Previous month">‹</button>
        {month.toLocaleDateString(undefined, { month: 'short', year: 'numeric' })}<button className="btn ghost" onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1))} aria-label="Next month">›</button></span>}>
        <div className="mcal">
          {['m', 't', 'w', 't', 'f', 's', 's'].map((w, i) => <div key={i} className="dow">{w}</div>)}
          {cells.map(c => { const k = ymd(c); return <button key={k} disabled={k > today} onClick={() => setDay(k)}
            className={[c.getMonth() !== month.getMonth() && 'other', k === today && 'today', k === day && 'sel'].filter(Boolean).join(' ')}>
            {d.mood[k] ? <span>{d.mood[k]}</span> : c.getDate()}{d.journal[k]?.trim() && <i className="dot" />}</button> })}
        </div>
        <div className="group-h">this month's moods</div>
        <div className="row">{MOODS.map(m => { const n = cells.filter(c => c.getMonth() === month.getMonth() && d.mood[ymd(c)] === m).length; return n ? <span key={m} className="pill">{m} {n}</span> : null })}</div>
      </Card>

      <Card className="s12" title="🔎 past entries" extra={<input className="field" style={{ marginLeft: 'auto' }} placeholder="search your journal…" value={q} onChange={e => setQ(e.target.value)} aria-label="Search" />}>
        {found.length ? found.map(([k, t]) => <button key={k} className="idea big" style={{ width: '100%', marginBottom: 8 }} onClick={() => { setDay(k); scrollTo({ top: 0, behavior: 'smooth' }) }}>
          <b>{d.mood[k] || '📓'} {parseYmd(k).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })}</b>
          <p>{t.length > 240 ? t.slice(0, 240) + '…' : t}</p></button>) : <p className="empty">{q ? 'nothing matches' : 'no entries yet'}</p>}
      </Card>
    </div>
  </Page>
}
