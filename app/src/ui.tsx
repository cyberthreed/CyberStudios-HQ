import { useState, type ReactNode } from 'react'
import { daysUntil, niceDate, niceTime, todayKey, update, type Priority, type Task } from './store'
import { openRecord } from './record'

export const PRIORITIES: Priority[] = ['Very High', 'High', 'Moderate', 'Low', '']
const PRI_CLASS: Record<string, string> = { 'Very High': 'p-vh', High: 'p-h', Moderate: 'p-m', Low: 'p-l' }

export function Pri({ p }: { p: Priority }) {
  return p ? <em className={'pri ' + PRI_CLASS[p]}>{p}</em> : null
}

export function Card({ title, extra, className = '', children }: { title: ReactNode; extra?: ReactNode; className?: string; children: ReactNode }) {
  return <section className={'card glass ' + className}><h2>{title}{extra}</h2>{children}</section>
}

export function Page({ title, sub, right, children }: { title: string; sub?: string; right?: ReactNode; children: ReactNode }) {
  return <>
    <div className="page-h"><div><h1>{title}</h1>{sub && <p>{sub}</p>}</div><div className="grow" />{right}</div>
    {children}
  </>
}

/** One task line: tick box, title (editable on double-click), due date, priority, remove. */
export function TaskRow({ t, showScope }: { t: Task; showScope?: boolean }) {
  const [editing, setEditing] = useState(false)
  const late = t.due && !t.done && daysUntil(t.due) < 0
  const set = (fn: (x: Task) => void) => update(d => { const x = d.tasks.find(y => y.id === t.id); if (x) fn(x) })
  return <div className={'task' + (t.done ? ' done' : '')}>
    <button className="box" aria-label={t.done ? 'Mark not done' : 'Mark done'} onClick={() => set(x => { x.done = !x.done })}>{t.done ? '✓' : ''}</button>
    <div className="t-title" onDoubleClick={() => setEditing(true)}>
      {editing ? <input autoFocus defaultValue={t.title} onBlur={e => { const v = e.target.value.trim(); if (v) set(x => { x.title = v }); setEditing(false) }}
        onKeyDown={e => { if (e.key === 'Enter') (e.target as HTMLInputElement).blur(); if (e.key === 'Escape') setEditing(false) }} /> : t.title}
    </div>
    <div className="t-meta">
      {showScope && t.scope && <span className="scope">{t.scope}</span>}
      {t.due && <span className={'due' + (late ? ' late' : '')}>{t.due === todayKey() && t.time ? niceTime(t.time) : niceDate(t.due) + (t.time ? ' ' + niceTime(t.time) : '')}</span>}
      <Pri p={t.priority} />
      <button className="open-btn" title="Open as a page" onClick={() => openRecord('tasks', t.id)}>⤢ open</button>
      <button className="x" title="Remove" aria-label="Remove task" onClick={() => update(d => { d.tasks = d.tasks.filter(y => y.id !== t.id) })}>✕</button>
    </div>
  </div>
}

export function Stars({ n, set }: { n: number; set?: (n: number) => void }) {
  if (!set) return <span className="stars">{'★'.repeat(n)}</span>
  return <span className="stars">{[1, 2, 3].map(i => <button key={i} aria-label={i + ' stars'} onClick={e => { e.stopPropagation(); set(i) }}>{i <= n ? '★' : '☆'}</button>)}</span>
}

export const priRank = (p: Priority) => (p ? PRIORITIES.indexOf(p) : 4)

/** One column of an editable table. */
export type Col<T> = {
  key: keyof T & string; label: string
  type?: 'text' | 'long' | 'date' | 'number' | 'select' | 'check' | 'link' | 'color'
  options?: (string | [string, string])[]; width?: number | string; placeholder?: string
}

/** A spreadsheet-ish list: every cell can be edited in place, ✕ removes a row. */
export function Sheet<T extends { id: string }>({ rows, cols, onSet, onRemove, empty = 'nothing here yet', rowClass, onOpen }: {
  rows: T[]; cols: Col<T>[]; onSet: (id: string, patch: Partial<T>) => void; onRemove?: (id: string) => void; empty?: string; rowClass?: (r: T) => string
  /** Adds an "open" button on each row that opens it as its own page. */
  onOpen?: (id: string) => void
}) {
  if (!rows.length) return <p className="empty">{empty}</p>
  const cell = (r: T, c: Col<T>) => <Field row={r} col={c} onSet={onSet} />
  return <div className="sheet-wrap"><table className="sheet">
    <thead><tr>{cols.map(c => <th key={c.key} style={{ width: c.width }}>{c.label}</th>)}{onRemove && <th style={{ width: 28 }} />}</tr></thead>
    <tbody>{rows.map(r => <tr key={r.id} className={rowClass?.(r)}>{cols.map((c, i) => <td key={c.key} className={i === 0 && onOpen ? 'has-open' : undefined}>{cell(r, c)}{i === 0 && onOpen && <button className="open-btn" title="Open as a page" onClick={() => onOpen(r.id)}>⤢ open</button>}</td>)}
      {onRemove && <td><button className="x" aria-label="Remove" onClick={() => onRemove(r.id)}>✕</button></td>}</tr>)}</tbody>
  </table></div>
}

/** One editable value: the same editors the sheets use, also used on full pages. */
export function Field<T extends { id: string }>({ row: r, col: c, onSet }: { row: T; col: Col<T>; onSet: (id: string, patch: Partial<T>) => void }) {
    const v = r[c.key] as unknown
    const put = (x: unknown) => onSet(r.id, { [c.key]: x } as Partial<T>)
    switch (c.type) {
      case 'check': return <input type="checkbox" checked={!!v} onChange={e => put(e.target.checked)} aria-label={c.label} />
      case 'select': return <select className="field" value={String(v ?? '')} onChange={e => put(typeof v === 'number' ? Number(e.target.value) : e.target.value || undefined)} aria-label={c.label}>
        {(c.options || []).map(o => Array.isArray(o) ? <option key={o[0]} value={o[0]}>{o[1]}</option> : <option key={o}>{o}</option>)}</select>
      case 'date': return <input className="field" type="date" value={String(v ?? '')} onChange={e => put(e.target.value || undefined)} aria-label={c.label} />
      case 'color': return <input type="color" value={String(v || '#ff8fc8')} onChange={e => put(e.target.value)} aria-label={c.label} />
      case 'number': return <input className="field" type="number" step="any" defaultValue={v === undefined ? '' : String(v)} key={String(v)} placeholder={c.placeholder}
        onBlur={e => put(e.target.value === '' ? undefined : Number(e.target.value))} aria-label={c.label} />
      case 'link': return <span className="row" style={{ flexWrap: 'nowrap' }}><input className="field" defaultValue={String(v ?? '')} key={String(v)} placeholder={c.placeholder || 'https://…'}
        onBlur={e => put(e.target.value.trim())} aria-label={c.label} />{typeof v === 'string' && /^https?:\/\//.test(v) && <a className="link" href={v} target="_blank" rel="noreferrer" title="Open">↗</a>}</span>
      case 'long': return <textarea className="field" rows={1} defaultValue={String(v ?? '')} key={String(v)} placeholder={c.placeholder} onBlur={e => put(e.target.value)} aria-label={c.label} />
      default: return <input className="field" defaultValue={String(v ?? '')} key={String(v)} placeholder={c.placeholder} onBlur={e => put(e.target.value.trim())}
        onKeyDown={e => e.key === 'Enter' && (e.target as HTMLInputElement).blur()} aria-label={c.label} />
    }
  }

/** A one-line “type and press Enter” box for adding things. */
export function AddLine({ placeholder, onAdd, children }: { placeholder: string; onAdd: (text: string) => void; children?: ReactNode }) {
  const [v, setV] = useState('')
  const go = () => { if (v.trim()) { onAdd(v.trim()); setV('') } }
  return <div className="add"><input className="field" placeholder={placeholder} value={v} onChange={e => setV(e.target.value)} onKeyDown={e => e.key === 'Enter' && go()} />{children}<button className="btn" onClick={go}>add</button></div>
}

/** Tabs inside a room. */
export function Tabs<T extends string>({ tabs, value, set }: { tabs: [T, string][]; value: T; set: (t: T) => void }) {
  return <div className="seg">{tabs.map(([k, label]) => <button key={k} className={value === k ? 'on' : ''} onClick={() => set(k)}>{label}</button>)}</div>
}

/** Remembers which tab a room was on while HQ is open. */
export function useTab<T extends string>(room: string, first: T): [T, (t: T) => void] {
  const [t, setT] = useState<T>(() => { try { return (sessionStorage.getItem('hq-tab-' + room) as T) || first } catch { return first } })
  return [t, (x: T) => { setT(x); try { sessionStorage.setItem('hq-tab-' + room, x) } catch { /* fine */ } }]
}
