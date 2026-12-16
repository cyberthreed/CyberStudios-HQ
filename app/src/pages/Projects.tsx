import { useState } from 'react'
import { daysUntil, niceDate, rows, uid, update, useData, type Project, type ProjectStatus } from '../store'
import { AddLine, Card, Page } from '../ui'

export const PROJECT_STATUSES: ProjectStatus[] = ['concept', 'prototype', 'in development', 'beta', 'live', 'paused']
const STATUS_EMOJI: Record<ProjectStatus, string> = { concept: '🌱', prototype: '🧪', 'in development': '🛠️', beta: '🧸', live: '🚀', paused: '💤' }

/** Projects: every game and app with where it's at, plus its features, bugs and releases. */
export default function Projects({ go }: { go: (p: string) => void }) {
  const d = useData()
  const [open, setOpen] = useState<string | null>(null)
  const [filter, setFilter] = useState<ProjectStatus | ''>('')
  const list = d.projects.filter(p => !filter || p.status === filter)
  const add = (name: string) => { const id = uid(); rows.add('projects', { id, emoji: '🍨', name, status: 'concept', platform: '', build: '', notes: '' }, false); setOpen(id) }
  const stats = (p: Project) => {
    const f = d.features.filter(x => x.project === p.id), b = d.bugs.filter(x => x.project === p.id && x.status !== 'fixed' && x.status !== "won't fix")
    const rel = d.releases.filter(r => r.name.toLowerCase().includes(p.name.toLowerCase()) && !r.done)
    return { done: f.filter(x => x.status === 'done').length, total: f.length, bugs: b.length, rel }
  }

  return <Page title="🍨 Projects" sub={`${d.projects.length} projects · ${d.projects.filter(p => p.status === 'live').length} live`}>
    <div className="grid">
      <Card className="s12" title="your projects" extra={<select className="field" style={{ marginLeft: 'auto' }} value={filter} onChange={e => setFilter(e.target.value as ProjectStatus)} aria-label="Status">
        <option value="">every status</option>{PROJECT_STATUSES.map(s => <option key={s}>{s}</option>)}</select>}>
        <AddLine placeholder="new project or game…" onAdd={add} />
        {list.length ? <div className="tiles">{list.map(p => {
          const s = stats(p)
          return open === p.id ? <ProjectEditor key={p.id} p={p} close={() => setOpen(null)} />
            : <button key={p.id} className="ptile" onClick={() => setOpen(p.id)}>
              <span className="em">{p.emoji}</span><b>{p.name}</b>
              <span className="row"><span className="pill">{STATUS_EMOJI[p.status]} {p.status}</span>{p.platform && <span className="scope">{p.platform}</span>}</span>
              {p.launch && <span className="scope">🎯 launch {niceDate(p.launch)}{daysUntil(p.launch) > 0 ? ` · ${daysUntil(p.launch)} days` : ''}</span>}
              {p.build && <span className="scope">🧱 build {p.build}</span>}
              {s.total > 0 && <><span className="scope">✨ {s.done} of {s.total} features done</span><div className="bar"><i style={{ width: (s.done / s.total) * 100 + '%' }} /></div></>}
              {s.bugs > 0 && <span className="scope">🐛 {s.bugs} open bug{s.bugs > 1 ? 's' : ''}</span>}
              {s.rel.map(r => <span key={r.id} className="scope">🚀 {r.name}{r.date ? ' · ' + niceDate(r.date) : ''}</span>)}
            </button>
        })}</div> : <p className="empty">{d.projects.length ? 'nothing with that status' : 'add your first project ♡'}</p>}
      </Card>
      <Card className="s12" title="🗺️ pipeline">
        <div className="board">{PROJECT_STATUSES.map(st => <div key={st} className="lane"><h3>{STATUS_EMOJI[st]} {st}<span>{d.projects.filter(p => p.status === st).length}</span></h3>
          {d.projects.filter(p => p.status === st).map(p => <div key={p.id} className="chipcard"><b>{p.emoji} {p.name}</b>
            <div className="row"><span className="scope">{p.platform}</span><span className="moves">
              {st !== PROJECT_STATUSES[0] && <button aria-label="Move back" onClick={() => rows.set('projects', p.id, { status: PROJECT_STATUSES[PROJECT_STATUSES.indexOf(st) - 1] })}>←</button>}
              {st !== 'paused' && <button aria-label="Move forward" onClick={() => rows.set('projects', p.id, { status: PROJECT_STATUSES[PROJECT_STATUSES.indexOf(st) + 1] })}>→</button>}
            </span></div></div>)}</div>)}</div>
        <p className="scope">features, bugs and sprints for each project are in <button className="link" onClick={() => go('dev')}>Features, Bugs & Sprints</button></p>
      </Card>
    </div>
  </Page>
}

function ProjectEditor({ p, close }: { p: Project; close: () => void }) {
  const set = (patch: Partial<Project>) => rows.set('projects', p.id, patch)
  return <div className="editor">
    <div className="row">
      <input className="field" style={{ width: 52, textAlign: 'center' }} defaultValue={p.emoji} onBlur={e => set({ emoji: e.target.value || '🍨' })} aria-label="Emoji" />
      <input className="field" style={{ flex: 1, fontWeight: 900 }} defaultValue={p.name} onBlur={e => e.target.value.trim() && set({ name: e.target.value.trim() })} aria-label="Name" />
      <select className="field" value={p.status} onChange={e => set({ status: e.target.value as ProjectStatus })} aria-label="Status">{PROJECT_STATUSES.map(s => <option key={s}>{s}</option>)}</select>
    </div>
    <div className="row" style={{ marginTop: 8 }}>
      <label className="scope">platform <input className="field" defaultValue={p.platform} placeholder="PC, Mac, web, phone…" onBlur={e => set({ platform: e.target.value.trim() })} /></label>
      <label className="scope">target launch <input className="field" type="date" value={p.launch || ''} onChange={e => set({ launch: e.target.value || undefined })} /></label>
      <label className="scope">current build <input className="field" style={{ width: 110 }} defaultValue={p.build} placeholder="0.7.0" onBlur={e => set({ build: e.target.value.trim() })} /></label>
      <label className="scope">link <input className="field" defaultValue={p.link || ''} placeholder="https://…" onBlur={e => set({ link: e.target.value.trim() || undefined })} /></label>
      {p.link && /^https?:\/\//.test(p.link) && <a className="link" href={p.link} target="_blank" rel="noreferrer">open ↗</a>}
    </div>
    <textarea className="field" placeholder="notes: what it is, what's next…" defaultValue={p.notes} onBlur={e => set({ notes: e.target.value })} aria-label="Notes" />
    <div className="row" style={{ marginTop: 8 }}><div className="grow" />
      <button className="btn ghost" onClick={() => { if (confirm(`Delete “${p.name}”? Its features and bugs stay, just without a project.`)) update(d => { d.projects = d.projects.filter(y => y.id !== p.id) }) }}>delete</button>
      <button className="btn" onClick={close}>done</button></div>
  </div>
}
