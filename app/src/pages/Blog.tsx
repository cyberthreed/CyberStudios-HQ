import { useState } from 'react'
import { niceDate, rows, todayKey, uid, useData, type BlogKind, type BlogPost, type BlogStatus } from '../store'
import { AddLine, Card, Page, Stars, Tabs, useTab } from '../ui'
import { openRecord } from '../record'

export const BLOG_STATUSES: BlogStatus[] = ['Idea', 'Outline', 'Drafting', 'Editing', 'Scheduled', 'Published']
export const BLOG_KINDS: [BlogKind, string][] = [['blog', '✍️ blog post'], ['newsletter', '💌 newsletter'], ['note', '🗒️ short note']]
const icon = (k: BlogKind) => BLOG_KINDS.find(x => x[0] === k)?.[1].split(' ')[0] || '✍️'
const words = (s: string) => (s.trim().match(/\S+/g) || []).length
const stamp = () => new Date().toISOString()

/** Blog & Newsletter: its own idea page, a pipeline, a writing desk and everything you've published. Separate from Social Studio. */
export default function Blog({ onToast }: { onToast: (s: string) => void }) {
  const d = useData()
  const [tab, setTab] = useTab<'ideas' | 'pipeline' | 'desk' | 'published'>('blog', 'ideas')
  const [kind, setKind] = useState<BlogKind | ''>('')
  const list = d.blog.filter(p => !kind || p.kind === kind)
  const ideas = list.filter(p => p.status === 'Idea').sort((a, b) => b.stars - a.stars || b.updated.localeCompare(a.updated))
  const working = list.filter(p => p.status !== 'Idea' && p.status !== 'Published')
  const published = list.filter(p => p.status === 'Published').sort((a, b) => (b.date || '').localeCompare(a.date || ''))
  const add = (title: string, patch: Partial<BlogPost> = {}) => {
    const id = uid()
    rows.add('blog', { id, title, kind: kind || 'blog', status: 'Idea', summary: '', body: '', keyword: '', meta: '', url: '', stars: 0, updated: stamp(), ...patch })
    return id
  }
  const write = (p: BlogPost) => { if (p.status === 'Idea') rows.set('blog', p.id, { status: 'Outline', updated: stamp() }); openRecord('blog', p.id) }

  return <Page title="✍️ Blog & Newsletter" sub={`${ideas.length} ideas · ${working.length} in the works · ${published.length} published`}
    right={<div className="row">
      <select className="field" value={kind} onChange={e => setKind(e.target.value as BlogKind | '')} aria-label="Type"><option value="">everything</option>{BLOG_KINDS.map(k => <option key={k[0]} value={k[0]}>{k[1]}</option>)}</select>
      <Tabs tabs={[['ideas', '💡 blog ideas'], ['pipeline', '🗂️ pipeline'], ['desk', '🖋️ writing desk'], ['published', '📬 published']]} value={tab} set={setTab} />
    </div>}>

    {tab === 'ideas' && <div className="grid">
      <Card className="s8" title="💡 blog ideas" extra={<small style={{ marginLeft: 'auto' }}>only blog posts and newsletters. Social posts stay in 💌 Social Studio</small>}>
        <AddLine placeholder="a blog or newsletter idea…" onAdd={t => add(t)} />
        {ideas.length ? <div className="ideas">{ideas.map(p => <button key={p.id} className="idea big" onClick={() => openRecord('blog', p.id)}>
            <b>{icon(p.kind)} {p.title}</b>{p.stars > 0 && <Stars n={p.stars} />}
            {p.summary && <p>{p.summary.length > 180 ? p.summary.slice(0, 180) + '…' : p.summary}</p>}
            {p.keyword && <small>🔎 {p.keyword}</small>}
          </button>)}</div>
          : <p className="empty">no blog ideas yet</p>}
      </Card>
      <div className="s4" style={{ display: 'grid', gap: 'inherit', alignContent: 'start' }}>
        <Card title="🎲 what should I write?">
          <p className="scope">pull a random idea and move it to the writing desk.</p>
          <button className="btn" disabled={!ideas.length} onClick={() => { const p = ideas[Math.floor(Math.random() * ideas.length)]; write(p); onToast(`✨ “${p.title}” is on your desk`) }}>pull one out</button>
        </Card>
        <Card title="🌟 favorites">
          {ideas.filter(p => p.stars === 3).length ? ideas.filter(p => p.stars === 3).map(p => <button key={p.id} className="link" style={{ display: 'block', textAlign: 'left', marginBottom: 4 }} onClick={() => openRecord('blog', p.id)}>{icon(p.kind)} {p.title}</button>)
            : <p className="empty">give an idea 3 stars to keep it here</p>}
        </Card>
      </div>
    </div>}

    {tab === 'pipeline' && <div className="grid"><Card className="s12" title="🗂️ pipeline" extra={<small style={{ marginLeft: 'auto' }}>click a card to keep writing</small>}>
      <div className="board">{BLOG_STATUSES.filter(s => s !== 'Idea').map(st => <div key={st} className="lane"><h3>{st}<span>{list.filter(p => p.status === st).length}</span></h3>
        {list.filter(p => p.status === st).map(p => <div key={p.id} className="chipcard">
          <b style={{ cursor: 'pointer' }} onClick={() => write(p)}>{icon(p.kind)} {p.title}</b>
          <div className="row">{p.date && <span className="scope">{niceDate(p.date)}</span>}{p.body && <span className="scope">{words(p.body)} words</span>}
            <span className="moves">
              <button aria-label="Move back" onClick={() => rows.set('blog', p.id, { status: BLOG_STATUSES[BLOG_STATUSES.indexOf(p.status) - 1] })}>←</button>
              {p.status !== 'Published' && <button aria-label="Move forward" onClick={() => rows.set('blog', p.id, { status: BLOG_STATUSES[BLOG_STATUSES.indexOf(p.status) + 1], ...(st === 'Scheduled' && !p.date ? { date: todayKey() } : {}) })}>→</button>}</span></div>
        </div>)}</div>)}</div>
    </Card></div>}

    {tab === 'desk' && <Desk posts={list.filter(p => p.status !== 'Idea')} add={() => openRecord('blog', add('untitled', { status: 'Outline' }))} />}

    {tab === 'published' && <div className="grid"><Card className="s12" title="📬 published">
      {published.length ? published.map(p => <div key={p.id} className="rel">
        <div className="count">{p.date ? new Date(p.date + 'T12:00').getDate() : '?'}<small>{p.date ? new Date(p.date + 'T12:00').toLocaleDateString(undefined, { month: 'short' }).toUpperCase() : 'NO DATE'}</small></div>
        <div className="grow"><b>{icon(p.kind)} {p.title}</b><br /><span className="scope">{p.body ? words(p.body) + ' words' : 'no text saved'}{p.keyword ? ' · 🔎 ' + p.keyword : ''}</span></div>
        {/^https?:\/\//.test(p.url) && <a className="btn ghost" href={p.url} target="_blank" rel="noreferrer">open ↗</a>}
        <button className="btn ghost" onClick={() => write(p)}>edit</button>
      </div>) : <p className="empty">nothing published yet</p>}
    </Card></div>}
  </Page>
}

function Desk({ posts, add }: { posts: BlogPost[]; add: () => void }) {
  const sorted = [...posts].sort((a, b) => b.updated.localeCompare(a.updated))
  return <div className="grid"><Card className="s12" title="🖋️ writing desk" extra={<button className="btn" style={{ marginLeft: 'auto' }} onClick={add}>+ new post</button>}>
    {sorted.length ? <div className="rec-list">{sorted.map(p => <button key={p.id} className="rec-item" onClick={() => openRecord('blog', p.id)}>
      <b>{icon(p.kind)} {p.title || 'untitled'}</b><small>{p.status}{p.date ? ' · ' + niceDate(p.date) : ''}{p.body ? ` · ${words(p.body)} words` : ''}</small>
      {(p.summary || p.body) && <p>{(p.summary || p.body).slice(0, 200)}{(p.summary || p.body).length > 200 ? '…' : ''}</p>}
    </button>)}</div> : <p className="empty">nothing on the desk. Start one from 💡 blog ideas</p>}
  </Card></div>
}
