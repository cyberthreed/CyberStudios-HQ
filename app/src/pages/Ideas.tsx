import { useState } from 'react'
import { daysUntil, niceDate, todayKey, uid, update, useData, type Idea, type IdeaStatus, type IdeaTag } from '../store'
import { Card, Page, Stars } from '../ui'

export const TAGS: IdeaTag[] = ['project idea', 'business idea', 'tech idea', 'life idea', 'hobby idea']
export const STATUSES: IdeaStatus[] = ['fragment', 'concept', 'developing', 'testing', 'verifying', 'completed', 'holding', 'discontinued']

/** The Idea Bank: tag, ★ to ★★★, status, review date, featured. */
export default function Ideas() {
  const d = useData()
  const [tag, setTag] = useState<IdeaTag | ''>('')
  const [status, setStatus] = useState<IdeaStatus | ''>('')
  const [open, setOpen] = useState<string | null>(null)
  const [name, setName] = useState('')
  const add = () => {
    if (!name.trim()) return
    const id = uid()
    update(x => { x.ideas.unshift({ id, name: name.trim(), description: '', tag: tag || 'project idea', stars: 1, status: 'fragment', featured: false, created: todayKey() }) })
    setName(''); setOpen(id)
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
        {list.length ? <div className="ideas">{list.map(i => open === i.id ? <IdeaEditor key={i.id} i={i} close={() => setOpen(null)} />
          : <button key={i.id} className="idea big" onClick={() => setOpen(i.id)}>
            <b>{i.featured && '📌 '}{i.name}</b><Stars n={i.stars} /><br />
            <small>{i.tag} · {i.status}{i.review && ' · review ' + niceDate(i.review)}</small>
            {i.description && <p>{i.description.length > 140 ? i.description.slice(0, 140) + '…' : i.description}</p>}
          </button>)}</div> : <p className="empty">no ideas yet… the brain dump sends ideas here too</p>}
      </Card>
    </div>
  </Page>
}

function IdeaEditor({ i, close }: { i: Idea; close: () => void }) {
  const set = (fn: (x: Idea) => void) => update(d => { const x = d.ideas.find(y => y.id === i.id); if (x) fn(x) })
  return <div className="idea big" style={{ gridColumn: 'span 2', outline: '2px solid var(--accent)' }}>
    <div className="row">
      <input className="field" style={{ flex: 1, fontWeight: 900 }} defaultValue={i.name} onBlur={e => e.target.value.trim() && set(x => { x.name = e.target.value.trim() })} aria-label="Name" />
      <Stars n={i.stars} set={n => set(x => { x.stars = n })} />
    </div>
    <textarea className="field" style={{ width: '100%', minHeight: 90, marginTop: 8, resize: 'vertical' }} placeholder="what is it? why now? what's the first step?" defaultValue={i.description}
      onBlur={e => set(x => { x.description = e.target.value })} aria-label="Description" />
    <div className="row" style={{ marginTop: 8 }}>
      <select className="field" value={i.tag} onChange={e => set(x => { x.tag = e.target.value as IdeaTag })} aria-label="Tag">{TAGS.map(t => <option key={t}>{t}</option>)}</select>
      <select className="field" value={i.status} onChange={e => set(x => { x.status = e.target.value as IdeaStatus })} aria-label="Status">{STATUSES.map(t => <option key={t}>{t}</option>)}</select>
      <label className="scope">review <input className="field" type="date" value={i.review || ''} onChange={e => set(x => { x.review = e.target.value || undefined })} /></label>
      <label className="scope"><input type="checkbox" checked={i.featured} onChange={e => set(x => { x.featured = e.target.checked })} /> featured</label>
      <div className="grow" />
      <button className="btn ghost" onClick={() => { if (confirm(`Delete “${i.name}”?`)) update(d => { d.ideas = d.ideas.filter(y => y.id !== i.id) }) }}>delete</button>
      <button className="btn" onClick={close}>done</button>
    </div>
  </div>
}
