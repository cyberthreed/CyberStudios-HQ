import { useState, type ReactNode } from 'react'
import { daysUntil, niceDate, parseYmd, rows, todayKey, uid, useData, type Bug, type BugSeverity, type BugStatus, type Feature, type FeatureStatus, type Mate, type Priority } from '../store'
import Briefs from './Briefs'
import { AddLine, Card, Page, Pri, PRIORITIES, Sheet, Tabs, useTab, type Col } from '../ui'

const LANES: [FeatureStatus, string][] = [['backlog', '📥 backlog'], ['planned', '📝 planned'], ['doing', '🛠️ doing'], ['done', '✅ done']]
const SEVERITIES: BugSeverity[] = ['critical', 'high', 'medium', 'low']
const BUG_STATUSES: BugStatus[] = ['open', 'fixing', 'testing', 'fixed', "won't fix"]

/** Features, Bugs & Sprints: the dev side of every project. */
export default function Dev() {
  const d = useData()
  const [tab, setTab] = useTab<'features' | 'bugs' | 'sprints' | 'team' | 'briefs'>('dev', 'features')
  const [project, setProject] = useState('')
  const projOpts: [string, string][] = [['', 'no project'], ...d.projects.map(p => [p.id, p.emoji + ' ' + p.name] as [string, string])]
  const pick = <select className="field" value={project} onChange={e => setProject(e.target.value)} aria-label="Project">
    <option value="">every project</option>{d.projects.map(p => <option key={p.id} value={p.id}>{p.emoji} {p.name}</option>)}</select>
  const inProj = <T extends { project?: string }>(l: T[]) => l.filter(x => !project || x.project === project)
  const openBugs = d.bugs.filter(b => b.status !== 'fixed' && b.status !== "won't fix")

  return <Page title="🐛 Features, Bugs & Sprints" sub={`${d.features.filter(f => f.status !== 'done').length} features to build · ${openBugs.length} open bugs`}
    right={<Tabs tabs={[['features', '✨ features'], ['bugs', '🐛 bugs & QA'], ['sprints', '🏁 sprints'], ['team', '🤝 team'], ['briefs', '📡 briefs' + (d.briefs.some(b => !b.read) ? ` (${d.briefs.filter(b => !b.read).length})` : '')]]} value={tab} set={setTab} />}>
    {tab === 'features' && <Features project={project} pick={pick} inProj={inProj} projOpts={projOpts} />}
    {tab === 'bugs' && <div className="grid">
      <Card className="s12" title="🐛 bugs & QA" extra={<span className="row" style={{ marginLeft: 'auto' }}>{pick}</span>}>
        <div className="stats" style={{ marginBottom: 12 }}>{SEVERITIES.map(s => <div key={s} className="stat"><b>{inProj(openBugs).filter(b => b.severity === s).length}</b><small>{s}</small></div>)}
          <div className="stat"><b>{inProj(d.bugs).filter(b => b.status === 'fixed').length}</b><small>fixed</small></div></div>
        <AddLine placeholder="what's broken? (Enter to log it)" onAdd={title => rows.add('bugs', { id: uid(), title, project: project || undefined, severity: 'medium', status: 'open', found: todayKey(), notes: '' })} />
        <Sheet<Bug> rows={inProj(d.bugs).sort((a, b) => Number(a.status === 'fixed' || a.status === "won't fix") - Number(b.status === 'fixed' || b.status === "won't fix") || SEVERITIES.indexOf(a.severity) - SEVERITIES.indexOf(b.severity))}
          rowClass={b => b.status === 'fixed' || b.status === "won't fix" ? 'muted' : ''}
          cols={[{ key: 'title', label: 'bug', width: '30%' }, { key: 'project', label: 'project', type: 'select', options: projOpts },
            { key: 'severity', label: 'how bad', type: 'select', options: SEVERITIES }, { key: 'status', label: 'status', type: 'select', options: BUG_STATUSES },
            { key: 'found', label: 'found', type: 'date' }, { key: 'notes', label: 'steps / notes', type: 'long', width: '26%' }] as Col<Bug>[]}
          onSet={(id, p) => rows.set('bugs', id, p)} onRemove={id => rows.remove('bugs', id)} empty="no bugs logged. suspicious… 👀" />
      </Card></div>}
    {tab === 'sprints' && <Sprints />}
    {tab === 'briefs' && <Briefs project={project} pick={pick} />}
    {tab === 'team' && <div className="grid"><Card className="s12" title="🤝 team & partners">
      <AddLine placeholder="name of a teammate, partner or collaborator…" onAdd={name => rows.add('team', { id: uid(), name, role: '', contact: '', notes: '' }, false)} />
      <Sheet<Mate> rows={d.team} cols={[{ key: 'name', label: 'name' }, { key: 'role', label: 'role', placeholder: 'art, code, music…' }, { key: 'contact', label: 'contact', placeholder: 'discord, email…' }, { key: 'notes', label: 'notes', type: 'long', width: '35%' }]}
        onSet={(id, p) => rows.set('team', id, p)} onRemove={id => rows.remove('team', id)} empty="nobody added yet" />
    </Card></div>}
  </Page>
}

function Features({ project, pick, inProj, projOpts }: { project: string; pick: ReactNode; inProj: <T extends { project?: string }>(l: T[]) => T[]; projOpts: [string, string][] }) {
  const d = useData()
  const [open, setOpen] = useState<string | null>(null)
  const list = inProj(d.features)
  const pname = (id?: string) => d.projects.find(p => p.id === id)
  const move = (f: Feature, dir: number) => { const i = LANES.findIndex(l => l[0] === f.status) + dir; if (LANES[i]) rows.set('features', f.id, { status: LANES[i][0] }) }
  return <div className="grid"><Card className="s12" title="✨ features & backlog" extra={<span className="row" style={{ marginLeft: 'auto' }}>{pick}</span>}>
    <AddLine placeholder="new feature… (goes in the backlog)" onAdd={title => rows.add('features', { id: uid(), title, project: project || undefined, status: 'backlog', priority: '' }, false)} />
    <div className="board">{LANES.map(([k, label]) => {
      const lane = list.filter(f => f.status === k)
      return <div key={k} className="lane"><h3>{label}<span>{lane.length}</span></h3>
        {lane.map(f => open === f.id ? <div key={f.id} className="chipcard">
          <input className="field" style={{ width: '100%', fontWeight: 800 }} defaultValue={f.title} onBlur={e => e.target.value.trim() && rows.set('features', f.id, { title: e.target.value.trim() })} aria-label="Feature" />
          <select className="field" style={{ width: '100%', marginTop: 6 }} value={f.project || ''} onChange={e => rows.set('features', f.id, { project: e.target.value || undefined })} aria-label="Project">{projOpts.map(o => <option key={o[0]} value={o[0]}>{o[1]}</option>)}</select>
          <select className="field" style={{ width: '100%', marginTop: 6 }} value={f.priority} onChange={e => rows.set('features', f.id, { priority: e.target.value as Priority })} aria-label="Priority">{PRIORITIES.map(p => <option key={p} value={p}>{p || 'no priority'}</option>)}</select>
          <select className="field" style={{ width: '100%', marginTop: 6 }} value={f.sprint || ''} onChange={e => rows.set('features', f.id, { sprint: e.target.value || undefined })} aria-label="Sprint">
            <option value="">no sprint</option>{d.sprints.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}</select>
          <div className="row" style={{ marginTop: 6 }}><button className="link" onClick={() => rows.remove('features', f.id)}>delete</button><div className="grow" /><button className="btn" onClick={() => setOpen(null)}>done</button></div>
        </div> : <div key={f.id} className="chipcard" onDoubleClick={() => setOpen(f.id)}>
          <b>{f.title}</b>
          <div className="row">{pname(f.project) && <span className="scope">{pname(f.project)!.emoji} {pname(f.project)!.name}</span>}<Pri p={f.priority} />
            {f.sprint && <span className="pill">🏁 {d.sprints.find(s => s.id === f.sprint)?.name}</span>}
            <span className="moves"><button aria-label="Edit" onClick={() => setOpen(f.id)}>✎</button>
              {k !== 'backlog' && <button aria-label="Move back" onClick={() => move(f, -1)}>←</button>}
              {k !== 'done' && <button aria-label="Move forward" onClick={() => move(f, 1)}>→</button>}</span></div>
        </div>)}
      </div>
    })}</div>
  </Card></div>
}

function Sprints() {
  const d = useData()
  const today = todayKey()
  const add = (name: string) => {
    const last = [...d.sprints].sort((a, b) => b.end.localeCompare(a.end))[0]
    const start = last && last.end >= today ? ymdPlus(last.end, 1) : today
    rows.add('sprints', { id: uid(), name, start, end: ymdPlus(start, 13), goal: '' })
  }
  const sorted = [...d.sprints].sort((a, b) => b.start.localeCompare(a.start))
  return <div className="grid">
    <Card className="s12" title="🏁 sprints & milestones">
      <AddLine placeholder="sprint or milestone name (2 weeks by default)…" onAdd={add} />
      {sorted.length ? sorted.map(s => {
        const f = d.features.filter(x => x.sprint === s.id), done = f.filter(x => x.status === 'done').length
        const now = s.start <= today && today <= s.end
        return <div key={s.id} className="okr" style={now ? { outline: '2px solid var(--accent)' } : undefined}>
          <div className="row">
            <input className="field" style={{ fontWeight: 900, flex: '1 1 180px' }} defaultValue={s.name} onBlur={e => e.target.value.trim() && rows.set('sprints', s.id, { name: e.target.value.trim() })} aria-label="Name" />
            <input className="field" type="date" value={s.start} onChange={e => e.target.value && rows.set('sprints', s.id, { start: e.target.value })} aria-label="Start" />
            <span className="scope">to</span>
            <input className="field" type="date" value={s.end} onChange={e => e.target.value && rows.set('sprints', s.id, { end: e.target.value })} aria-label="End" />
            <span className="pill">{now ? `now · ${daysUntil(s.end)} days left` : s.end < today ? 'finished' : 'starts ' + niceDate(s.start)}</span>
            <button className="x" aria-label="Remove sprint" onClick={() => { if (confirm(`Remove “${s.name}”?`)) rows.remove('sprints', s.id) }}>✕</button>
          </div>
          <input className="field" style={{ width: '100%', marginTop: 8 }} defaultValue={s.goal} placeholder="sprint goal: what does done look like?" onBlur={e => rows.set('sprints', s.id, { goal: e.target.value })} aria-label="Goal" />
          <div className="hbar"><span>{done} of {f.length} features</span><div className="bar"><i style={{ width: f.length ? (done / f.length) * 100 + '%' : 0 }} /></div><em>{f.length ? Math.round((done / f.length) * 100) : 0}%</em></div>
          {f.length === 0 && <p className="scope">add features to this sprint with ✎ on the features board</p>}
        </div>
      }) : <p className="empty">no sprints yet</p>}
    </Card>
  </div>
}

const ymdPlus = (s: string, n: number) => { const t = parseYmd(s); t.setDate(t.getDate() + n); return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}` }
