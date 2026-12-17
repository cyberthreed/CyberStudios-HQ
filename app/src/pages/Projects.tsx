import { useState } from 'react'
import { daysUntil, niceDate, rows, uid, useData, type Project, type ProjectStatus } from '../store'
import { AddLine, Card, Page } from '../ui'
import { openRecord } from '../record'

export const PROJECT_STATUSES: ProjectStatus[] = ['concept', 'prototype', 'in development', 'beta', 'live', 'paused']
const STATUS_EMOJI: Record<ProjectStatus, string> = { concept: '🌱', prototype: '🧪', 'in development': '🛠️', beta: '🧸', live: '🚀', paused: '💤' }

/** Projects: every game and app with where it's at, plus its features, bugs and releases. */
export default function Projects({ go }: { go: (p: string) => void }) {
  const d = useData()
  const [filter, setFilter] = useState<ProjectStatus | ''>('')
  const list = d.projects.filter(p => !filter || p.status === filter)
  const add = (name: string) => { const id = uid(); rows.add('projects', { id, emoji: '🍨', name, status: 'concept', platform: '', build: '', notes: '' }, false); openRecord('projects', id) }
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
          return <button key={p.id} className="ptile" onClick={() => openRecord('projects', p.id)}>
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
          {d.projects.filter(p => p.status === st).map(p => <div key={p.id} className="chipcard clicky" onClick={() => openRecord('projects', p.id)}><b>{p.emoji} {p.name}</b>
            <div className="row"><span className="scope">{p.platform}</span><span className="moves" onClick={e => e.stopPropagation()}>
              {st !== PROJECT_STATUSES[0] && <button aria-label="Move back" onClick={() => rows.set('projects', p.id, { status: PROJECT_STATUSES[PROJECT_STATUSES.indexOf(st) - 1] })}>←</button>}
              {st !== 'paused' && <button aria-label="Move forward" onClick={() => rows.set('projects', p.id, { status: PROJECT_STATUSES[PROJECT_STATUSES.indexOf(st) + 1] })}>→</button>}
            </span></div></div>)}</div>)}</div>
        <p className="scope">features, bugs and sprints for each project are in <button className="link" onClick={() => go('dev')}>Features, Bugs & Sprints</button></p>
      </Card>
    </div>
  </Page>
}
