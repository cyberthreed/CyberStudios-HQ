import { useState } from 'react'
import { daysUntil, niceDate, todayKey, uid, update, useData, type IdeaStatus, type IdeaTag } from '../store'
import { Card, Page, Stars } from '../ui'
import { openRecord } from '../record'

export const TAGS: IdeaTag[] = ['project idea', 'business idea', 'tech idea', 'life idea', 'hobby idea']
export const STATUSES: IdeaStatus[] = ['fragment', 'concept', 'developing', 'testing', 'verifying', 'completed', 'holding', 'discontinued']

/** The Idea Bank: tag, ★ to ★★★, status, review date, featured. */
export default function Ideas() {
  const d = useData()
  const [tag, setTag] = useState<IdeaTag | ''>('')
  const [status, setStatus] = useState<IdeaStatus | ''>('')
  const [name, setName] = useState('')
  const add = () => {
    if (!name.trim()) return
    const id = uid()
    update(x => { x.ideas.unshift({ id, name: name.trim(), description: '', tag: tag || 'project idea', stars: 1, status: 'fragment', featured: false, created: todayKey() }) })
    setName(''); openRecord('ideas', id)
  }
  const list = d.ideas.filter(i => (!tag || i.tag === tag) && (!status || i.status === status))
    .sort((a, b) => Number(b.featured) - Number(a.featured) || b.stars - a.stars)
  const due = d.ideas.filter(i => i.review && daysUntil(i.review) <= 0 && i.status !== 'completed' && i.status !== 'discontinued')

  return <Page title="💡 Idea Bank" sub={`${d.ideas.length} ideas · ${d.ideas.filter(i => i.featured).length} featured`}>
    <div className="grid">
      <Card className="s12" title="ideas" extra={<div className="row" style={{ marginLeft: 'auto' }}>
        <select className="field" value={tag} onChange={e => setTag(e.target.value as IdeaTag)} aria-label="Tag"><option value="">every tag</option>{TAGS.map(t => <option key={t}>{t}</option>)}</select>
        <select className="field" value={status} onChange={e => setStatus(e.target.value as IdeaStatus)} aria-label="Status"><option value="">every status</option>{STATUSES.map(t => <option key={t}>{t}</option>)}</select>
      </div>}>
        <div className="add"><input className="field" placeholder="new idea…" value={name} onChange={e => setName(e.target.value)} onKeyDown={e => e.key === 'Enter' && add()} /><button className="btn" onClick={add}>add</button></div>
        {due.length > 0 && <p className="scope">🔔 {due.length} idea{due.length > 1 ? 's are' : ' is'} due for a review: {due.map(i => i.name).join(', ')}</p>}
        {list.length ? <div className="ideas">{list.map(i => <button key={i.id} className="idea big" onClick={() => openRecord('ideas', i.id)}>
            <b>{i.featured && '📌 '}{i.name}</b><Stars n={i.stars} /><br />
            <small>{i.tag} · {i.status}{i.review && ' · review ' + niceDate(i.review)}</small>
            {i.description && <p>{i.description.length > 140 ? i.description.slice(0, 140) + '…' : i.description}</p>}
          </button>)}</div> : <p className="empty">no ideas yet… the brain dump sends ideas here too</p>}
      </Card>
    </div>
  </Page>
}
