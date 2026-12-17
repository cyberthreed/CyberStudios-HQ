import { useState } from 'react'
import { niceDate, rows, todayKey, uid, useData, type BlogKind, type BlogPost, type BlogStatus } from '../store'
import { AddLine, Card, Page, Stars, Tabs, useTab } from '../ui'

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
  const [open, setOpen] = useState<string | null>(null)
  const list = d.blog.filter(p => !kind || p.kind === kind)
  const ideas = list.filter(p => p.status === 'Idea').sort((a, b) => b.stars - a.stars || b.updated.localeCompare(a.updated))
  const working = list.filter(p => p.status !== 'Idea' && p.status !== 'Published')
  const published = list.filter(p => p.status === 'Published').sort((a, b) => (b.date || '').localeCompare(a.date || ''))
  const add = (title: string, patch: Partial<BlogPost> = {}) => {
    const id = uid()
    rows.add('blog', { id, title, kind: kind || 'blog', status: 'Idea', summary: '', body: '', keyword: '', meta: '', url: '', stars: 0, updated: stamp(), ...patch })
    return id
  }
  const write = (p: BlogPost) => { if (p.status === 'Idea') rows.set('blog', p.id, { status: 'Outline', updated: stamp() }); setOpen(p.id); setTab('desk') }

  return <Page title="✍️ Blog & Newsletter" sub={`${ideas.length} ideas · ${working.length} in the works · ${published.length} published`}
    right={<div className="row">
      <select className="field" value={kind} onChange={e => setKind(e.target.value as BlogKind | '')} aria-label="Type"><option value="">everything</option>{BLOG_KINDS.map(k => <option key={k[0]} value={k[0]}>{k[1]}</option>)}</select>
      <Tabs tabs={[['ideas', '💡 blog ideas'], ['pipeline', '🗂️ pipeline'], ['desk', '🖋️ writing desk'], ['published', '📬 published']]} value={tab} set={setTab} />
    </div>}>

    {tab === 'ideas' && <div className="grid">
      <Card className="s8" title="💡 blog ideas" extra={<small style={{ marginLeft: 'auto' }}>only blog posts and newsletters. Social posts stay in 💌 Social Studio</small>}>
        <AddLine placeholder="a blog or newsletter idea…" onAdd={t => add(t)} />
        {ideas.length ? <div className="ideas">{ideas.map(p => open === p.id ? <IdeaEditor key={p.id} p={p} close={() => setOpen(null)} write={() => write(p)} />
          : <button key={p.id} className="idea big" onClick={() => setOpen(p.id)}>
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
          {ideas.filter(p => p.stars === 3).length ? ideas.filter(p => p.stars === 3).map(p => <button key={p.id} className="link" style={{ display: 'block', textAlign: 'left', marginBottom: 4 }} onClick={() => setOpen(p.id)}>{icon(p.kind)} {p.title}</button>)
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

    {tab === 'desk' && <Desk posts={list.filter(p => p.status !== 'Idea')} open={open} setOpen={setOpen} add={() => add('untitled', { status: 'Outline' })} onToast={onToast} />}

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

function IdeaEditor({ p, close, write }: { p: BlogPost; close: () => void; write: () => void }) {
  const set = (patch: Partial<BlogPost>) => rows.set('blog', p.id, { ...patch, updated: stamp() })
  return <div className="editor" style={{ marginBottom: 8, gridColumn: '1 / -1' }}>
    <input className="field" style={{ width: '100%', fontWeight: 900 }} defaultValue={p.title} onBlur={e => e.target.value.trim() && set({ title: e.target.value.trim() })} aria-label="Title" />
    <div className="row" style={{ marginTop: 8 }}>
      <select className="field" value={p.kind} onChange={e => set({ kind: e.target.value as BlogKind })} aria-label="Type">{BLOG_KINDS.map(k => <option key={k[0]} value={k[0]}>{k[1]}</option>)}</select>
      <Stars n={p.stars} set={n => set({ stars: n === p.stars ? 0 : n })} />
      <input className="field" placeholder="focus keyword" defaultValue={p.keyword} onBlur={e => set({ keyword: e.target.value.trim() })} aria-label="Focus keyword" />
    </div>
    <textarea className="field" placeholder="what's it about? the angle, what to include, what not to claim…" defaultValue={p.summary} onBlur={e => set({ summary: e.target.value })} aria-label="Summary" />
    <div className="row" style={{ marginTop: 8 }}><div className="grow" />
      <button className="btn ghost" onClick={() => { if (confirm(`Delete “${p.title}”?`)) rows.remove('blog', p.id) }}>delete</button>
      <button className="btn ghost" onClick={close}>done</button>
      <button className="btn" onClick={write}>start writing →</button></div>
  </div>
}

function Desk({ posts, open, setOpen, add, onToast }: { posts: BlogPost[]; open: string | null; setOpen: (id: string) => void; add: () => string; onToast: (s: string) => void }) {
  const sorted = [...posts].sort((a, b) => b.updated.localeCompare(a.updated))
  const cur = sorted.find(p => p.id === open) || sorted[0]
  const [count, setCount] = useState<number | null>(null)
  const set = (patch: Partial<BlogPost>) => cur && rows.set('blog', cur.id, { ...patch, updated: stamp() })
  const n = count ?? (cur ? words(cur.body) : 0)
  return <div className="grid"><Card className="s12" title="🖋️ writing desk">
    <div className="notes-split">
      <div className="notes-list">
        <button className="btn" style={{ width: '100%', marginBottom: 8, textAlign: 'center' }} onClick={() => setOpen(add())}>+ new post</button>
        {sorted.map(p => <button key={p.id} className={cur?.id === p.id ? 'on' : ''} onClick={() => { setOpen(p.id); setCount(null) }}>
          <b>{icon(p.kind)} {p.title || 'untitled'}</b><small>{p.status}{p.date ? ' · ' + niceDate(p.date) : ''}</small></button>)}
        {!sorted.length && <p className="empty">nothing on the desk. Start one from 💡 blog ideas</p>}
      </div>
      {cur ? <div className="page-editor" key={cur.id}>
        <input defaultValue={cur.title} placeholder="untitled" onBlur={e => e.target.value.trim() && set({ title: e.target.value.trim() })} aria-label="Title" />
        <div className="row" style={{ marginBottom: 8 }}>
          <select className="field" value={cur.status} onChange={e => set({ status: e.target.value as BlogStatus, ...(e.target.value === 'Published' && !cur.date ? { date: todayKey() } : {}) })} aria-label="Status">{BLOG_STATUSES.map(s => <option key={s}>{s}</option>)}</select>
          <select className="field" value={cur.kind} onChange={e => set({ kind: e.target.value as BlogKind })} aria-label="Type">{BLOG_KINDS.map(k => <option key={k[0]} value={k[0]}>{k[1]}</option>)}</select>
          <input className="field" type="date" value={cur.date || ''} onChange={e => set({ date: e.target.value || undefined })} aria-label="Publish date" title="publish date (shows on the calendar)" />
          <span className="scope">{n} words · {Math.max(1, Math.round(n / 230))} min read</span>
        </div>
        <textarea defaultValue={cur.body} placeholder={cur.summary ? 'the plan: ' + cur.summary : 'start writing…'} onChange={e => setCount(words(e.target.value))} onBlur={e => set({ body: e.target.value })} aria-label="Post" />
        <div className="group-h">🔎 before it goes live</div>
        <div className="row">
          <input className="field" placeholder="focus keyword" defaultValue={cur.keyword} onBlur={e => set({ keyword: e.target.value.trim() })} aria-label="Focus keyword" />
          <input className="field" style={{ flex: 1 }} placeholder="link once it's published" defaultValue={cur.url} onBlur={e => set({ url: e.target.value.trim() })} aria-label="Published link" />
        </div>
        <textarea className="field" style={{ width: "100%", minHeight: 60, marginTop: 8 }} placeholder="meta description (the little preview under the link, about 155 characters)" defaultValue={cur.meta} onBlur={e => set({ meta: e.target.value })} aria-label="Meta description" />
        <div className="row" style={{ marginTop: 8 }}>
          {cur.body && <button className="btn ghost" onClick={() => void navigator.clipboard.writeText(cur.body).then(() => onToast('post copied 📋'))}>copy text</button>}
          <div className="grow" />
          <button className="btn ghost" onClick={() => set({ status: 'Idea' })}>back to ideas</button>
          <button className="btn ghost" onClick={() => { if (confirm(`Delete “${cur.title || 'untitled'}”?`)) rows.remove('blog', cur.id) }}>delete</button>
        </div>
      </div> : <p className="empty">pick or start a post</p>}
    </div>
  </Card></div>
}
