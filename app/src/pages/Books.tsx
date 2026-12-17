import { useState } from 'react'
import { niceDate, rows, todayKey, uid, update, useData, type BookStatus, type Reading } from '../store'
import { Card, Page } from '../ui'
import { openRecord } from '../record'

const READ_HABIT = /read|book|pages/i

/** Pages read today across every book. */
export const pagesToday = (books: Reading[]) => books.reduce((n, b) => n + (b.log[todayKey()] || 0), 0)

/** Logs pages for a book. Hitting the daily goal ticks your reading habit in Routines (if you have one). */
function logPages(b: Reading, n: number, goal: number) {
  update(x => {
    const y = x.books.find(z => z.id === b.id)
    if (!y) return
    const t = todayKey()
    y.page = Math.max(0, Math.min(y.pages || Infinity, y.page + n))
    y.log[t] = Math.max(0, (y.log[t] || 0) + n)
    if (!y.started) y.started = t
    if (y.status === 'want to read') y.status = 'reading'
    if (y.pages && y.page >= y.pages) { y.status = 'finished'; y.finished = t }
    const habit = x.routines.find(r => READ_HABIT.test(r.name))
    if (habit && pagesToday(x.books) >= goal && !habit.log.includes(t)) habit.log.push(t)
  })
}

/** Books: reading list, what you're reading, what you finished, and a pages-a-day goal. */
export default function Books({ go }: { go: (p: string) => void }) {
  const d = useData()
  const [title, setTitle] = useState('')
  const [author, setAuthor] = useState('')
  const [pages, setPages] = useState('')
  const add = (status: BookStatus = 'want to read') => {
    if (!title.trim()) return
    rows.add('books', { id: uid(), title: title.trim(), author: author.trim(), status, pages: Number(pages) || 0, page: 0, rating: 0, log: {}, started: status === 'reading' ? todayKey() : undefined })
    setTitle(''); setAuthor(''); setPages('')
  }
  const today = pagesToday(d.books)
  const habit = d.routines.find(r => READ_HABIT.test(r.name))
  const year = todayKey().slice(0, 4)
  const by = (s: BookStatus) => d.books.filter(b => b.status === s)

  return <Page title="📖 Books" sub={`${by('finished').filter(b => (b.finished || '').startsWith(year)).length} finished this year · ${by('reading').length} reading now`}>
    <div className="grid">
      <Card className="s4" title="📏 pages today">
        <div className="stats"><div className="stat"><b>{today} / {d.pagesGoal}</b><small>pages {today >= d.pagesGoal ? '🎉' : ''}</small></div></div>
        <div className="bar" style={{ height: 10, margin: '10px 0' }}><i style={{ width: Math.min(100, (today / Math.max(1, d.pagesGoal)) * 100) + '%' }} /></div>
        <label className="scope">daily goal <input className="field" type="number" min={1} style={{ width: 70 }} value={d.pagesGoal} onChange={e => update(x => { x.pagesGoal = Math.max(1, Number(e.target.value) || 20) })} /> pages</label>
        <p className="scope">{habit ? <>hitting the goal ticks <b>{habit.emoji} {habit.name}</b> in your routines.</>
          : <>add a habit with “read” in its name and the goal will tick it for you. <button className="link" onClick={() => { update(x => { x.routines.push({ id: uid(), emoji: '📖', name: `read ${x.pagesGoal} pages`, log: [] }) }); }}>add it now</button></>}</p>
      </Card>

      <Card className="s8" title="➕ add a book">
        <div className="add">
          <input className="field" placeholder="title" value={title} onChange={e => setTitle(e.target.value)} onKeyDown={e => e.key === 'Enter' && add()} aria-label="Title" />
          <input className="field" style={{ flex: '1 1 140px' }} placeholder="author" value={author} onChange={e => setAuthor(e.target.value)} onKeyDown={e => e.key === 'Enter' && add()} aria-label="Author" />
          <input className="field" style={{ width: 90, flex: 'none' }} type="number" placeholder="pages" value={pages} onChange={e => setPages(e.target.value)} aria-label="Pages" />
          <button className="btn ghost" onClick={() => add('want to read')}>to read list</button>
          <button className="btn" onClick={() => add('reading')}>reading now</button>
        </div>
      </Card>

      <Card className="s12" title="📚 reading now">
        {by('reading').length ? <div className="tiles">{by('reading').map(b => <BookTile key={b.id} b={b} goal={d.pagesGoal} />)}</div> : <p className="empty">not reading anything right now</p>}
      </Card>
      <Card className="s6" title="🔖 want to read" extra={<small>{by('want to read').length}</small>}>
        {by('want to read').map(b => <div key={b.id} className="rel"><div className="grow clicky" onClick={() => openRecord('books', b.id)}><b>{b.title}</b><br /><span className="scope">{b.author}{b.pages ? ` · ${b.pages} pages` : ''}</span></div>
          <button className="btn ghost" onClick={() => rows.set('books', b.id, { status: 'reading', started: todayKey() })}>start</button>
          <button className="x" aria-label="Remove" onClick={() => rows.remove('books', b.id)}>✕</button></div>)}
        {!by('want to read').length && <p className="empty">your list is empty</p>}
      </Card>
      <Card className="s6" title="✅ finished" extra={<small>{by('finished').length}</small>}>
        {[...by('finished'), ...by('dropped')].sort((a, b) => (b.finished || '').localeCompare(a.finished || '')).map(b => <div key={b.id} className="rel" style={b.status === 'dropped' ? { opacity: .55 } : undefined}>
          <div className="grow clicky" onClick={() => openRecord('books', b.id)}><b>{b.title}</b><br /><span className="scope">{b.author}{b.status === 'dropped' ? ' · dropped' : b.finished ? ' · ' + niceDate(b.finished) : ''}</span></div>
          <Rating n={b.rating} set={n => rows.set('books', b.id, { rating: n })} />
          <button className="x" aria-label="Remove" onClick={() => rows.remove('books', b.id)}>✕</button></div>)}
        {!by('finished').length && !by('dropped').length && <p className="empty">nothing finished yet</p>}
      </Card>
    </div>
    <p className="scope" style={{ textAlign: 'center' }}>your reading habit lives in <button className="link" onClick={() => go('routines')}>Routines & Habits</button></p>
  </Page>
}

function BookTile({ b, goal }: { b: Reading; goal: number }) {
  const [n, setN] = useState('')
  const pct = b.pages ? Math.round((b.page / b.pages) * 100) : 0
  const log = () => { const v = Number(n); if (v) { logPages(b, v, goal); setN('') } }
  return <div className="ptile">
    <b className="clicky" onClick={() => openRecord('books', b.id)}>{b.title}</b><span className="scope">{b.author}</span>
    <div className="hbar"><span style={{ width: 'auto' }}>p. {b.page}{b.pages ? ` / ${b.pages}` : ''}</span><div className="bar"><i style={{ width: pct + '%' }} /></div><em style={{ width: 40 }}>{pct}%</em></div>
    <div className="row">
      <input className="field" style={{ width: 80 }} type="number" placeholder="pages" value={n} onChange={e => setN(e.target.value)} onKeyDown={e => e.key === 'Enter' && log()} aria-label="Pages read" />
      <button className="btn" onClick={log}>+ read today</button>
    </div>
    <div className="row" style={{ marginTop: 8 }}>
      <label className="scope">total pages <input className="field" style={{ width: 70 }} type="number" defaultValue={b.pages || ''} onBlur={e => rows.set('books', b.id, { pages: Number(e.target.value) || 0 })} /></label>
      <div className="grow" />
      <button className="link" onClick={() => rows.set('books', b.id, { status: 'finished', finished: todayKey(), page: b.pages || b.page })}>finished!</button>
      <button className="link" onClick={() => rows.set('books', b.id, { status: 'dropped' })}>drop</button>
    </div>
  </div>
}

function Rating({ n, set }: { n: number; set: (n: number) => void }) {
  return <span className="stars">{[1, 2, 3, 4, 5].map(i => <button key={i} aria-label={i + ' stars'} onClick={() => set(i === n ? 0 : i)}>{i <= n ? '★' : '☆'}</button>)}</span>
}
