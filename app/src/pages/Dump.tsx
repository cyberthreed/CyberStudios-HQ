import { useMemo, useState } from 'react'
import { fileSorted } from '../file'
import { KIND_EMOJI, sortDump, type Sorted, type SortedKind } from '../sort'
import { niceDate, niceTime, update, useData } from '../store'
import { Card, Page, Pri } from '../ui'

const KINDS = Object.keys(KIND_EMOJI) as SortedKind[]
const WHERE: Record<SortedKind, string> = { task: 'Tasks', post: 'Social Studio', blog: 'Blog & Newsletter', idea: 'Idea Bank', grocery: 'groceries', habit: 'Routines', event: 'Calendar' }

/** The brain dump box: type (or talk with Win+H), see how HQ sorted it, fix anything, then file it all. */
export function DumpBox({ big, onToast }: { big?: boolean; onToast: (s: string) => void }) {
  const d = useData()
  const text = d.dumpDraft
  const setText = (v: string) => update(x => { x.dumpDraft = v })
  const auto = useMemo(() => sortDump(text), [text])
  const [fixes, setFixes] = useState<Record<number, SortedKind | null>>({})
  const items = auto.map((s, i) => (i in fixes ? (fixes[i] ? { ...s, kind: fixes[i]! } : null) : s)).filter((x): x is Sorted => !!x)

  const file = () => {
    if (!items.length) return
    fileSorted(items)
    const counts = KINDS.map(k => [k, items.filter(i => i.kind === k).length] as const).filter(([, n]) => n)
    onToast('filed ✨ ' + counts.map(([k, n]) => `${n} ${n > 1 ? (k === 'grocery' ? 'groceries' : k + 's') : k}`).join(', '))
    update(x => { x.dumpDraft = '' })
    setFixes({})
  }

  return <section className={'card glass dump' + (big ? ' big' : '')}>
    <h2>💭 brain dump <small>commas or new lines between thoughts · !high · friday · 7pm · idea: … · buy …</small></h2>
    <textarea value={text} onChange={e => { setText(e.target.value); setFixes({}) }} placeholder="everything in your head, all at once…"
      onKeyDown={e => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) file() }} />
    <div className="dump-row">
      <span className="scope">{items.length ? `HQ found ${items.length} thing${items.length > 1 ? 's' : ''}. Click a label to change it.` : 'tip: Win+H lets you talk instead of type'}</span>
      <div className="grow" />
      <button className="btn" disabled={!items.length} onClick={file} title="Ctrl+Enter">✨ sort it</button>
    </div>
    {auto.length > 0 && <div className="sorted">
      {auto.map((s, i) => {
        const kind = i in fixes ? fixes[i] : s.kind
        if (!kind) return null
        return <span key={i} className="tag" title={'goes to ' + WHERE[kind]}>
          {KIND_EMOJI[kind]}
          <select value={kind} aria-label="What this is" onChange={e => setFixes(f => ({ ...f, [i]: e.target.value as SortedKind }))}>
            {KINDS.map(k => <option key={k} value={k}>{k}</option>)}
          </select>
          {s.text}{s.date && ' · ' + niceDate(s.date)}{s.time && ' ' + niceTime(s.time)}
          {s.priority && <Pri p={s.priority} />}
          <button className="x" aria-label="Leave this one out" onClick={() => setFixes(f => ({ ...f, [i]: null }))}>✕</button>
        </span>
      })}
    </div>}
  </section>
}

export default function Dump({ onToast }: { onToast: (s: string) => void }) {
  const d = useData()
  return <Page title="💭 Brain Dump" sub="get it out of your head; HQ puts it where it goes">
    <div className="grid">
      <div className="s8"><DumpBox big onToast={onToast} /></div>
      <Card className="s4" title="how it sorts">
        <div className="scope" style={{ fontSize: 12.5, lineHeight: 1.7 }}>
          🧷 <b>task</b>: anything else · “finish the notes !high”<br />
          💌 <b>post</b>: “post the skin reel tomorrow 7pm”<br />
          💡 <b>idea</b>: “idea: cat plushie” or ends in “??”<br />
          🛒 <b>grocery</b>: “buy oat milk”<br />
          🌸 <b>habit</b>: “read 20 pages daily”<br />
          🗓️ <b>event</b>: “nails 2pm thursday”<br /><br />
          dates: today, tomorrow, friday, next tue, dec 20, 12/20, in 3 days<br />
          priority: !vh · !high · !mod · !low (or !!! / !!)<br />
          from anywhere: <b>Ctrl+Space</b> opens a tiny dump box
        </div>
      </Card>
      <Card className="s12" title="🛒 groceries" extra={<small>{d.groceries.filter(g => !g.done).length} to get</small>}>
        <Groceries />
      </Card>
    </div>
  </Page>
}

export function Groceries() {
  const d = useData()
  const [name, setName] = useState('')
  const add = () => { if (name.trim()) { update(x => { x.groceries.unshift({ id: crypto.randomUUID(), name: name.trim(), done: false }) }); setName('') } }
  return <>
    <div className="add"><input className="field" placeholder="add to the list…" value={name} onChange={e => setName(e.target.value)} onKeyDown={e => e.key === 'Enter' && add()} /><button className="btn" onClick={add}>add</button>
      {d.groceries.some(g => g.done) && <button className="btn ghost" onClick={() => update(x => { x.groceries = x.groceries.filter(g => !g.done) })}>clear got ones</button>}</div>
    {d.groceries.length ? <div className="ideas">{d.groceries.map(g => <div key={g.id} className={'task' + (g.done ? ' done' : '')} style={{ borderBottom: 0 }}>
      <button className="box" aria-label={g.done ? 'Not got yet' : 'Got it'} onClick={() => update(x => { const y = x.groceries.find(z => z.id === g.id); if (y) y.done = !y.done })}>{g.done ? '✓' : ''}</button>
      <span className="t-title">{g.name}</span>
      <button className="x" aria-label="Remove" onClick={() => update(x => { x.groceries = x.groceries.filter(z => z.id !== g.id) })}>✕</button>
    </div>)}</div> : <p className="empty">the list is empty</p>}
  </>
}
