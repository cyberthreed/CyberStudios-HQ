import { type ReactNode } from 'react'
import { niceDate, rows, todayKey, uid, useData } from '../store'
import { openRecord } from '../record'
import { AddLine, Card } from '../ui'

/** Research briefs: long write-ups (daily engineering research, audits, reports) with a reader, a checklist and an unread dot. */
export default function Briefs({ project, pick }: { project: string; pick: ReactNode }) {
  const d = useData()
  const list = d.briefs.filter(b => !project || b.project === project).sort((a, b) => b.date.localeCompare(a.date) || (b.number ?? 0) - (a.number ?? 0))
  const pname = (id?: string) => d.projects.find(p => p.id === id)
  return <div className="grid"><Card className="s12" title="📡 research briefs" extra={<span className="row" style={{ marginLeft: 'auto' }}>
    <span className="scope">{list.filter(b => !b.read).length} unread</span>{pick}</span>}>
    <AddLine placeholder="new brief title… (Enter to add, then paste the text in)" onAdd={title => { const id = uid(); rows.add('briefs', { id, title, project: project || undefined, date: todayKey(), summary: '', body: '', link: '', checklist: [], next: '', read: true }); openRecord('briefs', id) }} />
    {list.length ? <div className="rec-list">{list.map(b => <button key={b.id} className="rec-item" onClick={() => openRecord('briefs', b.id)}>
      <b>{!b.read && <span className="dot" aria-label="unread" />}{b.number ? '#' + b.number + ' · ' : ''}{b.title}</b>
      <small>{niceDate(b.date)}{pname(b.project) ? ' · ' + pname(b.project)!.name : ''}{b.checklist.length ? ` · ☑️ ${b.checklist.filter(c => c.done).length}/${b.checklist.length}` : ''}</small>
      {b.summary && <p>{b.summary.length > 220 ? b.summary.slice(0, 220) + '…' : b.summary}</p>}
    </button>)}</div> : <p className="empty">no briefs yet</p>}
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
