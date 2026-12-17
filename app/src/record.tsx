import { useState, useSyncExternalStore, type ReactNode } from 'react'
import { niceDate, update, useData, type Data, type ListKey } from './store'
import { Field, type Col } from './ui'
import { Markdown } from './pages/Briefs'
import { BLOG_KINDS, BLOG_STATUSES } from './pages/Blog'
import { STATUSES as IDEA_STATUSES, TAGS } from './pages/Ideas'
import { PROJECT_STATUSES } from './pages/Projects'
import { FORMATS, POST_STATUSES } from './pages/Social'
import { PRIORITIES } from './ui'

/** Notion-style pages: any row (a bug, an idea, a post, a brief…) opens as its own full page
 *  with its properties at the top and room to write underneath. */

type Any = Record<string, unknown> & { id: string }
type Spec = {
  room: string; roomLabel: string; icon: (r: Any, d: Data) => string
  title: string; body: string; bodyHint: string; markdown?: boolean
  props: (d: Data) => Col<Any>[]
  /** Extra bits that only make sense for this kind of page (a checklist, a word count…). */
  extra?: (r: Any, d: Data) => ReactNode
  onOpen?: (r: Any) => Partial<Any>
  touch?: () => Partial<Any>
}

const projOpts = (d: Data): [string, string][] => [['', '—'], ...d.projects.map(p => [p.id, p.emoji + ' ' + p.name] as [string, string])]
const words = (s: unknown) => (String(s || '').trim().match(/\S+/g) || []).length
const stamp = () => ({ updated: new Date().toISOString() })

export const SPECS: Partial<Record<ListKey, Spec>> = {
  tasks: { room: 'tasks', roomLabel: '🧷 Tasks', icon: r => r.done ? '✅' : '🧷', title: 'title', body: 'page', bodyHint: 'notes, steps, links…',
    props: d => [{ key: 'done', label: 'done', type: 'check' }, { key: 'due', label: 'due', type: 'date' }, { key: 'time', label: 'time', type: 'text', placeholder: '14:30' },
      { key: 'priority', label: 'priority', type: 'select', options: PRIORITIES.map(p => [p, p || '—'] as [string, string]) }, { key: 'scope', label: 'area', type: 'select', options: [['', '—'], ...d.scopes.map(s => [s, s] as [string, string])] }] },
  events: { room: 'calendar', roomLabel: '🗓️ Week & Calendar', icon: () => '🗓️', title: 'title', body: 'notes', bodyHint: 'agenda, notes, links…',
    props: () => [{ key: 'date', label: 'date', type: 'date' }, { key: 'time', label: 'time', placeholder: '14:30' }, { key: 'kind', label: 'kind', type: 'select', options: ['personal', 'release', 'dev', 'social'] }, { key: 'meeting', label: 'meeting', type: 'check' }] },
  releases: { room: 'releases', roomLabel: '🚀 Upcoming Releases', icon: r => r.done ? '✅' : '🚀', title: 'name', body: 'info', bodyHint: 'platforms, changelog, what to post…',
    props: () => [{ key: 'date', label: 'date', type: 'date' }, { key: 'done', label: 'released', type: 'check' }] },
  goals: { room: 'goals', roomLabel: '🎯 Goals', icon: r => r.done ? '✅' : '🎯', title: 'title', body: 'page', bodyHint: 'why it matters, the plan, small steps…',
    props: () => [{ key: 'area', label: 'area', type: 'select', options: ['School', 'Personal', 'Life'] }, { key: 'done', label: 'done', type: 'check' }] },
  ideas: { room: 'ideas', roomLabel: '💡 Idea Bank', icon: r => r.featured ? '📌' : '💡', title: 'name', body: 'description', bodyHint: "what is it? why now? what's the first step?",
    props: () => [{ key: 'tag', label: 'tag', type: 'select', options: TAGS }, { key: 'status', label: 'status', type: 'select', options: IDEA_STATUSES },
      { key: 'stars', label: 'stars', type: 'select', options: [['1', '★'], ['2', '★★'], ['3', '★★★']] }, { key: 'review', label: 'review on', type: 'date' }, { key: 'featured', label: 'featured', type: 'check' }, { key: 'created', label: 'created', type: 'date' }] },
  posts: { room: 'social', roomLabel: '💌 Social Studio', icon: r => FORMATS.find(f => f[0] === r.format)?.[1].split(' ')[0] || '💌', title: 'title', body: 'caption', bodyHint: 'caption, hashtags, shot list…',
    props: d => [{ key: 'status', label: 'status', type: 'select', options: POST_STATUSES }, { key: 'format', label: 'format', type: 'select', options: [['', '—'], ...FORMATS] },
      { key: 'platform', label: 'platform', type: 'select', options: [['', '—'], ...d.platforms.map(p => [p.name, p.name] as [string, string])] }, { key: 'date', label: 'date', type: 'date' }, { key: 'time', label: 'time', placeholder: '18:00' }, { key: 'jar', label: 'in the idea jar', type: 'check' }],
    extra: r => r.caption ? <CopyButton text={String(r.caption)} label="copy caption" /> : null },
  projects: { room: 'projects', roomLabel: '🍨 Projects', icon: r => String(r.emoji || '🍨'), title: 'name', body: 'notes', bodyHint: "what it is, what's next…",
    props: () => [{ key: 'emoji', label: 'icon' }, { key: 'status', label: 'status', type: 'select', options: PROJECT_STATUSES }, { key: 'platform', label: 'platform', placeholder: 'PC, Mac, web…' },
      { key: 'launch', label: 'target launch', type: 'date' }, { key: 'build', label: 'current build', placeholder: '0.7.0' }, { key: 'link', label: 'link', type: 'link' }],
    extra: (r, d) => <ProjectBits id={r.id} d={d} /> },
  features: { room: 'dev', roomLabel: '🐛 Features, Bugs & Sprints', icon: () => '✨', title: 'title', body: 'page', bodyHint: 'what it does, how it should feel, acceptance notes…',
    props: d => [{ key: 'status', label: 'status', type: 'select', options: ['backlog', 'planned', 'doing', 'done'] }, { key: 'project', label: 'project', type: 'select', options: projOpts(d) },
      { key: 'priority', label: 'priority', type: 'select', options: PRIORITIES.map(p => [p, p || '—'] as [string, string]) }, { key: 'sprint', label: 'sprint', type: 'select', options: [['', '—'], ...d.sprints.map(s => [s.id, s.name] as [string, string])] }] },
  bugs: { room: 'dev', roomLabel: '🐛 Features, Bugs & Sprints', icon: r => r.status === 'fixed' ? '✅' : '🐛', title: 'title', body: 'notes', bodyHint: 'steps to reproduce, what happened, what should happen…',
    props: d => [{ key: 'project', label: 'project', type: 'select', options: projOpts(d) }, { key: 'severity', label: 'how bad', type: 'select', options: ['critical', 'high', 'medium', 'low'] },
      { key: 'status', label: 'status', type: 'select', options: ['open', 'fixing', 'testing', 'fixed', "won't fix"] }, { key: 'found', label: 'found', type: 'date' }] },
  sprints: { room: 'dev', roomLabel: '🐛 Features, Bugs & Sprints', icon: () => '🏁', title: 'name', body: 'page', bodyHint: 'notes for this sprint…',
    props: () => [{ key: 'start', label: 'start', type: 'date' }, { key: 'end', label: 'end', type: 'date' }, { key: 'goal', label: 'goal', placeholder: 'what does done look like?' }],
    extra: (r, d) => { const f = d.features.filter(x => x.sprint === r.id); return f.length ? <div className="rec-section"><div className="group-h">✨ features in this sprint</div>{f.map(x => <OpenLink key={x.id} list="features" id={x.id}>{x.status === 'done' ? '✅' : '✨'} {x.title}</OpenLink>)}</div> : null } },
  team: { room: 'dev', roomLabel: '🐛 Features, Bugs & Sprints', icon: () => '🤝', title: 'name', body: 'notes', bodyHint: 'what they do, how to work together…',
    props: () => [{ key: 'role', label: 'role' }, { key: 'contact', label: 'contact' }] },
  briefs: { room: 'dev', roomLabel: '📡 Research briefs', icon: r => r.read ? '📡' : '🔵', title: 'title', body: 'body', bodyHint: 'the full brief (markdown works: ## headings, - lists, | tables |, ``` code)', markdown: true,
    props: d => [{ key: 'number', label: 'number', type: 'number' }, { key: 'date', label: 'date', type: 'date' }, { key: 'project', label: 'project', type: 'select', options: projOpts(d) },
      { key: 'link', label: 'full version', type: 'link' }, { key: 'read', label: 'read', type: 'check' }, { key: 'summary', label: 'summary', type: 'long' }, { key: 'next', label: 'next', type: 'long' }],
    onOpen: r => r.read ? {} : { read: true },
    extra: r => <BriefChecklist r={r} /> },
  platforms: { room: 'social', roomLabel: '💌 Social Studio', icon: () => '📱', title: 'name', body: 'page', bodyHint: 'what works here, posting times, notes…',
    props: () => [{ key: 'handle', label: 'handle' }, { key: 'link', label: 'link', type: 'link' }, { key: 'goal', label: 'goal' }] },
  copies: { room: 'social', roomLabel: '💌 Social Studio', icon: () => '📚', title: 'title', body: 'text', bodyHint: 'the text you reuse…',
    props: () => [{ key: 'tag', label: 'tag' }], extra: r => r.text ? <CopyButton text={String(r.text)} label="copy" /> : null },
  blog: { room: 'blog', roomLabel: '✍️ Blog & Newsletter', icon: r => BLOG_KINDS.find(k => k[0] === r.kind)?.[1].split(' ')[0] || '✍️', title: 'title', body: 'body', bodyHint: 'start writing…',
    props: () => [{ key: 'status', label: 'status', type: 'select', options: BLOG_STATUSES }, { key: 'kind', label: 'type', type: 'select', options: BLOG_KINDS },
      { key: 'stars', label: 'stars', type: 'select', options: [['0', '—'], ['1', '★'], ['2', '★★'], ['3', '★★★']] }, { key: 'date', label: 'publish date', type: 'date' },
      { key: 'summary', label: 'the plan', type: 'long' }, { key: 'keyword', label: 'focus keyword' }, { key: 'meta', label: 'meta description', type: 'long' }, { key: 'url', label: 'published link', type: 'link' }],
    touch: stamp,
    extra: r => <span className="scope">{words(r.body)} words · {Math.max(1, Math.round(words(r.body) / 230))} min read{r.body ? <> · <CopyButton text={String(r.body)} label="copy text" /></> : null}</span> },
  products: { room: 'shop', roomLabel: '🍓 Shop & Products', icon: () => '🍓', title: 'name', body: 'page', bodyHint: 'description, materials, listing copy…',
    props: () => [{ key: 'store', label: 'store' }, { key: 'price', label: 'price', type: 'number' }, { key: 'status', label: 'status', type: 'select', options: ['idea', 'making', 'listed', 'sold out', 'retired'] }, { key: 'stock', label: 'stock', type: 'number' }, { key: 'link', label: 'link', type: 'link' }] },
  stores: { room: 'shop', roomLabel: '🍓 Shop & Products', icon: () => '🏪', title: 'name', body: 'notes', bodyHint: 'fees, login hints (no passwords), notes…', props: () => [{ key: 'link', label: 'link', type: 'link' }] },
  clients: { room: 'shop', roomLabel: '🍓 Shop & Products', icon: () => '💼', title: 'name', body: 'notes', bodyHint: 'what they want, history, notes…', props: () => [{ key: 'contact', label: 'contact' }] },
  invoices: { room: 'shop', roomLabel: '🍓 Shop & Products', icon: r => r.paid ? '✅' : '🧾', title: 'what', body: 'page', bodyHint: 'line items, notes…',
    props: () => [{ key: 'client', label: 'client' }, { key: 'amount', label: 'amount', type: 'number' }, { key: 'date', label: 'sent', type: 'date' }, { key: 'due', label: 'due', type: 'date' }, { key: 'paid', label: 'paid', type: 'check' }] },
  books: { room: 'books', roomLabel: '📖 Books', icon: () => '📖', title: 'title', body: 'notes', bodyHint: 'thoughts, quotes, notes…',
    props: () => [{ key: 'author', label: 'author' }, { key: 'status', label: 'status', type: 'select', options: ['want to read', 'reading', 'finished', 'dropped'] }, { key: 'page', label: 'on page', type: 'number' }, { key: 'pages', label: 'pages', type: 'number' },
      { key: 'started', label: 'started', type: 'date' }, { key: 'finished', label: 'finished', type: 'date' }, { key: 'rating', label: 'rating', type: 'select', options: [['0', '—'], ['1', '★'], ['2', '★★'], ['3', '★★★'], ['4', '★★★★'], ['5', '★★★★★']] }] },
  notes: { room: 'notes', roomLabel: '📝 Notes', icon: r => r.pinned ? '📌' : r.sticky ? '🗒️' : '📄', title: 'title', body: 'body', bodyHint: 'start writing…',
    props: () => [{ key: 'pinned', label: 'pinned', type: 'check' }, { key: 'sticky', label: 'sticky note', type: 'check' }, { key: 'color', label: 'color', type: 'color' }], touch: stamp },
}

// ---- which page is open (one at a time, like Notion) ----
type Open = { list: ListKey; id: string } | null
let open: Open = (() => { try { return JSON.parse(sessionStorage.getItem('hq-record') || 'null') } catch { return null } })()
const subs = new Set<() => void>()
const setOpen = (o: Open) => { open = o; try { sessionStorage.setItem('hq-record', JSON.stringify(o)) } catch { /* fine */ } subs.forEach(f => f()) }
export const openRecord = (list: ListKey, id: string) => {
  const spec = SPECS[list]
  if (spec?.onOpen) update(d => { const r = (d[list] as unknown as Any[]).find(x => x.id === id); if (r) Object.assign(r, spec.onOpen!(r)) })
  setOpen({ list, id }); document.querySelector('.main')?.scrollTo({ top: 0 })
}
export const closeRecord = () => setOpen(null)
export const useOpenRecord = () => useSyncExternalStore(cb => { subs.add(cb); return () => subs.delete(cb) }, () => open)

/** A link that opens another row's page. */
export function OpenLink({ list, id, children }: { list: ListKey; id: string; children: ReactNode }) {
  return <button className="link rec-link" onClick={() => openRecord(list, id)}>{children}</button>
}

/** The little "open" button that shows on hover in lists and boards. */
export function OpenButton({ list, id }: { list: ListKey; id: string }) {
  return <button className="open-btn" title="Open as a page" onClick={e => { e.stopPropagation(); openRecord(list, id) }}>⤢ open</button>
}

function CopyButton({ text, label }: { text: string; label: string }) {
  const [done, setDone] = useState(false)
  return <button className="link" onClick={() => void navigator.clipboard.writeText(text).then(() => { setDone(true); setTimeout(() => setDone(false), 1500) })}>{done ? 'copied 📋' : label}</button>
}

/** The page itself. */
export function RecordPage({ go }: { go: (p: string) => void }) {
  const d = useData()
  const o = useOpenRecord()
  const spec = o && SPECS[o.list]
  const r = o && (d[o.list] as unknown as Any[]).find(x => x.id === o.id)
  const [reading, setReading] = useState(true)
  if (!o || !spec || !r) return null
  const set = (patch: Partial<Any>) => update(x => { const y = (x[o.list] as unknown as Any[]).find(z => z.id === o.id); if (y) Object.assign(y, patch, spec.touch?.()) })
  const body = String(r[spec.body] ?? '')
  const showMd = spec.markdown && reading && body.trim()
  const del = () => { if (confirm(`Delete “${r[spec.title] || 'untitled'}”?`)) { closeRecord(); update(x => { (x[o.list] as unknown as Any[]) = (x[o.list] as unknown as Any[]).filter(z => z.id !== o.id) }) } }
  const props = spec.props(d)
  return <article className="record" key={o.list + o.id}>
    <nav className="crumbs">
      <button className="link" onClick={closeRecord}>← back</button>
      <span>·</span><button className="link" onClick={() => { closeRecord(); go(spec.room) }}>{spec.roomLabel}</button>
      <span>/</span><span className="here">{String(r[spec.title] || 'untitled')}</span>
      <span className="grow" /><button className="link" onClick={del}>delete</button>
    </nav>
    <div className="rec-icon">{spec.icon(r, d)}</div>
    <textarea className="rec-title" rows={1} defaultValue={String(r[spec.title] ?? '')} placeholder="untitled" aria-label="Title"
      ref={t => { if (t) { t.style.height = 'auto'; t.style.height = t.scrollHeight + 'px' } }}
      onInput={e => { const t = e.currentTarget; t.style.height = 'auto'; t.style.height = t.scrollHeight + 'px' }}
      onBlur={e => e.target.value.trim() !== r[spec.title] && e.target.value.trim() && set({ [spec.title]: e.target.value.trim() })}
      onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); e.currentTarget.blur() } }} />
    <div className="rec-props">{props.map(c => <div key={c.key} className="rec-prop">
      <label>{c.label}</label>
      <div><Field row={r} col={c} onSet={(_, p) => set(p as Partial<Any>)} /></div>
    </div>)}</div>
    {spec.extra && <div className="rec-extra">{spec.extra(r, d)}</div>}
    <hr className="rec-rule" />
    {spec.markdown && body.trim() && <div className="row" style={{ justifyContent: 'flex-end' }}><button className="link" onClick={() => setReading(!reading)}>{reading ? '✎ edit text' : '👁 read'}</button></div>}
    {showMd ? <div className="rec-read" onDoubleClick={() => setReading(false)}><Markdown text={body} /></div>
      : <AutoText value={body} placeholder={spec.bodyHint} onSave={v => v !== body && set({ [spec.body]: v })} />}
    {'updated' in r && typeof r.updated === 'string' && <p className="scope rec-foot">edited {niceDate(r.updated.slice(0, 10))}</p>}
  </article>
}

/** A borderless writing area that grows with its text, like a Notion page. */
function AutoText({ value, placeholder, onSave }: { value: string; placeholder: string; onSave: (v: string) => void }) {
  const grow = (t: HTMLTextAreaElement | null) => { if (t) { t.style.height = 'auto'; t.style.height = t.scrollHeight + 'px' } }
  return <textarea className="rec-body" ref={grow} defaultValue={value} placeholder={placeholder} aria-label="Page"
    onInput={e => grow(e.currentTarget)} onBlur={e => onSave(e.target.value)} />
}

function BriefChecklist({ r }: { r: Any }) {
  const list = (r.checklist || []) as { id: string; text: string; done: boolean }[]
  if (!list.length) return null
  const toggle = (id: string) => update(d => { const b = d.briefs.find(x => x.id === r.id); if (b) b.checklist = b.checklist.map(c => c.id === id ? { ...c, done: !c.done } : c) })
  return <div className="rec-section brief-check"><div className="group-h">☑️ checklist · {list.filter(c => c.done).length}/{list.length}</div>
    {list.map(c => <label key={c.id} className="chk"><input type="checkbox" checked={c.done} onChange={() => toggle(c.id)} /> <span className={c.done ? 'muted' : ''}>{c.text}</span></label>)}</div>
}

function ProjectBits({ id, d }: { id: string; d: Data }) {
  const f = d.features.filter(x => x.project === id), b = d.bugs.filter(x => x.project === id && x.status !== 'fixed' && x.status !== "won't fix"), br = d.briefs.filter(x => x.project === id)
  if (!f.length && !b.length && !br.length) return null
  return <div className="rec-section rec-cols">
    {f.length > 0 && <div><div className="group-h">✨ features · {f.filter(x => x.status === 'done').length}/{f.length} done</div>{f.slice(0, 12).map(x => <OpenLink key={x.id} list="features" id={x.id}>{x.status === 'done' ? '✅' : '✨'} {x.title}</OpenLink>)}</div>}
    {b.length > 0 && <div><div className="group-h">🐛 open bugs · {b.length}</div>{b.slice(0, 12).map(x => <OpenLink key={x.id} list="bugs" id={x.id}>🐛 {x.title}</OpenLink>)}</div>}
    {br.length > 0 && <div><div className="group-h">📡 briefs · {br.length}</div>{[...br].sort((a, c) => c.date.localeCompare(a.date)).slice(0, 6).map(x => <OpenLink key={x.id} list="briefs" id={x.id}>{x.number ? '#' + x.number + ' ' : ''}{x.title}</OpenLink>)}</div>}
  </div>
}
