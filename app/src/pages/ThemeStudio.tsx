import { useEffect, useRef, useState, type PointerEvent as RPointerEvent, type ReactNode } from 'react'
import { addImage, imageUrl, keepOnly, putImage, useImages } from '../images'
import { update, useData } from '../store'
import { BUILT_IN, FONTS, PATTERNS, PATTERN_NAMES, copyTheme, findTheme, type Corner, type PatternName, type Sticker, type ThemeDef } from '../themes'
import { Card, Page } from '../ui'

type Props = { draft: ThemeDef | null; setDraft: (t: ThemeDef | null) => void; go: (p: string) => void; onToast: (s: string) => void }
const newId = () => 'my-' + Math.random().toString(36).slice(2, 8)

// colors: <input type=color> only takes #rrggbb, so see-through-ness gets its own slider.
const hexOf = (v: string) => (v.match(/#[0-9a-f]{6}/i)?.[0] || (v.match(/#[0-9a-f]{3}\b/i)?.[0].replace(/#(.)(.)(.)/, '#$1$1$2$2$3$3')) || '#ffffff').toLowerCase()
const alphaOf = (v: string) => { const m = v.match(/^#[0-9a-f]{6}([0-9a-f]{2})$/i); return m ? parseInt(m[1], 16) / 255 : 1 }
const withAlpha = (hex: string, a: number) => a >= 0.995 ? hex : hex + Math.round(a * 255).toString(16).padStart(2, '0')
/** Blend two #rrggbb colors; amt 0 = a, 1 = b. */
const mix = (a: string, b: string, amt: number) => {
  const p = (h: string) => [1, 3, 5].map(i => parseInt(hexOf(h).slice(i, i + 2), 16))
  const A = p(a), B = p(b)
  return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * amt).toString(16).padStart(2, '0')).join('')
}

/** Quick mode: three colors and light/dark become a whole matching theme. */
function quickPalette(t: ThemeDef, a: string, b: string, c: string, dark: boolean): Partial<ThemeDef> {
  return dark ? {
    dark: true, accent: a, accent2: b, accent3: c, bgEdit: undefined,
    bg: `radial-gradient(circle at 30% 0%, ${mix(a, '#000000', .55)}, ${mix(b, '#000000', .85)} 70%)`,
    panel: mix(a, '#000000', .8) + 'dd', side: mix(a, '#000000', .88) + 'ee', sideInk: undefined, field: '#00000033',
    line: a + '55', edge: a + '33', ink: mix(a, '#ffffff', .88), muted: mix(a, '#ffffff', .5), head: mix(a, '#ffffff', .35), good: c, onAccent: '#ffffff',
    pattern: t.pattern && t.pattern[0] !== 'none' ? [t.pattern[0], '#ffffff22', ...t.pattern.slice(2)] : t.pattern,
  } : {
    dark: false, accent: a, accent2: b, accent3: c, bgEdit: undefined,
    bg: `linear-gradient(135deg, ${mix(a, '#ffffff', .82)}, ${mix(b, '#ffffff', .78)} 50%, ${mix(c, '#ffffff', .82)})`,
    panel: '#ffffffb8', side: '#ffffffcc', sideInk: undefined, field: '#ffffffcc',
    line: a + '55', edge: a + '33', ink: mix(a, '#000000', .72), muted: mix(a, '#777777', .55), head: mix(a, '#000000', .3), good: c, onAccent: '#ffffff',
    pattern: t.pattern && t.pattern[0] !== 'none' ? [t.pattern[0], '#ffffffaa', ...t.pattern.slice(2)] : t.pattern,
  }
}

function Color({ label, value, onChange, alpha }: { label: string; value: string; onChange: (v: string) => void; alpha?: boolean }) {
  const hex = hexOf(value), a = alphaOf(value)
  return <label className="ts-color"><input type="color" value={hex} onChange={e => onChange(withAlpha(e.target.value, alpha ? a : 1))} /><span>{label}</span>
    {alpha && <input type="range" min={0} max={1} step={0.05} value={a} onChange={e => onChange(withAlpha(hex, Number(e.target.value)))} title="see-through" />}
  </label>
}
const Field = ({ label, children }: { label: string; children: ReactNode }) => <label className="ts-field"><span>{label}</span>{children}</label>

const buildBg = (e: NonNullable<ThemeDef['bgEdit']>) =>
  e.mode === 'solid' ? e.c[0]
    : e.mode === 'gradient' ? `linear-gradient(${e.angle}deg, ${e.c[0]}, ${e.c[1]} 50%, ${e.c[2]})`
      : e.mode === 'stripes' ? `linear-gradient(${e.angle}deg, ${e.c[0]} 0 33.3%, ${e.c[1]} 33.3% 66.6%, ${e.c[2]} 66.6%)`
        : `radial-gradient(circle at 30% 20%, ${e.c[0]}, ${e.c[1]} 50%, ${e.c[2]})`

const PATTERN_LABEL: Record<PatternName, string> = { none: 'none', sparkle: 'sparkles', checker: 'checkers', dots: 'polka dots', stars: 'stars', crosses: 'crosses',
  scan: 'scanlines', grid: 'grid paper', hearts: 'hearts', bubbles: 'bubbles', web: 'spider webs', zebra: 'zebra', sprinkles: 'sprinkles' }

/** Forget pictures that no saved theme uses any more. */
function tidyPictures(themes: ThemeDef[]) {
  const used = new Set<string>()
  for (const y of themes) { if (y.bgImage) used.add(y.bgImage); if (y.sideImage) used.add(y.sideImage); y.stickers?.forEach(s => used.add(s.img)) }
  keepOnly(used)
}

/** Where a sticker sits: dragged ones keep their spot (in % of the window), others snap to a corner. */
export function stickerStyle(s: Sticker) {
  return s.x === undefined || s.y === undefined ? { width: s.size } : { width: s.size, left: s.x + '%', top: s.y + '%', transform: 'translate(-50%, -50%)' }
}
const stickerClass = (s: Sticker) => 'sticker ' + (s.x === undefined || s.y === undefined ? s.corner : 'free')

/** Stickers you can drag around and resize by pulling their corner (only while Theme Studio is open). */
function EditableStickers({ list, onChange }: { list: Sticker[]; onChange: (l: Sticker[]) => void }) {
  const drag = (i: number, resize: boolean) => (e: RPointerEvent) => {
    e.preventDefault(); e.stopPropagation()
    const el = (e.currentTarget as HTMLElement).closest('.sticker-wrap') as HTMLElement
    const box = el.getBoundingClientRect()
    const start = { px: e.clientX, py: e.clientY, cx: box.left + box.width / 2, cy: box.top + box.height / 2, size: list[i].size }
    const move = (m: PointerEvent) => {
      const s = { ...list[i] }
      if (resize) s.size = Math.round(Math.min(600, Math.max(30, start.size + (m.clientX - start.px))))
      else {
        s.x = Math.min(100, Math.max(0, ((start.cx + m.clientX - start.px) / innerWidth) * 100))
        s.y = Math.min(100, Math.max(0, ((start.cy + m.clientY - start.py) / innerHeight) * 100))
      }
      onChange(list.map((x, j) => j === i ? s : x))
    }
    const up = () => { removeEventListener('pointermove', move); removeEventListener('pointerup', up) }
    addEventListener('pointermove', move); addEventListener('pointerup', up)
  }
  return <>{list.map((s, i) => <div key={i} className={stickerClass(s) + ' sticker-wrap editing'} style={stickerStyle(s)} onPointerDown={drag(i, false)} title="drag to move">
    <img src={imageUrl(s.img)} alt="" draggable={false} />
    <span className="sticker-size" onPointerDown={drag(i, true)} title="pull to resize" />
  </div>)}</>
}

/** Theme Studio: make your own HQ look. Everything you change shows on the whole app right away. */
export default function ThemeStudio({ draft, setDraft, go, onToast }: Props) {
  const d = useData()
  useImages()
  const custom = d.customThemes || []
  const [mode, setModeState] = useState<'quick' | 'all'>(() => { try { return localStorage.getItem('hq-studio-mode') === 'all' ? 'all' : 'quick' } catch { return 'quick' } })
  const setMode = (m: 'quick' | 'all') => { setModeState(m); try { localStorage.setItem('hq-studio-mode', m) } catch { /* fine */ } }

  // undo / redo: quick changes in a row (like dragging a slider) count as one step
  const latest = useRef(draft)
  latest.current = draft
  const past = useRef<ThemeDef[]>([]), future = useRef<ThemeDef[]>([]), lastEdit = useRef(0)
  const [, bump] = useState(0)
  const commit = (next: ThemeDef) => {
    const cur = latest.current
    if (cur && Date.now() - lastEdit.current > 500) { past.current.push(cur); if (past.current.length > 100) past.current.shift(); future.current = [] }
    lastEdit.current = Date.now()
    latest.current = next
    setDraft(next); bump(n => n + 1)
  }
  const undo = () => { const p = past.current.pop(); if (p && latest.current) { future.current.push(latest.current); lastEdit.current = 0; setDraft(p); bump(n => n + 1) } }
  const redo = () => { const f = future.current.pop(); if (f && latest.current) { past.current.push(latest.current); lastEdit.current = 0; setDraft(f); bump(n => n + 1) } }
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement
      if (el.tagName === 'TEXTAREA' || (el.tagName === 'INPUT' && /^(text|search|number|)$/.test((el as HTMLInputElement).type))) return
      if (!(e.ctrlKey || e.metaKey)) return
      if (e.key.toLowerCase() === 'z' && !e.shiftKey) { e.preventDefault(); undo() }
      else if (e.key.toLowerCase() === 'y' || (e.key.toLowerCase() === 'z' && e.shiftKey)) { e.preventDefault(); redo() }
    }
    addEventListener('keydown', onKey); return () => removeEventListener('keydown', onKey)
  }, [])

  useEffect(() => {
    if (draft) return
    past.current = []; future.current = []
    const cur = findTheme(d.theme, custom)
    setDraft(custom.some(t => t.id === cur.id) ? structuredClone(cur) : copyTheme(cur, newId(), 'My theme'))
  }, [draft])
  if (!draft) return null
  const t = draft
  const set = (patch: Partial<ThemeDef>) => { if (latest.current) commit({ ...latest.current, ...patch }) }
  const saved = custom.some(x => x.id === t.id)
  const bgEdit = t.bgEdit || { mode: 'gradient' as const, c: [hexOf(t.bg), hexOf(t.accent2), hexOf(t.accent3)] as [string, string, string], angle: 135 }
  const setBg = (patch: Partial<NonNullable<ThemeDef['bgEdit']>>) => { const e = { ...bgEdit, ...patch }; set({ bgEdit: e, bg: buildBg(e) }) }
  const pat = t.pattern || ['none']
  const patArgs = (name: PatternName, c1: string, c2: string): [PatternName, ...string[]] =>
    name === 'sprinkles' ? [name, c1, t.accent, t.accent2, t.accent3] : name === 'checker' ? [name, c1, c2] : [name, c1]
  const setPat = (name: PatternName, c1 = pat[1] || (t.dark ? '#ffffff22' : '#ffffffaa'), c2 = pat[2] || hexOf(t.bg)) => set({ pattern: patArgs(name, c1, c2) })

  const upload = async (file: File | undefined, max: number, use: (id: string) => void) => {
    if (!file) return
    try { use(await addImage(file, max)) } catch (e) { onToast(e instanceof Error ? e.message : "couldn't add that picture") }
  }
  const stickers = t.stickers || []
  const setSticker = (i: number, patch: Partial<Sticker>) => set({ stickers: stickers.map((s, j) => j === i ? { ...s, ...patch } : s) })
  const addSticker = (file?: File) => {
    const corners: Corner[] = ['br', 'tr', 'bl', 'tl']
    void upload(file, 700, id => set({ stickers: [...(latest.current?.stickers || []), { img: id, corner: corners[stickers.length % 4], size: 140 }] }))
  }

  const save = () => {
    const name = t.name.trim() || 'My theme'
    const final = { ...t, name, group: 'Your themes' }
    update(x => {
      const list = x.customThemes || (x.customThemes = [])
      const i = list.findIndex(y => y.id === final.id)
      if (i >= 0) list[i] = final; else list.push(final)
      x.theme = final.id
    })
    tidyPictures([...custom.filter(c => c.id !== final.id), final])
    setDraft(null); onToast(`saved “${name}” ✨`); go('settings')
  }
  const remove = () => {
    if (!confirm(`Delete “${t.name}”? This can't be undone.`)) return
    update(x => { x.customThemes = (x.customThemes || []).filter(y => y.id !== t.id); if (x.theme === t.id) x.theme = 'cybercore' })
    tidyPictures(custom.filter(c => c.id !== t.id))
    setDraft(null); onToast('theme deleted'); go('settings')
  }
  const exportIt = () => {
    const ids = [t.bgImage, t.sideImage, ...stickers.map(s => s.img)].filter(Boolean) as string[]
    const file = { format: 'cyberstudios-hq-theme', version: 1, theme: t, images: Object.fromEntries(ids.map(id => [id, imageUrl(id)])) }
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob([JSON.stringify(file)], { type: 'application/json' }))
    a.download = `${(t.name || 'theme').replace(/[^\w\- ]+/g, '').trim() || 'theme'}.hqtheme`
    a.click(); URL.revokeObjectURL(a.href)
  }
  const importIt = (f: File) => void f.text().then(text => {
    try {
      const file = JSON.parse(text)
      if (file?.format !== 'cyberstudios-hq-theme' || !file.theme?.bg) throw new Error()
      const map: Record<string, string> = {}
      for (const [id, url] of Object.entries(file.images || {})) if (typeof url === 'string' && url.startsWith('data:image/')) map[id] = putImage(url)
      const th = file.theme as ThemeDef
      commit({ ...th, id: newId(), group: 'Your themes', bgImage: th.bgImage && map[th.bgImage], sideImage: th.sideImage && map[th.sideImage],
        stickers: (th.stickers || []).filter(s => map[s.img]).map(s => ({ ...s, img: map[s.img] })) })
      onToast('theme loaded: press save to keep it')
    } catch { onToast("that file isn't an HQ theme") }
  })

  // ---- pieces shared by quick mode and everything mode ----
  const fontTiles = (v: string | undefined, onPick: (css: string) => void) => <div className="ts-tiles fonts">
    {FONTS.map(([n, css]) => <button key={n} className={(v || FONTS[0][1]) === css ? 'on' : ''} onClick={() => onPick(css)} title={n}>
      <b style={{ fontFamily: css }}>Aa</b><small>{n}</small></button>)}</div>
  const patternTiles = <div className="ts-tiles">
    {PATTERN_NAMES.map(p => {
      const preview = p === 'none' ? 'none' : PATTERNS[p](patArgs(p, t.dark ? '#ffffff66' : hexOf(t.accent) + 'aa', '#ffffff').slice(1))
      return <button key={p} className={pat[0] === p ? 'on' : ''} onClick={() => setPat(p)} title={PATTERN_LABEL[p]}>
        <i style={{ background: `${preview}, ${t.dark ? '#1d1828' : '#ffffff'}` }} /><small>{PATTERN_LABEL[p]}</small></button>
    })}</div>
  const thumb = (id?: string) => id ? <img className="ts-thumb" src={imageUrl(id)} alt="" /> : null
  const picture = (label: string, id: string | undefined, max: number, put: (id?: string) => void) => <div className="ts-pic">{thumb(id)}<div className="grow">
    <b>{label}</b>
    <div className="row"><label className="btn ghost">{id ? 'change' : 'add picture'}<input type="file" accept="image/*" hidden onChange={e => { void upload(e.target.files?.[0], max, put); e.target.value = '' }} /></label>
      {id && <button className="link" onClick={() => put(undefined)}>remove</button>}</div></div></div>
  const stickerAdd = stickers.length < 6 && <label className="btn ghost">+ add a sticker<input type="file" accept="image/*" hidden onChange={e => { addSticker(e.target.files?.[0]); e.target.value = '' }} /></label>
  const bgNote = t.bgImage && <p className="scope">your picture sits on top of the background colors. Use “soften it” to let them show through.</p>
  const preview = <Card className="s4" title="👀 preview bits">
    <div className="task done"><span className="box">✓</span><div className="t-title">a finished task</div></div>
    <div className="task"><span className="box" /><div className="t-title">something important</div><em className="pri p-vh">Very High</em></div>
    <div className="row" style={{ marginTop: 10 }}><button className="btn">a button</button><button className="btn ghost">ghost</button><span className="tag"><b>💡</b> tag</span></div>
    <input className="field" placeholder="a box you type in" style={{ marginTop: 10, width: '100%' }} />
  </Card>

  const quick = <div className="grid">
    <Card className="s4" title="🎀 name it">
      <Field label="name"><input className="field" value={t.name} onChange={e => set({ name: e.target.value })} /></Field>
      <div className="seg" style={{ marginBottom: 10 }}>
        <button className={!t.dark ? 'on' : ''} onClick={() => set(quickPalette(t, hexOf(t.accent), hexOf(t.accent2), hexOf(t.accent3), false))}>☀️ light</button>
        <button className={t.dark ? 'on' : ''} onClick={() => set(quickPalette(t, hexOf(t.accent), hexOf(t.accent2), hexOf(t.accent3), true))}>🌙 dark</button>
      </div>
      <p className="scope">pick light or dark and your 3 colors. HQ makes everything else match.</p>
    </Card>
    <Card className="s4" title="🖍️ your 3 colors">
      <div className="ts-colors">
        <Color label="main" value={t.accent} onChange={v => set(quickPalette(t, v, hexOf(t.accent2), hexOf(t.accent3), !!t.dark))} />
        <Color label="second" value={t.accent2} onChange={v => set(quickPalette(t, hexOf(t.accent), v, hexOf(t.accent3), !!t.dark))} />
        <Color label="third" value={t.accent3} onChange={v => set(quickPalette(t, hexOf(t.accent), hexOf(t.accent2), v, !!t.dark))} />
      </div>
      <p className="scope">want to change one exact color? switch to 🎛️ everything.</p>
    </Card>
    {preview}
    <Card className="s6" title="🔤 font">{fontTiles(t.font, css => set({ font: css, hfont: css }))}</Card>
    <Card className="s6" title="🌸 pattern">{patternTiles}</Card>
    <Card className="s6" title="🖼️ pictures">
      {picture('background picture', t.bgImage, 2400, id => set({ bgImage: id }))}
      {t.bgImage && <Field label={`soften it ${Math.round((t.bgDim ?? 0) * 100)}%`}><input type="range" min={0} max={0.8} step={0.05} value={t.bgDim ?? 0} onChange={e => set({ bgDim: Number(e.target.value) })} /></Field>}
      {bgNote}
    </Card>
    <Card className="s6" title="⭐ stickers" extra={<small>drag them anywhere · pull the corner to resize</small>}>
      <div className="ts-stickers">{stickers.map((s, i) => <span key={i}>{thumb(s.img)}<button className="x" style={{ opacity: 1 }} aria-label="Remove sticker" onClick={() => set({ stickers: stickers.filter((_, j) => j !== i) })}>✕</button></span>)}</div>
      {stickerAdd}
      {!stickers.length && <p className="empty">PNGs with see-through backgrounds and GIFs look cutest.</p>}
    </Card>
  </div>

  const everything = <div className="grid">
    <Card className="s4" title="🎀 basics">
      <Field label="name"><input className="field" value={t.name} onChange={e => set({ name: e.target.value })} /></Field>
      <Field label="start from"><select className="field" value="" onChange={e => { const base = findTheme(e.target.value, custom); commit({ ...copyTheme(base, t.id, t.name) }) }}>
        <option value="">pick a theme to copy…</option>
        {custom.filter(c => c.id !== t.id).map(c => <option key={c.id} value={c.id}>{c.name} (yours)</option>)}
        {BUILT_IN.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}</select></Field>
      <label className="ts-check"><input type="checkbox" checked={!!t.dark} onChange={e => set({ dark: e.target.checked })} /> dark theme (darker scrollbars, menus and date pickers)</label>
    </Card>

    <Card className="s8" title="🖍️ colors">
      <div className="group-h" style={{ marginTop: 0 }}>main colors</div>
      <div className="ts-colors">
        <Color label="main color" value={t.accent} onChange={v => set({ accent: v })} />
        <Color label="second color" value={t.accent2} onChange={v => set({ accent2: v })} />
        <Color label="third color" value={t.accent3} onChange={v => set({ accent3: v })} />
        <Color label="done / ticks" value={t.good} onChange={v => set({ good: v })} />
      </div>
      <div className="group-h">text</div>
      <div className="ts-colors">
        <Color label="text" value={t.ink} onChange={v => set({ ink: v })} />
        <Color label="soft text" value={t.muted} onChange={v => set({ muted: v })} />
        <Color label="headings" value={t.head} onChange={v => set({ head: v })} />
        <Color label="text on buttons" value={t.onAccent || '#ffffff'} onChange={v => set({ onAccent: v })} />
        <Color label="sidebar text" value={t.sideInk || t.ink} onChange={v => set({ sideInk: v })} />
      </div>
      <div className="group-h">boxes (slider = see-through)</div>
      <div className="ts-colors">
        <Color label="cards" value={t.panel} onChange={v => set({ panel: v })} alpha />
        <Color label="sidebar" value={t.side} onChange={v => set({ side: v })} alpha />
        <Color label="boxes you type in" value={t.field} onChange={v => set({ field: v })} alpha />
        <Color label="card edges" value={t.line} onChange={v => set({ line: v })} alpha />
        <Color label="dividers" value={t.edge} onChange={v => set({ edge: v })} alpha />
      </div>
    </Card>

    <Card className="s6" title="🔤 text">
      <Field label="font">{fontTiles(t.font, css => set({ font: css }))}</Field>
      <Field label="heading font">{fontTiles(t.hfont || t.font, css => set({ hfont: css }))}</Field>
      <div className="row">
        <Field label={`heading size ${Math.round((t.hsize ?? 1) * 100)}%`}><input type="range" min={0.8} max={1.6} step={0.05} value={t.hsize ?? 1} onChange={e => set({ hsize: Number(e.target.value) })} /></Field>
        <Field label="heading weight"><select className="field" value={t.hweight ?? 900} onChange={e => set({ hweight: Number(e.target.value) })}>
          <option value={400}>regular</option><option value={700}>bold</option><option value={900}>extra bold</option></select></Field>
      </div>
      <label className="ts-check"><input type="checkbox" checked={!!t.hshadow} onChange={e => set({ hshadow: e.target.checked ? `0 0 14px ${hexOf(t.head)}aa` : undefined })} /> glowing headings</label>
    </Card>

    <Card className="s6" title="🌈 background">
      <Field label="style"><select className="field" value={t.bgEdit ? bgEdit.mode : 'keep'} onChange={e => e.target.value === 'keep' ? undefined : setBg({ mode: e.target.value as 'solid' })}>
        {!t.bgEdit && <option value="keep">from the theme you started with</option>}
        <option value="solid">one color</option><option value="gradient">fade</option><option value="stripes">stripes</option><option value="glow">glow</option></select></Field>
      {t.bgEdit && <div className="ts-colors">
        {[0, 1, 2].slice(0, bgEdit.mode === 'solid' ? 1 : 3).map(i => <Color key={i} label={['first', 'second', 'third'][i]} value={bgEdit.c[i]}
          onChange={v => { const c = [...bgEdit.c] as [string, string, string]; c[i] = v; setBg({ c }) }} />)}</div>}
      {t.bgEdit && bgEdit.mode !== 'solid' && bgEdit.mode !== 'glow' && <Field label={`direction ${bgEdit.angle}°`}><input type="range" min={0} max={360} step={15} value={bgEdit.angle} onChange={e => setBg({ angle: Number(e.target.value) })} /></Field>}
      {bgNote}
      <Field label="pattern">{patternTiles}</Field>
      {pat[0] !== 'none' && <div className="ts-colors">
        <Color label="pattern color" value={pat[1] || '#ffffff'} alpha onChange={v => setPat(pat[0], v)} />
        {pat[0] === 'checker' && <Color label="second square" value={pat[2] || '#ffffff'} alpha onChange={v => setPat(pat[0], pat[1], v)} />}
      </div>}
      {pat[0] !== 'none' && <Field label="pattern strength"><input type="range" min={0.1} max={1} step={0.05} value={t.patternOp ?? 1} onChange={e => set({ patternOp: Number(e.target.value) })} /></Field>}
    </Card>

    <Card className="s4" title="🖼️ your pictures">
      {picture('background picture', t.bgImage, 2400, id => set({ bgImage: id }))}
      {t.bgImage && <><Field label="fit"><select className="field" value={t.bgFit || 'cover'} onChange={e => set({ bgFit: e.target.value as 'cover' })}>
        <option value="cover">fill the window</option><option value="tile">repeat (for small tiles)</option><option value="center">whole picture in the middle</option></select></Field>
        <Field label={`soften it ${Math.round((t.bgDim ?? 0) * 100)}%`}><input type="range" min={0} max={0.8} step={0.05} value={t.bgDim ?? 0} onChange={e => set({ bgDim: Number(e.target.value) })} /></Field></>}
      {picture('sidebar picture', t.sideImage, 1200, id => set({ sideImage: id }))}
      <p className="scope">GIFs keep moving. Big pictures are shrunk to save space.</p>
    </Card>

    <Card className="s4" title="🧁 shapes">
      <Field label={`roundness ${t.r ?? 12}`}><input type="range" min={0} max={20} step={1} value={t.r ?? 12} onChange={e => set({ r: Number(e.target.value) })} /></Field>
      <Field label="card edges"><select className="field" value={!t.cardBorder ? 'thin' : t.cardBorder.startsWith('0') ? 'none' : t.cardBorder.includes('outset') ? 'retro' : t.cardBorder.startsWith('2') ? 'thick' : 'thin'}
        onChange={e => set({ cardBorder: { none: '0 solid transparent', thin: undefined, thick: `2px solid ${hexOf(t.accent3)}`, retro: '2px outset #f7f4ea' }[e.target.value] })}>
        <option value="thin">thin</option><option value="thick">thick</option><option value="retro">retro window</option><option value="none">none</option></select></Field>
      <Field label="card glow"><select className="field" value={t.cardShadow === 'none' ? 'none' : t.cardShadow?.startsWith('0 0') ? 'neon' : 'soft'}
        onChange={e => set({ cardShadow: { soft: undefined, neon: `0 0 22px ${hexOf(t.accent)}55`, none: 'none' }[e.target.value] })}>
        <option value="soft">soft shadow</option><option value="neon">neon glow</option><option value="none">flat</option></select></Field>
      <label className="ts-check"><input type="checkbox" checked={t.blur !== false} onChange={e => set({ blur: e.target.checked })} /> frosted glass cards</label>
      <label className="ts-check"><input type="checkbox" checked={!!t.titleBg} onChange={e => set(e.target.checked ? { titleBg: `linear-gradient(${hexOf(t.accent)}, ${hexOf(t.accent3)})`, titleInk: t.onAccent || '#ffffff' } : { titleBg: undefined, titleInk: undefined })} /> colored title bars on cards</label>
    </Card>

    {preview}

    <Card className="s12" title="⭐ stickers" extra={<small>drag them anywhere on the window · pull the little corner to resize</small>}>
      {stickers.map((s, i) => <div key={i} className="ts-pic">{thumb(s.img)}
        <Field label="snap to corner"><select className="field" value={s.x === undefined ? s.corner : ''} onChange={e => setSticker(i, { corner: e.target.value as Corner, x: undefined, y: undefined })}>
          {s.x !== undefined && <option value="">where you put it</option>}
          <option value="tl">top left</option><option value="tr">top right</option><option value="bl">bottom left</option><option value="br">bottom right</option></select></Field>
        <Field label={`size ${s.size}px`}><input type="range" min={30} max={600} step={10} value={s.size} onChange={e => setSticker(i, { size: Number(e.target.value) })} /></Field>
        <button className="link" onClick={() => set({ stickers: stickers.filter((_, j) => j !== i) })}>remove</button>
      </div>)}
      {stickerAdd}
      {!stickers.length && <p className="empty">no stickers yet. PNGs with see-through backgrounds and GIFs look cutest.</p>}
    </Card>
  </div>

  return <Page title="🖌️ Theme Studio" sub="everything you change shows on the whole app right away"
    right={<div className="row">
      <div className="seg"><button className={mode === 'quick' ? 'on' : ''} onClick={() => setMode('quick')}>✨ quick</button><button className={mode === 'all' ? 'on' : ''} onClick={() => setMode('all')}>🎛️ everything</button></div>
      <button className="btn ghost" onClick={undo} disabled={!past.current.length} title="Undo (Ctrl+Z)">↶ undo</button>
      <button className="btn ghost" onClick={redo} disabled={!future.current.length} title="Redo (Ctrl+Y)">↷ redo</button>
      <label className="btn ghost">import<input type="file" accept=".hqtheme,.json" hidden onChange={e => { const f = e.target.files?.[0]; if (f) importIt(f); e.target.value = '' }} /></label>
      <button className="btn ghost" onClick={exportIt}>export</button>
      {saved && <button className="btn ghost" onClick={remove}>delete</button>}
      <button className="btn ghost" onClick={() => { tidyPictures(custom); setDraft(null); go('settings') }}>cancel</button>
      <button className="btn" onClick={save}>save theme</button></div>}>
    {mode === 'quick' ? quick : everything}
    <EditableStickers list={stickers} onChange={l => set({ stickers: l })} />
  </Page>
}
