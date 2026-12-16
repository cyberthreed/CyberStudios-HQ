import { useState } from 'react'
import { addDays, daysUntil, niceDate, parseYmd, todayKey, update, useData, ymd, type CycleDay, type Data } from '../store'
import { Card, Page } from '../ui'

const FLOWS: NonNullable<CycleDay['flow']>[] = ['spotting', 'light', 'medium', 'heavy']
const SYMPTOMS = ['cramps', 'headache', 'bloating', 'tender', 'acne', 'tired', 'cravings', 'moody', 'back pain', 'nausea', 'cozy', 'energized']
const between = (a: string, b: string) => Math.round((parseYmd(b).getTime() - parseYmd(a).getTime()) / 86400000)

/** Cycle math: average length from your logged starts (or your setting), today's cycle day and the next period. */
export function cycleInfo(d: Data) {
  const starts = [...d.periods].sort()
  const gaps = starts.slice(1).map((s, i) => between(starts[i], s)).filter(g => g >= 15 && g <= 60).slice(-6)
  const length = gaps.length ? Math.round(gaps.reduce((a, b) => a + b, 0) / gaps.length) : d.cycleLength
  const last = starts[starts.length - 1]
  if (!last) return { length, last: undefined, day: undefined, next: undefined, starts }
  const day = between(last, todayKey()) + 1
  let next = ymd(addDays(parseYmd(last), length))
  while (next < todayKey()) next = ymd(addDays(parseYmd(next), length))
  return { length, last, day, next, starts }
}

/** Cycle: period tracking, cycle day, next period guess, symptoms and notes. Never leaves this computer. */
export default function Cycle() {
  const d = useData()
  const today = todayKey()
  const [sel, setSel] = useState(today)
  const [month, setMonth] = useState(() => { const t = new Date(); return new Date(t.getFullYear(), t.getMonth(), 1) })
  const info = cycleInfo(d)
  const inPeriod = (k: string) => info.starts.some(s => k >= s && between(s, k) < d.periodLength)
  const guessed = (k: string) => !!info.next && k >= info.next && between(info.next, k) < d.periodLength && k > today
  const log = d.cycle[sel] || { symptoms: [], note: '' }
  const setLog = (fn: (c: CycleDay) => void) => update(x => { const c = x.cycle[sel] || (x.cycle[sel] = { symptoms: [], note: '' }); fn(c); if (!c.flow && !c.symptoms.length && !c.note) delete x.cycle[sel] })
  const toggleStart = (k: string) => update(x => { x.periods = x.periods.includes(k) ? x.periods.filter(p => p !== k) : [...x.periods, k].sort() })
  const first = addDays(month, -((month.getDay() + 6) % 7))
  const cells = Array.from({ length: 42 }, (_, i) => addDays(first, i))

  return <Page title="🌙 Cycle" sub="private: only on this computer">
    <div className="grid">
      <Card className="s4" title="🌸 right now">
        <div className="stats">
          <div className="stat"><b>{info.day ? `day ${info.day}` : '—'}</b><small>cycle day</small></div>
          <div className="stat"><b>{info.next ? (daysUntil(info.next) === 0 ? 'today' : daysUntil(info.next) + ' days') : '—'}</b><small>next period {info.next ? '· ' + niceDate(info.next) : ''}</small></div>
          <div className="stat"><b>{info.length}</b><small>{info.starts.length > 1 ? 'your avg cycle' : 'cycle length'}</small></div>
        </div>
        <div className="row" style={{ marginTop: 12 }}>
          <button className="btn" onClick={() => toggleStart(today)}>{d.periods.includes(today) ? '↩ undo: period started today' : '🩸 my period started today'}</button>
        </div>
        {!info.last && <p className="scope">log when your period starts (here or by clicking a day) and HQ guesses the next one.</p>}
        <div className="group-h">settings</div>
        <div className="row">
          <label className="scope">usual cycle <input className="field" type="number" min={15} max={60} style={{ width: 64 }} value={d.cycleLength} onChange={e => update(x => { x.cycleLength = Math.min(60, Math.max(15, Number(e.target.value) || 28)) })} /> days</label>
          <label className="scope">period <input className="field" type="number" min={1} max={14} style={{ width: 56 }} value={d.periodLength} onChange={e => update(x => { x.periodLength = Math.min(14, Math.max(1, Number(e.target.value) || 5)) })} /> days</label>
        </div>
      </Card>

      <Card className="s8" title={<span className="row"><button className="btn ghost" onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() - 1, 1))} aria-label="Previous month">‹</button>
        {month.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}<button className="btn ghost" onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1))} aria-label="Next month">›</button></span>}
        extra={<small className="legend"><span style={{ ['--c' as string]: '#ff7aa8' }}>period</span><span style={{ ['--c' as string]: '#ff7aa866' }}>guess</span><span style={{ ['--c' as string]: 'var(--head)' }}>notes</span></small>}>
        <div className="mcal">
          {['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'].map(w => <div key={w} className="dow">{w}</div>)}
          {cells.map(c => { const k = ymd(c), l = d.cycle[k]; return <button key={k} onClick={() => setSel(k)} title={d.periods.includes(k) ? 'period started' : undefined}
            className={[c.getMonth() !== month.getMonth() && 'other', k === today && 'today', inPeriod(k) && 'period', !inPeriod(k) && guessed(k) && 'guess', k === sel && 'sel'].filter(Boolean).join(' ')}>
            {c.getDate()}{d.periods.includes(k) && <small>🩸</small>}{l && (l.symptoms.length || l.note || l.flow) && <i className="dot" />}</button> })}
        </div>
      </Card>

      <Card className="s12" title={`📝 ${sel === today ? 'today' : parseYmd(sel).toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })}`}
        extra={<button className="link" onClick={() => toggleStart(sel)}>{d.periods.includes(sel) ? 'not a period start' : 'period started this day'}</button>}>
        <div className="group-h" style={{ marginTop: 0 }}>flow</div>
        <div className="chips">{FLOWS.map(f => <button key={f} className={log.flow === f ? 'on' : ''} onClick={() => setLog(c => { c.flow = c.flow === f ? undefined : f })}>{f}</button>)}</div>
        <div className="group-h">how you feel</div>
        <div className="chips">{SYMPTOMS.map(s => <button key={s} className={log.symptoms.includes(s) ? 'on' : ''} onClick={() => setLog(c => { c.symptoms = c.symptoms.includes(s) ? c.symptoms.filter(x => x !== s) : [...c.symptoms, s] })}>{s}</button>)}</div>
        <div className="group-h">notes</div>
        <textarea className="field" key={sel} style={{ width: '100%', minHeight: 70, resize: 'vertical', font: 'inherit' }} defaultValue={log.note} placeholder="anything to remember…" onBlur={e => setLog(c => { c.note = e.target.value })} aria-label="Notes" />
      </Card>
    </div>
  </Page>
}
