import { useState } from 'react'
import { niceDate, rows, todayKey, uid, useData, type Note } from '../store'
import { Card, Page, Tabs, useTab } from '../ui'
import { openRecord } from '../record'

const COLORS = ['#fff3a6', '#ffd1e8', '#cdeaff', '#d6f5d6', '#e5d6ff', '#ffe0c2', '#ffffff']
const TEMPLATES: { emoji: string; title: string; body: string; color: string }[] = [
  { emoji: '✅', title: 'to-do', body: '☐ \n☐ \n☐ ', color: '#fff3a6' },
  { emoji: '🛒', title: 'shopping', body: '• \n• \n• ', color: '#d6f5d6' },
  { emoji: '💭', title: 'brain spill', body: 'everything on my mind right now:\n\n', color: '#e5d6ff' },
  { emoji: '🌙', title: 'weekly reset', body: 'wins this week:\n\nwhat drained me:\n\nnext week I want to:\n', color: '#cdeaff' },
  { emoji: '📌', title: 'reminder', body: "don't forget:\n", color: '#ffd1e8' },
  { emoji: '🎨', title: 'inspo', body: 'colors:\nvibes:\nlinks:\n', color: '#ffe0c2' },
]
const tilt = (id: string) => ((id.charCodeAt(0) + id.charCodeAt(1)) % 5) - 2

/** Notes: sticky notes for quick stuff and pages for longer writing. */
export default function Notes() {
  const d = useData()
  const [tab, setTab] = useTab<'sticky' | 'pages'>('notes', 'sticky')
  const [q, setQ] = useState('')
  const match = (n: Note) => !q.trim() || (n.title + ' ' + n.body).toLowerCase().includes(q.toLowerCase())
  const sorted = (l: Note[]) => [...l].sort((a, b) => Number(b.pinned) - Number(a.pinned) || b.updated.localeCompare(a.updated))
  const add = (patch: Partial<Note>) => { const id = uid(); rows.add('notes', { id, title: '', body: '', color: COLORS[0], pinned: false, sticky: tab === 'sticky', updated: new Date().toISOString(), ...patch }); return id }
  return <Page title="📝 Notes" sub={`${d.notes.filter(n => n.sticky).length} sticky notes · ${d.notes.filter(n => !n.sticky).length} pages`}
    right={<div className="row"><input className="field" placeholder="search notes…" value={q} onChange={e => setQ(e.target.value)} aria-label="Search" />
      <Tabs tabs={[['sticky', '🗒️ sticky notes'], ['pages', '📄 pages']]} value={tab} set={setTab} /></div>}>
    {tab === 'sticky' ? <div className="grid">
      <Card className="s12" title="🗒️ sticky notes" extra={<span className="row" style={{ marginLeft: 'auto' }}><small>templates:</small>
        {TEMPLATES.map(t => <button key={t.title} className="btn ghost" onClick={() => add({ title: t.title, body: t.body, color: t.color })}>{t.emoji} {t.title}</button>)}
        <button className="btn" onClick={() => add({ color: COLORS[d.notes.length % COLORS.length] })}>+ blank</button></span>}>
        {sorted(d.notes.filter(n => n.sticky && match(n))).length ? <div className="sticky-grid">{sorted(d.notes.filter(n => n.sticky && match(n))).map(n => <StickyNote key={n.id} n={n} />)}</div>
          : <p className="empty">{q ? 'nothing matches' : 'no sticky notes yet. Grab a template ↑'}</p>}
      </Card>
    </div> : <Pages notes={sorted(d.notes.filter(n => !n.sticky && match(n)))} add={() => openRecord('notes', add({ title: 'untitled', sticky: false }))} />}
  </Page>
}

const save = (id: string, patch: Partial<Note>) => rows.set('notes', id, { ...patch, updated: new Date().toISOString() })

function StickyNote({ n }: { n: Note }) {
  return <div className="sticky" style={{ background: n.color, ['--tilt' as string]: tilt(n.id) + 'deg' }}>
    <input defaultValue={n.title} placeholder="title" onBlur={e => e.target.value !== n.title && save(n.id, { title: e.target.value })} aria-label="Title" />
    <textarea defaultValue={n.body} placeholder="write something…" onBlur={e => e.target.value !== n.body && save(n.id, { body: e.target.value })} aria-label="Note" />
    <div className="tools">
      <div className="swatches">{COLORS.map(c => <button key={c} style={{ background: c }} aria-label="Color" onClick={() => rows.set('notes', n.id, { color: c })} />)}</div>
      <span className="grow" />
      <button onClick={() => rows.set('notes', n.id, { pinned: !n.pinned })} title={n.pinned ? 'Unpin' : 'Pin to the top'}>{n.pinned ? '📌' : '📍'}</button>
      <button onClick={() => openRecord('notes', n.id)} title="Open as a page">⤢</button>
      <button onClick={() => rows.set('notes', n.id, { sticky: false })} title="Turn into a page">📄</button>
      <button onClick={() => { if (!n.body.trim() || confirm('Delete this note?')) rows.remove('notes', n.id) }} title="Delete">🗑️</button>
    </div>
  </div>
}

function Pages({ notes, add }: { notes: Note[]; add: () => void }) {
  return <div className="grid"><Card className="s12" title="📄 pages" extra={<button className="btn" style={{ marginLeft: 'auto' }} onClick={add}>+ new page</button>}>
    {notes.length ? <div className="rec-list">{notes.map(n => <button key={n.id} className="rec-item" onClick={() => openRecord('notes', n.id)}>
      <b>{n.pinned && '📌 '}{n.title || 'untitled'}</b><small>edited {niceDate(n.updated.slice(0, 10) || todayKey())}</small>
      {n.body && <p>{n.body.slice(0, 200)}{n.body.length > 200 ? '…' : ''}</p>}
    </button>)}</div> : <p className="empty">no pages yet</p>}
  </Card></div>
}
