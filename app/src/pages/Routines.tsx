import { useState } from 'react'
import { addDays, streak, todayKey, uid, update, useData, ymd, type Routine } from '../store'
import { Card, Page } from '../ui'
import { Groceries } from './Dump'

export const toggleToday = (r: Routine) => update(x => {
  const y = x.routines.find(z => z.id === r.id)
  if (!y) return
  const t = todayKey()
  y.log = y.log.includes(t) ? y.log.filter(l => l !== t) : [...y.log, t]
})

/** One routine line: tap the emoji to tick today; the bar shows the last 7 days. */
export function RoutineRow({ r }: { r: Routine }) {
  const done = r.log.includes(todayKey())
  const week = [0, 1, 2, 3, 4, 5, 6].filter(i => r.log.includes(ymd(addDays(new Date(), -i)))).length
  return <div className="routine">
    <button className={'em' + (done ? ' done' : '')} onClick={() => toggleToday(r)} title={done ? 'Done today! Click to undo' : 'Mark done today'}>{r.emoji}</button>
    <div className="grow"><div>{r.name}</div><div className="bar"><i style={{ width: (week / 7) * 100 + '%' }} /></div></div>
    <span className="streak">🔥 {streak(r)}</span>
  </div>
}

export default function Routines() {
  const d = useData()
  const [name, setName] = useState('')
  const [emoji, setEmoji] = useState('🌸')
  const add = () => { if (name.trim()) { update(x => { x.routines.push({ id: uid(), emoji: emoji || '🌸', name: name.trim(), log: [] }) }); setName('') } }
  const days = Array.from({ length: 28 }, (_, i) => ymd(addDays(new Date(), i - 27)))
  return <Page title="🌸 Routines & Habits" sub="little things, every day">
    <div className="grid">
      <Card className="s5" title="today" extra={<small>{d.routines.filter(r => r.log.includes(todayKey())).length} of {d.routines.length} done</small>}>
        <div className="add">
          <input className="field" style={{ width: 52, flex: 'none', textAlign: 'center' }} value={emoji} onChange={e => setEmoji(e.target.value)} aria-label="Emoji" />
          <input className="field" placeholder="new habit… (supplements, read 20 pages…)" value={name} onChange={e => setName(e.target.value)} onKeyDown={e => e.key === 'Enter' && add()} />
          <button className="btn" onClick={add}>add</button>
        </div>
        {d.routines.length ? d.routines.map(r => <RoutineRow key={r.id} r={r} />) : <p className="empty">add your first habit ♡</p>}
      </Card>
      <Card className="s7" title="last 4 weeks">
        {d.routines.map(r => <div key={r.id} className="routine">
          <span className="em">{r.emoji}</span>
          <div className="grow"><div>{r.name}</div>
            <div className="heat">{days.map(day => <i key={day} className={r.log.includes(day) ? 'on' : ''} title={day} />)}</div></div>
          <span className="scope">best {best(r)}</span>
          <button className="x" aria-label="Remove habit" onClick={() => { if (confirm(`Remove “${r.name}” and its history?`)) update(x => { x.routines = x.routines.filter(y => y.id !== r.id) }) }}>✕</button>
        </div>)}
        {!d.routines.length && <p className="empty">your streaks show up here</p>}
      </Card>
    </div>
  </Page>
}

function best(r: Routine) {
  const days = [...new Set(r.log)].sort()
  let top = 0, run = 0, prev = ''
  for (const day of days) { run = prev && ymd(addDays(new Date(prev + 'T12:00'), 1)) === day ? run + 1 : 1; top = Math.max(top, run); prev = day }
  return top
}

export function WaterCard() {
  const d = useData()
  const n = d.water[todayKey()] || 0
  const set = (v: number) => update(x => { x.water[todayKey()] = Math.max(0, v) })
  return <Card title="💧 water" extra={<small>goal {d.waterGoal} glasses</small>}>
    <div className="water">
      <div className="glass-cup"><i style={{ height: Math.min(100, (n / d.waterGoal) * 100) + '%' }} /></div>
      <div><big>{n}</big> <span className="scope">of {d.waterGoal} glasses{n >= d.waterGoal ? ' 🎉' : ''}</span>
        <div className="dots">{Array.from({ length: d.waterGoal }, (_, i) => <button key={i} className={i < n ? 'on' : ''} aria-label={`${i + 1} glasses`} onClick={() => set(i + 1 === n ? i : i + 1)} />)}</div>
        <div className="row"><button className="btn" onClick={() => set(n + 1)}>+ glass</button>{n > 0 && <button className="btn ghost" onClick={() => set(n - 1)}>−</button>}</div>
      </div>
    </div>
  </Card>
}

export function FoodWater() {
  const d = useData()
  const days = Array.from({ length: 7 }, (_, i) => ymd(addDays(new Date(), i - 6)))
  return <Page title="💧 Food & Water" sub="hydrate, little cutie">
    <div className="grid">
      <div className="s5"><WaterCard /></div>
      <Card className="s7" title="this week's water" extra={<label className="scope" style={{ marginLeft: 'auto' }}>daily goal <input className="field" type="number" min={1} max={20} style={{ width: 64 }} value={d.waterGoal}
        onChange={e => update(x => { x.waterGoal = Math.min(20, Math.max(1, Number(e.target.value) || 8)) })} /></label>}>
        <div className="week">{days.map(day => { const v = d.water[day] || 0; return <div key={day} className={'day' + (day === todayKey() ? ' today' : '')} style={{ minHeight: 90 }}>
          <b>{new Date(day + 'T12:00').toLocaleDateString(undefined, { weekday: 'short' })}<span>{v}</span></b>
          <div className="bar"><i style={{ width: Math.min(100, (v / d.waterGoal) * 100) + '%' }} /></div>
        </div> })}</div>
      </Card>
      <Card className="s12" title="🛒 groceries"><Groceries /></Card>
    </div>
  </Page>
}
