import { useState, type ReactNode } from 'react'
import { niceDate, rows, todayKey, uid, useData, type Brief } from '../store'
import { AddLine, Card } from '../ui'

/** Research briefs: long write-ups (daily engineering research, audits, reports) with a reader, a checklist and an unread dot. */
export default function Briefs({ project, pick }: { project: string; pick: ReactNode }) {
  const d = useData()
  const list = d.briefs.filter(b => !project || b.project === project).sort((a, b) => b.date.localeCompare(a.date) || (b.number ?? 0) - (a.number ?? 0))
  const [open, setOpen] = useState<string | null>(null)
  const [edit, setEdit] = useState(false)
  const cur = list.find(b => b.id === open) || list[0]
  const pname = (id?: string) => d.projects.find(p => p.id === id)
  const show = (b: Brief) => { setOpen(b.id); setEdit(false); if (!b.read) rows.set('briefs', b.id, { read: true }) }
  const done = cur ? cur.checklist.filter(c => c.done).length : 0
  return <div className="grid"><Card className="s12" title="📡 research briefs" extra={<span className="row" style={{ marginLeft: 'auto' }}>
    <span className="scope">{list.filter(b => !b.read).length} unread</span>{pick}</span>}>
    <AddLine placeholder="new brief title… (Enter to add, then paste the text in)" onAdd={title => { const id = uid(); rows.add('briefs', { id, title, project: project || undefined, date: todayKey(), summary: '', body: '', link: '', checklist: [], next: '', read: true }); setOpen(id); setEdit(true) }} />
    <div className="notes-split">
      <div className="notes-list">
        {list.map(b => <button key={b.id} className={cur?.id === b.id ? 'on' : ''} onClick={() => show(b)}>
          <b>{!b.read && <span className="dot" aria-label="unread" />}{b.number ? '#' + b.number + ' · ' : ''}{b.title}</b>
          <small>{niceDate(b.date)}{pname(b.project) ? ' · ' + pname(b.project)!.name : ''}{b.checklist.length ? ` · ${b.checklist.filter(c => c.done).length}/${b.checklist.length}` : ''}</small></button>)}
        {!list.length && <p className="empty">no briefs yet</p>}
      </div>
      {cur ? <div className="page-editor brief" key={cur.id + String(edit)}>
        {edit ? <>
          <input defaultValue={cur.title} onBlur={e => e.target.value.trim() && rows.set('briefs', cur.id, { title: e.target.value.trim() })} aria-label="Title" />
          <div className="row" style={{ marginBottom: 8 }}>
            <input className="field" type="date" value={cur.date} onChange={e => e.target.value && rows.set('briefs', cur.id, { date: e.target.value })} aria-label="Date" />
            <select className="field" value={cur.project || ''} onChange={e => rows.set('briefs', cur.id, { project: e.target.value || undefined })} aria-label="Project">
              <option value="">no project</option>{d.projects.map(p => <option key={p.id} value={p.id}>{p.emoji} {p.name}</option>)}</select>
            <input className="field" style={{ flex: 1 }} placeholder="link to the full version" defaultValue={cur.link} onBlur={e => rows.set('briefs', cur.id, { link: e.target.value.trim() })} aria-label="Link" />
          </div>
          <textarea className="field" style={{ width: '100%', minHeight: 60 }} placeholder="one-paragraph summary" defaultValue={cur.summary} onBlur={e => rows.set('briefs', cur.id, { summary: e.target.value })} aria-label="Summary" />
          <textarea defaultValue={cur.body} placeholder="the full brief (markdown works: ## headings, - lists, | tables |, ``` code)" onBlur={e => rows.set('briefs', cur.id, { body: e.target.value })} aria-label="Brief" />
          <input className="field" style={{ width: '100%', marginTop: 8 }} placeholder="what's next?" defaultValue={cur.next} onBlur={e => rows.set('briefs', cur.id, { next: e.target.value })} aria-label="Next" />
        </> : <>
          <h2 className="brief-title">{cur.number ? `#${cur.number} · ` : ''}{cur.title}</h2>
          <div className="row" style={{ marginBottom: 10 }}><span className="scope">{niceDate(cur.date)}</span>
            {pname(cur.project) && <span className="scope">{pname(cur.project)!.emoji} {pname(cur.project)!.name}</span>}
            <div className="grow" />{/^https?:\/\//.test(cur.link) && <a className="btn ghost" href={cur.link} target="_blank" rel="noreferrer">full version ↗</a>}</div>
          {cur.summary && <p className="brief-sum">{cur.summary}</p>}
          {cur.checklist.length > 0 && <div className="brief-check">
            <div className="group-h">☑️ checklist · {done}/{cur.checklist.length}</div>
            {cur.checklist.map(c => <label key={c.id} className="chk"><input type="checkbox" checked={c.done}
              onChange={() => rows.set('briefs', cur.id, { checklist: cur.checklist.map(x => x.id === c.id ? { ...x, done: !x.done } : x) })} /> <span className={c.done ? 'muted' : ''}>{c.text}</span></label>)}
          </div>}
          {cur.body ? <Markdown text={cur.body} /> : <p className="empty">no text saved. The full version is behind the link.</p>}
          {cur.next && <p className="brief-sum"><b>next:</b> {cur.next}</p>}
        </>}
        <div className="row" style={{ marginTop: 10 }}>
          {cur.body && <button className="btn ghost" onClick={() => void navigator.clipboard.writeText(cur.body)}>copy text</button>}
          <button className="btn ghost" onClick={() => rows.set('briefs', cur.id, { read: !cur.read })}>{cur.read ? 'mark unread' : 'mark read'}</button>
          <div className="grow" />
          <button className="btn ghost" onClick={() => { if (confirm(`Delete “${cur.title}”?`)) rows.remove('briefs', cur.id) }}>delete</button>
          <button className="btn" onClick={() => setEdit(!edit)}>{edit ? 'done' : 'edit'}</button>
        </div>
      </div> : <p className="empty">pick a brief</p>}
    </div>
  </Card></div>
}

/** Just enough markdown for briefs: headings, lists, checkboxes, tables, code blocks, bold, code and links. Never renders raw HTML. */
export function Markdown({ text }: { text: string }) {
  const out: ReactNode[] = []
  const lines = text.replace(/\r/g, '').split('\n')
  let i = 0
  while (i < lines.length) {
    const l = lines[i]
    if (l.startsWith('```')) {
      const code: string[] = []; i++
      while (i < lines.length && !lines[i].startsWith('```')) code.push(lines[i++])
      i++; out.push(<pre key={out.length}>{code.join('\n')}</pre>); continue
    }
    if (/^\|.*\|\s*$/.test(l)) {
      const t: string[][] = []
      while (i < lines.length && /^\|.*\|\s*$/.test(lines[i])) { if (!/^\|[\s\-:|]+\|\s*$/.test(lines[i])) t.push(lines[i].trim().slice(1, -1).split('|').map(c => c.trim())); i++ }
      out.push(<div key={out.length} className="md-table"><table><thead><tr>{t[0].map((c, j) => <th key={j}>{inline(c)}</th>)}</tr></thead>
        <tbody>{t.slice(1).map((r, k) => <tr key={k}>{r.map((c, j) => <td key={j}>{inline(c)}</td>)}</tr>)}</tbody></table></div>); continue
    }
    if (/^\s*([-*]|\d+\.) /.test(l)) {
      const items: string[] = []
      while (i < lines.length && /^\s*([-*]|\d+\.) /.test(lines[i])) items.push(lines[i++].replace(/^\s*([-*]|\d+\.) /, ''))
      out.push(<ul key={out.length}>{items.map((x, j) => <li key={j}>{inline(x.replace(/^\[[ x]\] /i, m => /x/i.test(m) ? '☑ ' : '☐ '))}</li>)}</ul>); continue
    }
    const h = l.match(/^(#{1,4}) (.*)/)
    if (h) out.push(h[1].length <= 2 ? <h3 key={out.length}>{inline(h[2])}</h3> : <h4 key={out.length}>{inline(h[2])}</h4>)
    else if (l.trim()) out.push(<p key={out.length}>{inline(l)}</p>)
    i++
  }
  return <div className="md">{out}</div>
}

function inline(s: string): ReactNode[] {
  const parts: ReactNode[] = []
  const re = /\*\*([^*]+)\*\*|`([^`]+)`|\[([^\]]+)\]\(<?(https?:\/\/[^)>\s]+)>?\)/g
  let last = 0, m: RegExpExecArray | null
  while ((m = re.exec(s))) {
    if (m.index > last) parts.push(s.slice(last, m.index))
    if (m[1]) parts.push(<b key={m.index}>{m[1]}</b>)
    else if (m[2]) parts.push(<code key={m.index}>{m[2]}</code>)
    else parts.push(<a key={m.index} href={m[4]} target="_blank" rel="noreferrer">{m[3]}</a>)
    last = m.index + m[0].length
  }
  if (last < s.length) parts.push(s.slice(last))
  return parts.map(p => typeof p === 'string' ? p.replace(/\\([|_*\\])/g, '$1') : p)
}
