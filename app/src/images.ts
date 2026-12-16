/** Pictures you add to your own themes. Kept in their own file (hq-images.json) so the main save stays small. */
import { useSyncExternalStore } from 'react'

type ImgNative = { loadImages(): Promise<Record<string, string> | null>; saveImages(m: Record<string, string>): Promise<boolean> }
const native = (window as unknown as { hq?: ImgNative }).hq
const KEY = 'cyberstudios-hq-images'

let imgs: Record<string, string> = {}
let version = 0
const subs = new Set<() => void>()
const emit = () => { version++; subs.forEach(f => f()) }

export async function loadImages() {
  try { imgs = (native ? await native.loadImages() : JSON.parse(localStorage.getItem(KEY) || 'null')) || {} } catch { imgs = {} }
  emit()
}
let timer: number | undefined
function persist() {
  window.clearTimeout(timer)
  timer = window.setTimeout(() => {
    if (native) void native.saveImages(imgs)
    else try { localStorage.setItem(KEY, JSON.stringify(imgs)) } catch { /* the browser preview has a small storage limit */ }
  }, 300)
}

export const imageUrl = (id: string) => imgs[id] || ''
export const useImages = () => useSyncExternalStore(cb => { subs.add(cb); return () => subs.delete(cb) }, () => version)

const newId = () => 'img-' + Math.random().toString(36).slice(2, 10)

/** Adds a picture. Big pictures are shrunk to `max` pixels on their longest side; GIFs are kept as they are so they still move. */
export async function addImage(file: File, max = 2400): Promise<string> {
  if (!file.type.startsWith('image/')) throw new Error('not a picture')
  const raw = await new Promise<string>((ok, bad) => { const r = new FileReader(); r.onload = () => ok(String(r.result)); r.onerror = bad; r.readAsDataURL(file) })
  let url = raw
  if (file.type !== 'image/gif' && file.type !== 'image/svg+xml') {
    const im = new Image(); im.src = raw; await im.decode()
    const k = Math.min(1, max / Math.max(im.naturalWidth, im.naturalHeight))
    const c = document.createElement('canvas'); c.width = Math.round(im.naturalWidth * k); c.height = Math.round(im.naturalHeight * k)
    c.getContext('2d')!.drawImage(im, 0, 0, c.width, c.height)
    const webp = c.toDataURL('image/webp', 0.9)
    if (webp.length < raw.length || k < 1) url = webp
  } else if (raw.length > 8_000_000) throw new Error('that GIF is too big (over ~6 MB)')
  return putImage(url)
}
export function putImage(url: string, id = newId()) { imgs[id] = url; emit(); persist(); return id }

/** Drops pictures no theme uses anymore. */
export function keepOnly(used: Set<string>) {
  let changed = false
  for (const id of Object.keys(imgs)) if (!used.has(id)) { delete imgs[id]; changed = true }
  if (changed) { emit(); persist() }
}
