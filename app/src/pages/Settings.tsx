import { useEffect, useRef, useState } from 'react'
import { native, update, useData, type Data } from '../store'
import { BUILT_IN, GROUPS, findTheme, type ThemeDef } from '../themes'
import { imageUrl, useImages } from '../images'
import { Card, Page } from '../ui'

const pick = (id: string) => update(y => { y.theme = id })

/** A tiny picture of a theme: its background, a card, a heading and its three colors. */
export function ThemeChip({ t, big }: { t: ThemeDef; big?: boolean }) {
  useImages()
  const bgImg = t.bgImage && imageUrl(t.bgImage)
  return <span className={'tchip' + (big ? ' big' : '')} style={{ background: bgImg ? `url("${bgImg}") center/cover, ${t.bg}` : t.bg }}>
    {big && <span className="tchip-card" style={{ background: t.panel, border: t.cardBorder || `1px solid ${t.line}`, borderRadius: Math.round((t.r ?? 12) * .8), color: t.ink }}>
      <b style={{ font: `${t.hweight ?? 900} 13px ${t.hfont || t.font || 'Nunito'}`, color: t.head }}>Aa ♡</b>
      <i style={{ background: t.accent }} /><i style={{ background: t.accent2 }} /><i style={{ background: t.accent3 }} />
    </span>}
  </span>
}

/** The theme button in the top bar: shows the current theme, opens a list of all of them. */
export function ThemePicker({ go }: { go: (p: string) => void }) {
  const d = useData()
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    const off = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false) }
    addEventListener('mousedown', off); return () => removeEventListener('mousedown', off)
  }, [open])
  const custom = d.customThemes || []
  const cur = findTheme(d.theme, custom)
  const groups: [string, ThemeDef[]][] = [...(custom.length ? [['Your themes', custom] as [string, ThemeDef[]]] : []), ...GROUPS.map(g => [g, BUILT_IN.filter(t => t.group === g)] as [string, ThemeDef[]])]
  return <div className="tpick" ref={ref}>
    <button className="tpick-btn glass" onClick={() => setOpen(!open)} title="Change theme" aria-expanded={open}><ThemeChip t={cur} /><span>{cur.name}</span><small>▾</small></button>
    {open && <div className="tpick-pop glass" role="menu">
      {groups.map(([g, list]) => <div key={g}><div className="tpick-h">{g}</div>
        <div className="tpick-grid">{list.map(t => <button key={t.id} className={t.id === d.theme ? 'on' : ''} onClick={() => pick(t.id)} title={t.name}><ThemeChip t={t} /><span>{t.name}</span></button>)}</div></div>)}
      <div className="row" style={{ marginTop: 10 }}><button className="btn" onClick={() => { setOpen(false); go('studio') }}>✨ make your own</button><button className="link" onClick={() => { setOpen(false); go('settings') }}>see them big</button></div>
    </div>}
  </div>
}

export default function Settings({ onToast, go, editTheme }: { onToast: (s: string) => void; go: (p: string) => void; editTheme: (t: ThemeDef) => void }) {
  const d = useData()
  const [info, setInfo] = useState<{ version: string; hotkey: string; dataFolder: string } | null>(null)
  const [boot, setBoot] = useState<boolean | null>(null)
  useEffect(() => { void native?.info().then(setInfo); void native?.startWithWindows().then(setBoot) }, [])

  const backup = () => {
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob([JSON.stringify(d, null, 2)], { type: 'application/json' }))
    a.download = `HQ-backup-${new Date().toISOString().slice(0, 10)}.json`
    a.click()
    URL.revokeObjectURL(a.href)
  }
  const restore = (file: File) => void file.text().then(text => {
    try {
      const next = JSON.parse(text) as Data
      if (!next || !Array.isArray(next.tasks)) throw new Error()
      if (confirm('Replace everything in HQ with this backup?')) { update(x => Object.assign(x, next)); onToast('backup restored ♡') }
    } catch { onToast("that file isn't an HQ backup") }
  })

  const custom = d.customThemes || []
  const tile = (t: ThemeDef, mine?: boolean) => <div key={t.id} className={'ttile' + (d.theme === t.id ? ' on' : '')}>
    <button onClick={() => pick(t.id)}><ThemeChip t={t} big /></button>
    <div className="row"><b>{t.name}</b>{t.note && <small className="scope">{t.note}</small>}<span className="grow" />
      {mine ? <button className="link" onClick={() => editTheme(t)}>edit</button> : <button className="link" onClick={() => editTheme(t)} title="Start a new theme from this one">remix</button>}</div>
  </div>

  return <Page title="⚙️ Settings & Themes" right={<button className="btn" onClick={() => go('studio')}>✨ make your own theme</button>}>
    <div className="grid">
      <Card className="s12" title="🎨 themes" extra={<small>{BUILT_IN.length + custom.length} looks · click one to wear it</small>}>
        {custom.length > 0 && <><div className="group-h">your themes</div><div className="tgal">{custom.map(t => tile(t, true))}</div></>}
        {GROUPS.map(g => <div key={g}><div className="group-h">{g}</div><div className="tgal">{BUILT_IN.filter(t => t.group === g).map(t => tile(t))}</div></div>)}
      </Card>
      <Card className="s6" title="🎀 you">
        <div className="row" style={{ alignItems: 'flex-start' }}>
          <label className="scope">what HQ calls you<br /><input className="field" defaultValue={d.name} placeholder="your name" onBlur={e => update(x => { x.name = e.target.value.trim() })} /></label>
          <label className="scope">name of your HQ<br /><input className="field" defaultValue={d.hqName || ''} placeholder="My HQ" onBlur={e => update(x => { x.hqName = e.target.value.trim() || undefined })} /></label>
          <label className="scope">little line under it<br /><input className="field" defaultValue={d.hqTagline || ''} placeholder="the little creative headquarters" onBlur={e => update(x => { x.hqTagline = e.target.value.trim() || undefined })} /></label>
        </div>
        {boot !== null && <p><label><input type="checkbox" checked={boot} onChange={e => void native?.startWithWindows(e.target.checked).then(setBoot)} /> open HQ quietly when the computer starts (so Ctrl+Space always works)</label></p>}
        {info && <p className="scope">quick dump hotkey: <b>{info.hotkey ? info.hotkey.replace('Control', 'Ctrl') : 'taken by another app'}</b> · version {info.version}</p>}
      </Card>
      <Card className="s6" title="💾 your data" extra={<small>only on this computer, never uploaded</small>}>
        <div className="row">
          <button className="btn" onClick={backup}>save a backup</button>
          <label className="btn ghost">restore a backup<input type="file" accept=".json" hidden onChange={e => { const f = e.target.files?.[0]; if (f) restore(f); e.target.value = '' }} /></label>
          {native && <button className="btn ghost" onClick={() => void native!.openDataFolder()}>open data folder</button>}
        </div>
        {info && <p className="scope">saved in {info.dataFolder} (a backup copy of the last save is kept next to it). Theme pictures are in hq-images.json; share a theme with “export” in Theme Studio.</p>}
      </Card>
    </div>
  </Page>
}
