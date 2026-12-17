import { useState } from 'react'
import { addDays, niceTime, parseYmd, todayKey, uid, update, useData, ymd, type Data, type Kind } from '../store'
import { Card, Page } from '../ui'
import { openRecord } from '../record'

/** Everything that lands on a day: events, tasks with a due date, releases and scheduled posts. */
export type DayItem = { id: string; title: string; kind: Kind | 'task'; time?: string; done?: boolean; from: 'event' | 'task' | 'release' | 'post' | 'blog' }
export function itemsOn(d: Data, date: string): DayItem[] {
  const out: DayItem[] = [
    ...d.events.filter(e => e.date === date).map(e => ({ id: e.id, title: e.title, kind: e.kind, time: e.time, from: 'event' as const })),
    ...d.releases.filter(r => r.date === date).map(r => ({ id: r.id, title: r.name, kind: 'release' as const, done: r.done, from: 'release' as const })),
    ...d.posts.filter(p => p.date === date).map(p => ({ id: p.id, title: p.title, kind: 'social' as const, time: p.time, done: p.status === 'Published', from: 'post' as const })),
    ...d.blog.filter(p => p.date === date).map(p => ({ id: p.id, title: '✍️ ' + p.title, kind: 'social' as const, done: p.status === 'Published', from: 'blog' as const })),
    ...d.tasks.filter(t => t.due === date).map(t => ({ id: t.id, title: t.title, kind: 'task' as const, time: t.time, done: t.done, from: 'task' as const })),
  ]
  return out.sort((a, b) => (a.time || '99').localeCompare(b.time || '99'))
}

export const KINDS: { k: Kind | 'task'; label: string; c: string }[] = [
  { k: 'personal', label: 'personal', c: '#ff8fc8' }, { k: 'release', label: 'releases', c: '#c7a3ff' },
  { k: 'dev', label: 'development', c: '#6fb7ff' }, { k: 'social', label: 'social', c: '#f3b04f' }, { k: 'task', label: 'tasks', c: '#9a8bb8' }]
export const Legend = () => <div className="legend">{KINDS.map(k => <span key={k.k} style={{ ['--c' as string]: k.c }}>{k.label}</span>)}</div>

const startOfWeek = (d: Date) => addDays(d, -((d.getDay() + 6) % 7)) // weeks start Monday

export function DayBox({ date, d, onPick, month }: { date: Date; d: Data; onPick?: (s: string) => void; month?: number }) {
  const key = ymd(date)
  const items = itemsOn(d, key)
  const shown = month === undefined ? items : items.slice(0, 3)
  return <button className={'day' + (key === todayKey() ? ' today' : '') + (month !== undefined && date.getMonth() !== month ? ' other' : '')} onClick={() => onPick?.(key)}>
    <b>{month === undefined ? date.toLocaleDateString(undefined, { weekday: 'short' }) : ''}<span>{date.getDate()}</span></b>
    {shown.map(i => <span key={i.from + i.id} className={'ev ' + i.kind + (i.done ? ' done' : '')} title={i.title}>{i.time ? niceTime(i.time) + ' ' : ''}{i.title}</span>)}
    {shown.length < items.length && <span className="scope">+{items.length - shown.length} more</span>}
  </button>
}

export function WeekStrip({ d, onPick }: { d: Data; onPick?: (s: string) => void }) {
  const start = startOfWeek(new Date())
  return <div className="week">{[0, 1, 2, 3, 4, 5, 6].map(i => <DayBox key={i} date={addDays(start, i)} d={d} onPick={onPick} />)}</div>
}

export default function Calendar() {
  const d = useData()
  const [view, setView] = useState<'week' | 'month'>('month')
  const [anchor, setAnchor] = useState(() => new Date())
  const [picked, setPicked] = useState(todayKey())
  const [title, setTitle] = useState('')
  const [time, setTime] = useState('')
  const [kind, setKind] = useState<Kind>('personal')

  const move = (n: number) => setAnchor(a => view === 'week' ? addDays(a, 7 * n) : new Date(a.getFullYear(), a.getMonth() + n, 1))
  const weekStart = startOfWeek(anchor)
  const monthStart = startOfWeek(new Date(anchor.getFullYear(), anchor.getMonth(), 1))
  const days = view === 'week' ? 7 : 42
  const first = view === 'week' ? weekStart : monthStart
  const label = view === 'week'
    ? `${weekStart.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })} – ${addDays(weekStart, 6).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}`
    : anchor.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })

  const add = () => {
    if (!title.trim()) return
    update(x => { x.events.push({ id: uid(), title: title.trim(), date: picked, time: time || undefined, kind }) })
    setTitle(''); setTime('')
  }
  const items = itemsOn(d, picked)
  const remove = (i: DayItem) => update(x => {
    if (i.from === 'event') x.events = x.events.filter(e => e.id !== i.id)
    if (i.from === 'task') { const t = x.tasks.find(t => t.id === i.id); if (t) t.due = undefined }
    if (i.from === 'post') { const p = x.posts.find(p => p.id === i.id); if (p) p.date = undefined }
    if (i.from === 'blog') { const p = x.blog.find(p => p.id === i.id); if (p) p.date = undefined }
    if (i.from === 'release') { const r = x.releases.find(r => r.id === i.id); if (r) r.date = undefined }
  })

  return <Page title="🗓️ Week & Calendar" sub="personal · releases · development · social, all in one place"
    right={<div className="row">
      <div className="seg"><button className={view === 'week' ? 'on' : ''} onClick={() => setView('week')}>week</button><button className={view === 'month' ? 'on' : ''} onClick={() => setView('month')}>month</button></div>
      <button className="btn ghost" onClick={() => move(-1)} aria-label="Back">◀</button>
      <button className="btn ghost" onClick={() => { setAnchor(new Date()); setPicked(todayKey()) }}>today</button>
      <button className="btn ghost" onClick={() => move(1)} aria-label="Forward">▶</button>
    </div>}>
    <div className="grid">
      <Card className="s8" title={label} extra={<small><Legend /></small>}>
        <div className={'week' + (view === 'month' ? ' month' : '')}>
          {view === 'month' && ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'].map(n => <b key={n} className="scope" style={{ textAlign: 'center' }}>{n}</b>)}
          {Array.from({ length: days }, (_, i) => <DayBox key={i} date={addDays(first, i)} d={d} onPick={setPicked} month={view === 'month' ? anchor.getMonth() : undefined} />)}
        </div>
      </Card>
      <Card className="s4" title={parseYmd(picked).toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })}>
        <div className="add">
          <input className="field" placeholder="add something…" value={title} onChange={e => setTitle(e.target.value)} onKeyDown={e => e.key === 'Enter' && add()} />
          <input className="field" type="time" value={time} onChange={e => setTime(e.target.value)} aria-label="Time" />
          <select className="field" value={kind} onChange={e => setKind(e.target.value as Kind)} aria-label="Kind">
            <option value="personal">personal</option><option value="release">release</option><option value="dev">development</option><option value="social">social</option>
          </select>
          <button className="btn" onClick={add}>add</button>
        </div>
        {items.length ? items.map(i => <div key={i.from + i.id} className="task">
          <span className={'ev ' + i.kind} style={{ width: 10, height: 10, padding: 0, margin: 0, flex: 'none' }} />
          <span className="t-title clicky" onClick={() => openRecord(({ event: 'events', task: 'tasks', release: 'releases', post: 'posts', blog: 'blog' } as const)[i.from], i.id)}>{i.title}</span>
          <span className="due">{niceTime(i.time)}{i.from !== 'event' && ' · ' + i.from}</span>
          <button className="x" title={i.from === 'event' ? 'Remove' : 'Take off the calendar'} onClick={() => remove(i)}>✕</button>
        </div>) : <p className="empty">nothing planned ♡</p>}
      </Card>
    </div>
  </Page>
}
