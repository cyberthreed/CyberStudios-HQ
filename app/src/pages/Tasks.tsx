import { useState } from 'react'
import { sortOne } from '../sort'
import { daysUntil, todayKey, uid, update, useData, type Priority, type Task } from '../store'
import { Card, Page, PRIORITIES, priRank, TaskRow } from '../ui'

type Filter = 'open' | 'today' | 'week' | 'done' | 'all'

export const byUrgency = (a: Task, b: Task) =>
  Number(a.done) - Number(b.done) || (a.due || '9999').localeCompare(b.due || '9999') || priRank(a.priority) - priRank(b.priority) || (a.time || '99').localeCompare(b.time || '99')

/** Tasks: priority, scope (subject), due date. Typing "friday 3pm !high" in the box fills those in. */
export default function Tasks() {
  const d = useData()
  const [filter, setFilter] = useState<Filter>('open')
  const [scope, setScope] = useState('')
  const [title, setTitle] = useState('')
  const [due, setDue] = useState('')
  const [pri, setPri] = useState<Priority>('')
  const [newScope, setNewScope] = useState('')

  const add = () => {
    const s = sortOne(title)
    if (!s) return
    update(x => { x.tasks.unshift({ id: uid(), title: s.text, done: false, due: due || s.date, time: s.time, priority: pri || s.priority, scope: scope || undefined, created: todayKey() }) })
    setTitle(''); setDue(''); setPri('')
  }

  const list = d.tasks.filter(t => (!scope || t.scope === scope) && (
    filter === 'all' ? true : filter === 'done' ? t.done : filter === 'open' ? !t.done
      : filter === 'today' ? !t.done && !!t.due && daysUntil(t.due) <= 0 : !t.done && !!t.due && daysUntil(t.due) <= 7)).sort(byUrgency)

  const groups: [string, Task[]][] = filter === 'done' ? [['done', list]] : [
    ['overdue', list.filter(t => !t.done && t.due && daysUntil(t.due) < 0)],
    ['today', list.filter(t => !t.done && t.due && daysUntil(t.due) === 0)],
    ['this week', list.filter(t => !t.done && t.due && daysUntil(t.due) > 0 && daysUntil(t.due) <= 7)],
    ['later', list.filter(t => !t.done && t.due && daysUntil(t.due) > 7)],
    ['someday', list.filter(t => !t.done && !t.due)],
    ['done', list.filter(t => t.done)],
  ]

  return <Page title="🧷 Tasks" sub={`${d.tasks.filter(t => !t.done).length} open · ${d.tasks.filter(t => t.done).length} done`}
    right={<div className="seg">{(['open', 'today', 'week', 'done', 'all'] as Filter[]).map(f => <button key={f} className={filter === f ? 'on' : ''} onClick={() => setFilter(f)}>{f}</button>)}</div>}>
    <div className="grid">
      <Card className="s8" title="all tasks">
        <div className="add">
          <input className="field" placeholder="add a task… (try “send invoice friday 3pm !high”)" value={title} onChange={e => setTitle(e.target.value)} onKeyDown={e => e.key === 'Enter' && add()} />
          <input className="field" type="date" value={due} onChange={e => setDue(e.target.value)} aria-label="Due date" />
          <select className="field" value={pri} onChange={e => setPri(e.target.value as Priority)} aria-label="Priority">
            {PRIORITIES.map(p => <option key={p} value={p}>{p || 'priority'}</option>)}
          </select>
          <button className="btn" onClick={add}>add</button>
        </div>
        {list.length === 0 && <p className="empty">nothing here ♡</p>}
        {groups.filter(([, l]) => l.length).map(([name, l]) => <div key={name}>
          <div className="group-h">{name} · {l.length}</div>
          {l.map(t => <TaskRow key={t.id} t={t} showScope={!scope} />)}
        </div>)}
        {filter !== 'done' && d.tasks.some(t => t.done) && <button className="btn ghost" style={{ marginTop: 12 }} onClick={() => update(x => { x.tasks = x.tasks.filter(t => !t.done) })}>clear done tasks</button>}
      </Card>
      <Card className="s4" title="scopes" extra={<small>like school subjects, but for your life</small>}>
        <div className="sorted" style={{ marginTop: 0, marginBottom: 12 }}>
          <button className={'tag' + (!scope ? ' on' : '')} style={!scope ? { background: 'var(--accent)', color: '#fff' } : undefined} onClick={() => setScope('')}>everything</button>
          {d.scopes.map(s => <button key={s} className="tag" style={scope === s ? { background: 'var(--accent)', color: '#fff' } : undefined} onClick={() => setScope(s)}>
            {s} <span className="scope">{d.tasks.filter(t => t.scope === s && !t.done).length}</span></button>)}
        </div>
        <div className="add">
          <input className="field" placeholder="new scope…" value={newScope} onChange={e => setNewScope(e.target.value)}
            onKeyDown={e => { if (e.key === 'Enter' && newScope.trim()) { update(x => { if (!x.scopes.includes(newScope.trim())) x.scopes.push(newScope.trim()) }); setNewScope('') } }} />
        </div>
        {scope && <button className="btn ghost" onClick={() => { update(x => { x.scopes = x.scopes.filter(s => s !== scope); x.tasks.forEach(t => { if (t.scope === scope) t.scope = undefined }) }); setScope('') }}>remove “{scope}”</button>}
        <p className="scope">New tasks go into the scope you have picked.</p>
      </Card>
    </div>
  </Page>
}
