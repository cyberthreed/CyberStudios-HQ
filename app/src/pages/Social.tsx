import { useState } from 'react'
import { niceDate, niceTime, rows, todayKey, uid, useData, type BrandItem, type Copy, type Platform, type Post, type PostFormat, type PostStatus } from '../store'
import { AddLine, Card, Page, Sheet, Tabs, useTab } from '../ui'

export const POST_STATUSES: PostStatus[] = ['Idea', 'Brainstorming', 'Drafting', 'Ready', 'Scheduled', 'Published']
export const FORMATS: [PostFormat, string][] = [['post', '🖼️ post'], ['carousel', '🎠 carousel'], ['story', '⭕ story'], ['reel', '🎬 reel'], ['video', '📹 video'], ['thread', '🧵 thread']]
const fmt = (f?: PostFormat) => FORMATS.find(x => x[0] === f)?.[1].split(' ')[0] || '💌'

/** Social Studio: the posting diary, the idea jar, the postbox and your brand kit. */
export default function Social({ onToast }: { onToast: (s: string) => void }) {
  const d = useData()
  const [tab, setTab] = useTab<'diary' | 'jar' | 'postbox' | 'brand'>('social', 'diary')
  const [open, setOpen] = useState<string | null>(null)
  const [platform, setPlatform] = useState('')
  const posts = d.posts.filter(p => !platform || p.platform === platform)
  const newPost = (title: string, patch: Partial<Post> = {}) => { const id = uid(); rows.add('posts', { id, title, status: 'Idea', ...patch }); return id }
  const card = (p: Post) => open === p.id ? <PostEditor key={p.id} p={p} close={() => setOpen(null)} />
    : <div key={p.id} className="chipcard" onDoubleClick={() => setOpen(p.id)}>
      <b>{fmt(p.format)} {p.title}</b>
      <div className="row">{p.platform && <span className="pill">{p.platform}</span>}{p.date && <span className="scope">{niceDate(p.date)}{p.time ? ' ' + niceTime(p.time) : ''}</span>}
        <span className="moves"><button aria-label="Edit" onClick={() => setOpen(p.id)}>✎</button>
          {p.status !== 'Idea' && <button aria-label="Move back" onClick={() => rows.set('posts', p.id, { status: POST_STATUSES[POST_STATUSES.indexOf(p.status) - 1] })}>←</button>}
          {p.status !== 'Published' && <button aria-label="Move forward" onClick={() => rows.set('posts', p.id, { status: POST_STATUSES[POST_STATUSES.indexOf(p.status) + 1] })}>→</button>}</span></div>
    </div>
  const pickPlatform = <select className="field" value={platform} onChange={e => setPlatform(e.target.value)} aria-label="Platform">
    <option value="">every platform</option>{d.platforms.map(p => <option key={p.id} value={p.name}>{p.name}</option>)}</select>
  const jar = d.posts.filter(p => p.status === 'Idea' || p.status === 'Brainstorming')
  const box = d.posts.filter(p => p.status === 'Ready' || p.status === 'Scheduled').sort((a, b) => (a.date || '9999').localeCompare(b.date || '9999') || (a.time || '').localeCompare(b.time || ''))

  return <Page title="💌 Social Studio" sub={`${jar.length} in the idea jar · ${box.length} in the postbox · ${d.posts.filter(p => p.status === 'Published').length} posted`}
    right={<Tabs tabs={[['diary', '📔 posting diary'], ['jar', '🫙 idea jar'], ['postbox', '📮 postbox'], ['brand', '👗 brand kit']]} value={tab} set={setTab} />}>
    {tab === 'diary' && <div className="grid"><Card className="s12" title="📔 posting diary" extra={<span className="row" style={{ marginLeft: 'auto' }}><small>double-click a card to edit</small>{pickPlatform}</span>}>
      <AddLine placeholder="new post idea… (the brain dump sends posts here too)" onAdd={t => newPost(t, { platform: platform || undefined })} />
      <div className="board">{POST_STATUSES.map(st => <div key={st} className="lane"><h3>{st}<span>{posts.filter(p => p.status === st).length}</span></h3>
        {posts.filter(p => p.status === st).map(card)}</div>)}</div>
    </Card></div>}

    {tab === 'jar' && <div className="grid">
      <Card className="s8" title="🫙 the idea jar" extra={<small>half-baked post ideas live here</small>}>
        <AddLine placeholder="drop an idea in the jar…" onAdd={t => newPost(t)} />
        {jar.length ? <div className="ideas">{jar.map(p => open === p.id ? <PostEditor key={p.id} p={p} close={() => setOpen(null)} />
          : <button key={p.id} className="idea" onClick={() => setOpen(p.id)}><b>{fmt(p.format)} {p.title}</b><small>{p.status}{p.platform ? ' · ' + p.platform : ''}</small></button>)}</div>
          : <p className="empty">the jar is empty</p>}
      </Card>
      <Card className="s4" title="🎲 no idea what to post?">
        <p className="scope">pull a random idea out of the jar and start drafting it.</p>
        <button className="btn" disabled={!jar.length} onClick={() => { const p = jar[Math.floor(Math.random() * jar.length)]; rows.set('posts', p.id, { status: 'Drafting' }); setOpen(p.id); onToast(`✨ “${p.title}” is now drafting`) }}>pull one out</button>
      </Card>
    </div>}

    {tab === 'postbox' && <div className="grid"><Card className="s12" title="📮 postbox" extra={<small>ready and scheduled posts, soonest first. Dated posts show on the calendar.</small>}>
      {box.length ? box.map(p => open === p.id ? <PostEditor key={p.id} p={p} close={() => setOpen(null)} /> : <div key={p.id} className="rel">
        <div className="count">{p.date ? new Date(p.date + 'T12:00').getDate() : '?'}<small>{p.date ? new Date(p.date + 'T12:00').toLocaleDateString(undefined, { month: 'short' }).toUpperCase() : 'NO DATE'}</small></div>
        <div className="grow"><b>{fmt(p.format)} {p.title}</b><br /><span className="scope">{p.status}{p.platform ? ' · ' + p.platform : ''}{p.time ? ' · ' + niceTime(p.time) : ''}{p.date && p.date < todayKey() ? ' · ⚠️ date passed' : ''}</span>
          {p.caption && <p className="scope" style={{ whiteSpace: 'pre-wrap', margin: '4px 0 0' }}>{p.caption.length > 160 ? p.caption.slice(0, 160) + '…' : p.caption}</p>}</div>
        {p.caption && <button className="btn ghost" onClick={() => void navigator.clipboard.writeText(p.caption!).then(() => onToast('caption copied 📋'))}>copy caption</button>}
        <button className="btn ghost" onClick={() => setOpen(p.id)}>edit</button>
        <button className="btn" onClick={() => { rows.set('posts', p.id, { status: 'Published', date: p.date || todayKey() }); onToast('posted! 🎉') }}>posted ✓</button>
      </div>) : <p className="empty">nothing ready to post. Move posts to “Ready” in the diary.</p>}
    </Card></div>}

    {tab === 'brand' && <Brand onToast={onToast} />}
  </Page>
}

function PostEditor({ p, close }: { p: Post; close: () => void }) {
  const d = useData()
  const set = (patch: Partial<Post>) => rows.set('posts', p.id, patch)
  return <div className="editor" style={{ marginBottom: 8 }}>
    <input className="field" style={{ width: '100%', fontWeight: 900 }} defaultValue={p.title} onBlur={e => e.target.value.trim() && set({ title: e.target.value.trim() })} aria-label="Title" />
    <div className="row" style={{ marginTop: 8 }}>
      <select className="field" value={p.status} onChange={e => set({ status: e.target.value as PostStatus })} aria-label="Status">{POST_STATUSES.map(s => <option key={s}>{s}</option>)}</select>
      <select className="field" value={p.format || ''} onChange={e => set({ format: (e.target.value || undefined) as PostFormat })} aria-label="Format"><option value="">format…</option>{FORMATS.map(f => <option key={f[0]} value={f[0]}>{f[1]}</option>)}</select>
      <select className="field" value={p.platform || ''} onChange={e => set({ platform: e.target.value || undefined })} aria-label="Platform"><option value="">platform…</option>{d.platforms.map(x => <option key={x.id}>{x.name}</option>)}</select>
      <input className="field" type="date" value={p.date || ''} onChange={e => set({ date: e.target.value || undefined })} aria-label="Date" />
      <input className="field" type="time" value={p.time || ''} onChange={e => set({ time: e.target.value || undefined })} aria-label="Time" />
    </div>
    <textarea className="field" placeholder="caption, hashtags, shot list…" defaultValue={p.caption || ''} onBlur={e => set({ caption: e.target.value })} aria-label="Caption" />
    <div className="row" style={{ marginTop: 8 }}>{!d.platforms.length && <span className="scope">add your platforms in 👗 brand kit</span>}<div className="grow" />
      <button className="btn ghost" onClick={() => { if (confirm(`Delete “${p.title}”?`)) rows.remove('posts', p.id) }}>delete</button>
      <button className="btn" onClick={close}>done</button></div>
  </div>
}

function Brand({ onToast }: { onToast: (s: string) => void }) {
  const d = useData()
  const kinds: [BrandItem['kind'], string, string][] = [['color', '🎨 colors', 'a color name or hex…'], ['font', '🔤 fonts', 'font name…'], ['vibe', '✨ vibe words', 'dreamy, chaotic, y2k…'], ['rule', '📏 rules', 'always / never…']]
  return <div className="grid">
    <Card className="s12" title="📱 platforms" extra={<small>these show up when you plan posts</small>}>
      <AddLine placeholder="platform (Instagram, TikTok, YouTube…)" onAdd={name => rows.add('platforms', { id: uid(), name, handle: '', link: '', goal: '' }, false)} />
      <Sheet<Platform> rows={d.platforms} cols={[{ key: 'name', label: 'platform' }, { key: 'handle', label: 'handle', placeholder: '@you' }, { key: 'link', label: 'link', type: 'link' }, { key: 'goal', label: 'goal', placeholder: '3 posts a week…' }]}
        onSet={(id, p) => rows.set('platforms', id, p)} onRemove={id => rows.remove('platforms', id)} empty="no platforms yet" />
    </Card>
    <Card className="s6" title="👗 brand wardrobe">
      {kinds.map(([k, label, ph]) => <div key={k}>
        <div className="group-h">{label}</div>
        {k === 'color' ? <div className="grid2">{d.brand.filter(b => b.kind === 'color').map(b => <div key={b.id}>
          <label><div className="swatch-big" style={{ background: b.value }} /><input type="color" hidden value={/^#[0-9a-f]{6}$/i.test(b.value) ? b.value : '#ff8fc8'} onChange={e => rows.set('brand', b.id, { value: e.target.value })} /></label>
          <div className="row" style={{ flexWrap: 'nowrap' }}><input className="field" style={{ flex: 1, padding: '3px 6px' }} defaultValue={b.note || b.value} key={b.value} onBlur={e => rows.set('brand', b.id, { note: e.target.value })} aria-label="Color name" />
            <button className="x" style={{ opacity: 1 }} aria-label="Remove color" onClick={() => rows.remove('brand', b.id)}>✕</button></div></div>)}
          <button className="btn ghost" onClick={() => rows.add('brand', { id: uid(), kind: 'color', value: '#ff8fc8', note: '' }, false)}>+ color</button></div>
          : <><div className="chips" style={{ marginBottom: 6 }}>{d.brand.filter(b => b.kind === k).map(b => <button key={b.id} title="click to remove" style={k === 'font' ? { fontFamily: b.value } : undefined}
            onClick={() => rows.remove('brand', b.id)}>{b.value} ✕</button>)}</div>
            <AddLine placeholder={ph} onAdd={value => rows.add('brand', { id: uid(), kind: k, value, note: '' }, false)} /></>}
      </div>)}
    </Card>
    <Card className="s6" title="📚 master copy library" extra={<small>bios, hashtags, captions you reuse</small>}>
      <AddLine placeholder="name it (bio, hashtag set, link-in-bio…)" onAdd={title => rows.add('copies', { id: uid(), title, text: '', tag: '' })} />
      {d.copies.length ? d.copies.map((c: Copy) => <div key={c.id} className="copy" style={{ marginBottom: 8 }}>
        <div className="row" style={{ flexWrap: 'nowrap' }}><input defaultValue={c.title} onBlur={e => e.target.value.trim() && rows.set('copies', c.id, { title: e.target.value.trim() })} aria-label="Name" />
          <button className="btn ghost" onClick={() => void navigator.clipboard.writeText(c.text).then(() => onToast('copied 📋'))}>copy</button>
          <button className="x" style={{ opacity: 1 }} aria-label="Remove" onClick={() => { if (confirm(`Remove “${c.title}”?`)) rows.remove('copies', c.id) }}>✕</button></div>
        <textarea defaultValue={c.text} placeholder="the text…" onBlur={e => rows.set('copies', c.id, { text: e.target.value })} aria-label="Text" />
      </div>) : <p className="empty">nothing saved yet</p>}
    </Card>
  </div>
}
