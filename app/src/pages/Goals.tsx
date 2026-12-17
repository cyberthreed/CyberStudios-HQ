import { useState } from 'react'
import { uid, update, useData, type GoalArea } from '../store'
import { Card, Page } from '../ui'
import { openRecord } from '../record'

const AREAS: { a: GoalArea; emoji: string }[] = [{ a: 'School', emoji: '🎓' }, { a: 'Personal', emoji: '🎀' }, { a: 'Life', emoji: '🌍' }]

/** Goals as three checklists. */
export default function Goals() {
  const d = useData()
  return <Page title="🎯 Goals" sub="school · personal · life">
    <div className="goal-cols">{AREAS.map(({ a, emoji }) => <GoalList key={a} area={a} emoji={emoji} goals={d.goals.filter(g => g.area === a)} />)}</div>
  </Page>
}

function GoalList({ area, emoji, goals }: { area: GoalArea; emoji: string; goals: { id: string; title: string; done: boolean }[] }) {
  const [title, setTitle] = useState('')
  const done = goals.filter(g => g.done).length
  const add = () => { if (title.trim()) { update(x => { x.goals.push({ id: uid(), area, title: title.trim(), done: false }) }); setTitle('') } }
  return <Card title={<>{emoji} {area}</>} extra={<small>{done} of {goals.length}</small>}>
    <div className="bar" style={{ marginBottom: 12 }}><i style={{ width: goals.length ? (done / goals.length) * 100 + '%' : 0 }} /></div>
    {goals.map(g => <div key={g.id} className={'task' + (g.done ? ' done' : '')}>
      <button className="box" aria-label={g.done ? 'Not done' : 'Done'} onClick={() => update(x => { const y = x.goals.find(z => z.id === g.id); if (y) y.done = !y.done })}>{g.done ? '✓' : ''}</button>
      <span className="t-title clicky" onClick={() => openRecord('goals', g.id)}>{g.title}</span>
      <button className="x" aria-label="Remove" onClick={() => update(x => { x.goals = x.goals.filter(z => z.id !== g.id) })}>✕</button>
    </div>)}
    <div className="add" style={{ marginTop: 10, marginBottom: 0 }}><input className="field" placeholder={`add a ${area.toLowerCase()} goal…`} value={title} onChange={e => setTitle(e.target.value)} onKeyDown={e => e.key === 'Enter' && add()} /></div>
  </Card>
}
