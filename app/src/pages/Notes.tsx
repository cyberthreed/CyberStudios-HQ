import { useState } from 'react'
import { niceDate, rows, todayKey, uid, useData, type Note } from '../store'
import { Card, Page, Tabs, useTab } from '../ui'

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
    </div> : <Pages notes={sorted(d.notes.filter(n => !n.sticky && match(n)))} add={() => add({ title: 'untitled', sticky: false })} />}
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
      <button onClick={() => rows.set('notes', n.id, { sticky: false })} title="Turn into a page">📄</button>
      <button onClick={() => { if (!n.body.trim() || confirm('Delete this note?')) rows.remove('notes', n.id) }} title="Delete">🗑️</button>
    </div>
  </div>
}

function Pages({ notes, add }: { notes: Note[]; add: () => string }) {
  const [open, setOpen] = useState<string | null>(notes[0]?.id || null)
  const cur = notes.find(n => n.id === open) || notes[0]
  return <div className="grid"><Card className="s12" title="📄 pages">
    <div className="notes-split">
      <div className="notes-list">
        <button className="btn" style={{ width: '100%', marginBottom: 8, textAlign: 'center' }} onClick={() => setOpen(add())}>+ new page</button>
        {notes.map(n => <button key={n.id} className={cur?.id === n.id ? 'on' : ''} onClick={() => setOpen(n.id)}>
          {n.pinned && '📌 '}<b>{n.title || 'untitled'}</b><small>{niceDate(n.updated.slice(0, 10) || todayKey())}</small></button>)}
        {!notes.length && <p className="empty">no pages yet</p>}
      </div>
      {cur ? <div className="page-editor" key={cur.id}>
        <input defaultValue={cur.title} placeholder="untitled" onBlur={e => e.target.value !== cur.title && save(cur.id, { title: e.target.value })} aria-label="Title" />
        <textarea defaultValue={cur.body} placeholder="start writing…" onBlur={e => e.target.value !== cur.body && save(cur.id, { body: e.target.value })} aria-label="Page" />
        <div className="row" style={{ marginTop: 8 }}>
          <button className="btn ghost" onClick={() => rows.set('notes', cur.id, { pinned: !cur.pinned })}>{cur.pinned ? 'unpin' : '📌 pin'}</button>
          <button className="btn ghost" onClick={() => rows.set('notes', cur.id, { sticky: true })}>make it a sticky note</button>
          <div className="grow" />
          <button className="btn ghost" onClick={() => { if (confirm(`Delete “${cur.title || 'untitled'}”?`)) rows.remove('notes', cur.id) }}>delete</button>
        </div>
      </div> : <p className="empty">pick or make a page</p>}
    </div>
  </Card></div>
}
