import { useEffect, useState } from 'react'
import { fileSorted } from './file'
import { sortDump } from './sort'
import { daysUntil, native, niceTime, todayKey, update, useData, useMinute } from './store'
import Calendar from './pages/Calendar'
import Dump from './pages/Dump'
import Goals from './pages/Goals'
import Ideas from './pages/Ideas'
import Releases from './pages/Releases'
import Routines, { FoodWater } from './pages/Routines'
import Settings, { ThemePicker } from './pages/Settings'
import ThemeStudio, { stickerStyle } from './pages/ThemeStudio'
import { applyTheme, copyTheme, findTheme, type ThemeDef } from './themes'
import { imageUrl, useImages } from './images'
import Tasks from './pages/Tasks'
import Today, { FocusCard } from './pages/Today'
import Projects from './pages/Projects'
import Dev from './pages/Dev'
import Social from './pages/Social'
import Blog from './pages/Blog'
import Shop from './pages/Shop'
import Money from './pages/Money'
import Cycle from './pages/Cycle'
import Books from './pages/Books'
import Journal from './pages/Journal'
import Notes from './pages/Notes'
import { Card, Page } from './ui'
import { closeRecord, RecordPage, SPECS, useOpenRecord } from './record'

type NavItem = { id: string; emoji: string; label: string; soon?: string[] }
const NAV: (NavItem | string)[] = [
  { id: 'today', emoji: '🏠', label: 'Today' },
  { id: 'dump', emoji: '💭', label: 'Brain Dump' },
  { id: 'tasks', emoji: '🧷', label: 'Tasks' },
  { id: 'calendar', emoji: '🗓️', label: 'Week & Calendar' },
  { id: 'goals', emoji: '🎯', label: 'Goals' },
  'studio',
  { id: 'projects', emoji: '🍨', label: 'Projects' },
  { id: 'dev', emoji: '🐛', label: 'Features, Bugs & Sprints' },
  { id: 'releases', emoji: '🚀', label: 'Upcoming Releases' },
  { id: 'ideas', emoji: '💡', label: 'Idea Bank' },
  { id: 'social', emoji: '💌', label: 'Social Studio' },
  { id: 'blog', emoji: '✍️', label: 'Blog & Newsletter' },
  { id: 'shop', emoji: '🍓', label: 'Shop & Products' },
  { id: 'money', emoji: '💸', label: 'Money' },
  'me',
  { id: 'routines', emoji: '🌸', label: 'Routines & Habits' },
  { id: 'food', emoji: '💧', label: 'Food & Water' },
  { id: 'cycle', emoji: '🌙', label: 'Cycle' },
  { id: 'books', emoji: '📖', label: 'Books' },
  { id: 'journal', emoji: '📓', label: 'Journal & Mood' },
  { id: 'notes', emoji: '📝', label: 'Notes' },
  { id: 'focus', emoji: '⏱️', label: 'Focus' },
  'hq',
  { id: 'settings', emoji: '⚙️', label: 'Settings & Themes' },
  { id: 'studio', emoji: '🖌️', label: 'Theme Studio' },
]
const items = NAV.filter((n): n is NavItem => typeof n !== 'string')

const greeting = () => { const h = new Date().getHours(); return h < 5 ? 'up late' : h < 12 ? 'good morning' : h < 17 ? 'good afternoon' : 'good evening' }

export default function App() {
  const d = useData()
  const [page, setPage] = useState(() => { try { return sessionStorage.getItem('hq-page') || 'today' } catch { return 'today' } })
  const [toast, setToast] = useState('')
  const [quick, setQuick] = useState('')
  const rec = useOpenRecord()
  const go = (p: string) => { closeRecord(); setPage(p); try { sessionStorage.setItem('hq-page', p) } catch { /* fine */ } }

  const [draft, setDraft] = useState<ThemeDef | null>(null)
  const imgV = useImages()
  const worn = page === 'studio' && draft ? draft : findTheme(d.theme, d.customThemes)
  useEffect(() => applyTheme(worn), [worn, imgV])
  useEffect(() => { document.title = d.hqName || 'My HQ' }, [d.hqName])
  useEffect(() => native?.onGo(go), [])
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if ((e.ctrlKey || e.metaKey) && e.key === '\\') { e.preventDefault(); update(x => { x.sideHidden = !x.sideHidden }) } }
    addEventListener('keydown', onKey)
    return () => removeEventListener('keydown', onKey)
  }, [])
  useEffect(() => { if (!toast) return; const t = window.setTimeout(() => setToast(''), 2600); return () => window.clearTimeout(t) }, [toast])

  // Reminders: tasks and events with a time today pop a notification when the time comes.
  useMinute(() => {
    const now = new Date(), today = todayKey()
    const hhmm = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`
    const due = (x: { notified?: boolean; time?: string }, date?: string) => !x.notified && date === today && !!x.time && x.time <= hhmm
    if (!d.tasks.some(t => !t.done && due(t, t.due)) && !d.events.some(e => due(e, e.date))) return
    update(x => {
      for (const t of x.tasks) if (!t.done && due(t, t.due)) { t.notified = true; void native?.notify('🧷 ' + t.title, 'due ' + niceTime(t.time)) }
      for (const e of x.events) if (due(e, e.date)) { e.notified = true; void native?.notify('🗓️ ' + e.title, niceTime(e.time)) }
    })
  })

  const counts: Record<string, number> = {
    tasks: d.tasks.filter(t => !t.done && t.due && daysUntil(t.due) <= 0).length,
    releases: d.releases.filter(r => !r.done && r.date && daysUntil(r.date) >= 0 && daysUntil(r.date) <= 14).length,
    dump: d.dumpDraft.trim() ? sortDump(d.dumpDraft).length : 0,
  }
  const cur = items.find(i => i.id === page) || items[0]
  const showRec = !!rec && !!SPECS[rec.list] && (d[rec.list] as unknown as { id: string }[]).some(x => x.id === rec.id)
  const quickAdd = () => { const s = sortDump(quick); if (s.length) { fileSorted(s); setToast(`filed ${s.length} ✨`); setQuick('') } }

  const hide = (v: boolean) => update(x => { x.sideHidden = v })

  return <div className={'app' + (d.sideHidden ? ' hidden-side' : '')}>
    <aside className="side">
      <div className="brand"><div className="brand-logo">🎀</div><div><b>{d.hqName || 'My HQ'}</b><small>{d.hqTagline || 'the little creative headquarters'}</small></div>
        <button className="side-hide" onClick={() => hide(true)} title="Hide sidebar (Ctrl+\)" aria-label="Hide sidebar">«</button></div>
      <nav className="nav">{NAV.map((n, i) => typeof n === 'string' ? <div key={i} className="nav-h">{n}</div>
        : <button key={n.id} className={(page === n.id ? 'on' : '') + (n.soon ? ' soon' : '')} onClick={() => go(n.id)} title={n.soon ? 'coming soon' : undefined}>
          <i>{n.emoji}</i><span>{n.label}</span>{counts[n.id] ? <em>{counts[n.id]}</em> : null}
        </button>)}</nav>
    </aside>

    <main className="main">
      <div className="top">
        {d.sideHidden && <button className="side-show" onClick={() => hide(false)} title="Show sidebar (Ctrl+\)" aria-label="Show sidebar">☰</button>}
        {page === 'today' && !showRec && <div className="hello"><h1>{greeting()}{d.name ? ', ' + d.name : ''} ♡</h1><p>{new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })} · somewhere between a daydream and a computer screen</p></div>}
        <div className="grow" />
        <div className="quick glass"><span>💭</span><input value={quick} onChange={e => setQuick(e.target.value)} onKeyDown={e => e.key === 'Enter' && quickAdd()} placeholder="dump a thought… (Ctrl+Space from anywhere)" aria-label="Quick brain dump" /><button className="btn" onClick={quickAdd}>add</button></div>
        <ThemePicker go={go} />
      </div>

      {showRec && <RecordPage go={go} />}
      {!showRec && <>
      {page === 'today' && <Today go={go} onToast={setToast} />}
      {page === 'dump' && <Dump onToast={setToast} />}
      {page === 'tasks' && <Tasks />}
      {page === 'calendar' && <Calendar />}
      {page === 'goals' && <Goals />}
      {page === 'releases' && <Releases />}
      {page === 'ideas' && <Ideas />}
      {page === 'routines' && <Routines />}
      {page === 'food' && <FoodWater />}
      {page === 'focus' && <Page title="⏱️ Focus" sub="one thing at a time"><FocusCard tasks={d.tasks.filter(t => !t.done).map(t => t.title)} /></Page>}
      {page === 'projects' && <Projects go={go} />}
      {page === 'dev' && <Dev />}
      {page === 'social' && <Social onToast={setToast} />}
      {page === 'blog' && <Blog onToast={setToast} />}
      {page === 'shop' &&<Shop go={go} />}
      {page === 'money' && <Money />}
      {page === 'cycle' && <Cycle />}
      {page === 'books' && <Books go={go} />}
      {page === 'journal' && <Journal />}
      {page === 'notes' && <Notes />}
      {page === 'settings' && <Settings onToast={setToast} go={go} editTheme={t => {
        setDraft((d.customThemes || []).some(c => c.id === t.id) ? structuredClone(t) : copyTheme(t, 'my-' + Math.random().toString(36).slice(2, 8), t.name + ' remix')); go('studio')
      }} />}
      {page === 'studio' && <ThemeStudio draft={draft} setDraft={setDraft} go={go} onToast={setToast} />}
      {cur.soon && <Page title={`${cur.emoji} ${cur.label}`} sub="coming in the next HQ update">
        <Card className="soon-card" title=""><big>{cur.emoji}</big><p>This room is still being decorated. It will have:</p><ul>{cur.soon.map(s => <li key={s}>{s}</li>)}</ul></Card>
      </Page>}
      </>}
      {!showRec && page === 'today' && <p className="quote">“dream in pixels, create without limits.” 🎀</p>}
    </main>
    {!(page === 'studio' && draft) && worn.stickers?.map((s, i) => <img key={i} className={'sticker ' + (s.x === undefined ? s.corner : 'free')} src={imageUrl(s.img)} style={stickerStyle(s)} alt="" />)}
    {toast && <div className="toast" role="status">{toast}</div>}
  </div>
}

/** The tiny Ctrl+Space window: type, Enter, gone. */
export function QuickDump() {
  const d = useData()
  const [text, setText] = useState('')
  const [done, setDone] = useState('')
  const imgV = useImages()
  useEffect(() => applyTheme(findTheme(d.theme, d.customThemes)), [d.theme, d.customThemes, imgV])
  useEffect(() => native?.onQuickOpen(() => { setDone(''); document.querySelector('textarea')?.focus() }), [])
  const found = sortDump(text)
  const save = () => {
    if (!found.length) { void native?.hideQuick(); return }
    fileSorted(found)
    setDone(`filed ${found.length} ✨`); setText('')
    window.setTimeout(() => { setDone(''); void native?.hideQuick() }, 700)
  }
  return <div className="quickwin">
    <section className="card glass">
      <h2>💭 quick dump <small>{done || (found.length ? `${found.length} thing${found.length > 1 ? 's' : ''} · Enter to file` : 'Enter to file · Esc to close')}</small></h2>
      <textarea autoFocus value={text} onChange={e => setText(e.target.value)} placeholder="what's on your mind?"
        onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); save() } if (e.key === 'Escape') void native?.hideQuick() }} />
    </section>
  </div>
}
