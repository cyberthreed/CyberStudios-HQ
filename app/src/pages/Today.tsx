import { useEffect, useRef, useState } from 'react'
import { daysUntil, native, todayKey, update, useData } from '../store'
import { Card, Stars, TaskRow } from '../ui'
import { Legend, WeekStrip } from './Calendar'
import { DumpBox } from './Dump'
import { Countdown, upcoming } from './Releases'
import { RoutineRow, WaterCard } from './Routines'
import { byUrgency } from './Tasks'

export const MOODS = ['😴', '😔', '😐', '🥰', '✨']
export const PROMPTS = ['what made today feel like yours?', 'one tiny win from today:', 'what are you looking forward to?', 'what would make tomorrow easier?',
  'who made you smile lately?', 'what did you create today, even something small?', 'what can you let go of tonight?']

/** The home page: everything that matters today, on one screen. */
export default function Today({ go, onToast }: { go: (p: string) => void; onToast: (s: string) => void }) {
  const d = useData()
  const today = todayKey()
  const tasks = d.tasks.filter(t => (t.due && daysUntil(t.due) <= 0 && (!t.done || t.due === today)) || (t.done && t.created === today && !t.due)).sort(byUrgency)
  const doneToday = tasks.filter(t => t.done).length
  const someday = d.tasks.filter(t => !t.done && !t.due).sort(byUrgency).slice(0, Math.max(0, 6 - tasks.length))
  const rel = upcoming(d.releases).slice(0, 3)
  const ideas = [...d.ideas].filter(i => i.status !== 'discontinued' && i.status !== 'completed').sort((a, b) => Number(b.featured) - Number(a.featured) || b.stars - a.stars).slice(0, 3)
  const mood = d.mood[today]

  return <div className="grid">
    <div className="s7"><DumpBox onToast={onToast} /></div>

    <Card className="s5" title="🧷 today's tasks" extra={<><small>{doneToday} of {tasks.length} done</small><button className="link" onClick={() => go('tasks')}>all →</button></>}>
      {tasks.map(t => <TaskRow key={t.id} t={t} />)}
      {someday.length > 0 && <>{tasks.length > 0 && <div className="group-h">no date yet</div>}{someday.map(t => <TaskRow key={t.id} t={t} />)}</>}
      {!tasks.length && !someday.length && <p className="empty">nothing due today ♡ dump some thoughts to fill this up</p>}
    </Card>

    <div className="s4"><WaterCard /></div>

    <Card className="s4" title="🌸 routines" extra={<button className="link" onClick={() => go('routines')}>edit →</button>}>
      {d.routines.length ? d.routines.slice(0, 5).map(r => <RoutineRow key={r.id} r={r} />) : <p className="empty">no habits yet: <button className="link" onClick={() => go('routines')}>add one</button></p>}
    </Card>

    <Card className="s4" title="🚀 upcoming releases" extra={<button className="link" onClick={() => go('releases')}>all →</button>}>
      {rel.length ? rel.map(r => <div key={r.id} className="rel"><Countdown r={r} /><div><b>{r.name}</b><br /><span className="scope">{r.info}</span></div></div>)
        : <p className="empty">nothing scheduled: <button className="link" onClick={() => go('releases')}>add a release</button></p>}
    </Card>

    <Card className="s12" title="🗓️ this week" extra={<><small><Legend /></small><button className="link" onClick={() => go('calendar')}>calendar →</button></>}>
      <WeekStrip d={d} onPick={() => go('calendar')} />
    </Card>

    <Card className="s5" title="💡 idea bank" extra={<button className="link" onClick={() => go('ideas')}>all →</button>}>
      {ideas.length ? <div className="ideas" style={{ gridTemplateColumns: 'repeat(3, minmax(0, 1fr))' }}>{ideas.map(i => <button key={i.id} className="idea" onClick={() => go('ideas')}>
        <b>{i.name}</b><Stars n={i.stars} /><br /><small>{i.tag} · {i.status}</small></button>)}</div>
        : <p className="empty">start your idea bank with “idea: …” in the brain dump</p>}
    </Card>

    <Card className="s4" title="📓 mood today">
      <div className="moods">{MOODS.map(m => <button key={m} className={mood === m ? 'on' : ''} onClick={() => update(x => { if (x.mood[today] === m) delete x.mood[today]; else x.mood[today] = m })}>{m}</button>)}</div>
      <p className="scope" style={{ margin: '10px 0 0' }}>journal prompt: <i>{PROMPTS[new Date().getDay()]}</i> <button className="link" onClick={() => go('journal')}>write →</button></p>
    </Card>

    <Card className="s3" title="🛒 groceries" extra={<button className="link" onClick={() => go('food')}>list →</button>}>
      {d.groceries.filter(g => !g.done).slice(0, 5).map(g => <div key={g.id} className="task">
        <button className="box" aria-label="Got it" onClick={() => update(x => { const y = x.groceries.find(z => z.id === g.id); if (y) y.done = true })} /><span className="t-title">{g.name}</span></div>)}
      {!d.groceries.some(g => !g.done) && <p className="empty">all stocked up</p>}
    </Card>

    <div className="s12"><FocusCard tasks={d.tasks.filter(t => !t.done).sort(byUrgency).map(t => t.title)} /></div>
  </div>
}

const KITTY = { idle: '  /\\_/\\\n ( o.o )\n  > ^ <   ready when you are', work: '  /\\_/\\\n ( -.- ) zzz\n  > ^ <   kitty is focusing too', break: '  /\\_/\\\n ( ^.^ ) ♡\n  > ^ <   stretch break!' }

/** A pomodoro timer with a little pixel cat keeping you company. 25 minutes of focus, then a 5 minute break. */
export function FocusCard({ tasks }: { tasks: string[] }) {
  const [mode, setMode] = useState<'work' | 'break'>('work')
  const [left, setLeft] = useState(25 * 60)
  const [running, setRunning] = useState(false)
  const [on, setOn] = useState('')
  const end = useRef(0)
  useEffect(() => {
    if (!running) return
    end.current = Date.now() + left * 1000
    const t = window.setInterval(() => {
      const s = Math.max(0, Math.round((end.current - Date.now()) / 1000))
      setLeft(s)
      if (s === 0) {
        setRunning(false)
        const next = mode === 'work' ? 'break' : 'work'
        void native?.notify(mode === 'work' ? 'focus done ✨' : 'break over', mode === 'work' ? 'take 5, cutie. stretch and drink some water 💧' : 'ready for another round?')
        setMode(next); setLeft(next === 'work' ? 25 * 60 : 5 * 60)
      }
    }, 500)
    return () => window.clearInterval(t)
  }, [running]) // eslint-disable-line react-hooks/exhaustive-deps
  const mm = String(Math.floor(left / 60)).padStart(2, '0'), ss = String(left % 60).padStart(2, '0')
  return <Card title="⏱️ focus" extra={<small>{mode === 'work' ? '25 min focus' : '5 min break'}</small>}>
    <div className="focus">
      <div className="timer">{mm}:{ss}</div>
      <button className="btn" onClick={() => setRunning(r => !r)}>{running ? '❚❚ pause' : '▶ start'}</button>
      <button className="btn ghost" onClick={() => { setRunning(false); setLeft(mode === 'work' ? 25 * 60 : 5 * 60) }}>reset</button>
      <select className="field" value={on} onChange={e => setOn(e.target.value)} aria-label="Working on" style={{ maxWidth: 260 }}>
        <option value="">working on…</option>{tasks.slice(0, 20).map(t => <option key={t}>{t}</option>)}
      </select>
      <div className="kitty">{running ? (mode === 'work' ? KITTY.work : KITTY.break) : KITTY.idle}</div>
    </div>
  </Card>
}
