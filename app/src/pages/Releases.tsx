import { useState } from 'react'
import { daysUntil, niceDate, uid, update, useData, type Release } from '../store'
import { Card, Page } from '../ui'
import { openRecord } from '../record'

export function Countdown({ r }: { r: Release }) {
  if (r.done) return <div className="count">✓<small>OUT</small></div>
  if (!r.date) return <div className="count">?<small>TBD</small></div>
  const n = daysUntil(r.date)
  return <div className="count">{n === 0 ? '🚀' : Math.abs(n)}<small>{n === 0 ? 'TODAY' : n < 0 ? 'DAYS LATE' : n === 1 ? 'DAY' : 'DAYS'}</small></div>
}

export const upcoming = (rs: Release[]) => rs.filter(r => !r.done).sort((a, b) => (a.date || '9999').localeCompare(b.date || '9999'))

/** Upcoming Releases: name, date, info, done, with a countdown. */
export default function Releases() {
  const d = useData()
  const [name, setName] = useState('')
  const [date, setDate] = useState('')
  const [info, setInfo] = useState('')
  const add = () => { if (name.trim()) { update(x => { x.releases.push({ id: uid(), name: name.trim(), date: date || undefined, info: info.trim(), done: false }) }); setName(''); setDate(''); setInfo('') } }
  const set = (id: string, fn: (r: Release) => void) => update(x => { const r = x.releases.find(y => y.id === id); if (r) fn(r) })
  const list = [...upcoming(d.releases), ...d.releases.filter(r => r.done).sort((a, b) => (b.date || '').localeCompare(a.date || ''))]
  return <Page title="🚀 Upcoming Releases" sub="countdowns to every drop">
    <div className="grid"><Card className="s12" title="releases">
      <div className="add">
        <input className="field" placeholder="what's dropping?" value={name} onChange={e => setName(e.target.value)} onKeyDown={e => e.key === 'Enter' && add()} />
        <input className="field" type="date" value={date} onChange={e => setDate(e.target.value)} aria-label="Date" />
        <input className="field" placeholder="info (platforms, notes…)" value={info} onChange={e => setInfo(e.target.value)} onKeyDown={e => e.key === 'Enter' && add()} />
        <button className="btn" onClick={add}>add</button>
      </div>
      {list.length ? list.map(r => <div key={r.id} className="rel" style={r.done ? { opacity: .6 } : undefined}>
        <Countdown r={r} />
        <div className="grow clicky" onClick={() => openRecord('releases', r.id)}><b>{r.name}</b><br /><span className="scope">{r.date ? niceDate(r.date) : 'no date yet'}{r.info && ' · ' + r.info}</span></div>
        <input className="field" type="date" value={r.date || ''} onChange={e => set(r.id, x => { x.date = e.target.value || undefined })} aria-label="Date" />
        <button className="btn ghost" onClick={() => set(r.id, x => { x.done = !x.done })}>{r.done ? 'not out yet' : 'mark released'}</button>
        <button className="x" aria-label="Remove" onClick={() => update(x => { x.releases = x.releases.filter(y => y.id !== r.id) })}>✕</button>
      </div>) : <p className="empty">no releases planned yet</p>}
    </Card></div>
  </Page>
}
