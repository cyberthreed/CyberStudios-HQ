import { useEffect, useRef, useSyncExternalStore } from 'react'

/** Everything HQ remembers. One JSON file on this computer (in the app) or localStorage (in a plain browser while designing). */
import { addDays, ymd, type Priority } from './dates'
import type { ThemeDef } from './themes'
export { addDays, ymd, type Priority }
export type Kind = 'personal' | 'release' | 'dev' | 'social'
export type Task = { id: string; page?: string; title: string; done: boolean; due?: string; time?: string; priority: Priority; scope?: string; notified?: boolean; created: string }
export type CalEvent = { id: string; title: string; date: string; time?: string; kind: Kind; notified?: boolean; meeting?: boolean; notes?: string }
export type Release = { id: string; name: string; date?: string; info: string; done: boolean }
export type GoalArea = 'School' | 'Personal' | 'Life'
export type Goal = { id: string; page?: string; area: GoalArea; title: string; done: boolean }
export type IdeaTag = 'project idea' | 'business idea' | 'tech idea' | 'life idea' | 'hobby idea'
export type IdeaStatus = 'fragment' | 'concept' | 'developing' | 'testing' | 'verifying' | 'completed' | 'holding' | 'discontinued'
export type Idea = { id: string; name: string; description: string; tag: IdeaTag; stars: number; status: IdeaStatus; featured: boolean; review?: string; created: string }
export type Routine = { id: string; emoji: string; name: string; log: string[] }
export type Grocery = { id: string; name: string; done: boolean }
export type PostStatus = 'Idea' | 'Brainstorming' | 'Drafting' | 'Ready' | 'Scheduled' | 'Published'
export type PostFormat = 'post' | 'carousel' | 'story' | 'reel' | 'video' | 'thread'
export type Post = { id: string; title: string; date?: string; time?: string; status: PostStatus; platform?: string; format?: PostFormat; caption?: string; jar?: boolean }

// ---- Projects & dev ----
export type ProjectStatus = 'concept' | 'prototype' | 'in development' | 'beta' | 'live' | 'paused'
export type Project = { id: string; emoji: string; name: string; status: ProjectStatus; platform: string; launch?: string; build: string; link?: string; notes: string }
export type FeatureStatus = 'backlog' | 'planned' | 'doing' | 'done'
export type Feature = { id: string; page?: string; project?: string; title: string; status: FeatureStatus; priority: Priority; sprint?: string }
export type BugSeverity = 'low' | 'medium' | 'high' | 'critical'
export type BugStatus = 'open' | 'fixing' | 'testing' | 'fixed' | "won't fix"
export type Bug = { id: string; project?: string; title: string; severity: BugSeverity; status: BugStatus; found: string; notes: string }
export type Sprint = { id: string; page?: string; name: string; start: string; end: string; goal: string }
export type BriefItem = { id: string; text: string; done: boolean }
export type Brief = { id: string; project?: string; number?: number; date: string; title: string; summary: string; body: string; link: string; checklist: BriefItem[]; next: string; read: boolean }
export type Mate = { id: string; name: string; role: string; contact: string; notes: string }

// ---- Social ----
export type Platform = { id: string; page?: string; name: string; handle: string; link: string; goal: string }
export type BrandItem = { id: string; kind: 'color' | 'font' | 'vibe' | 'rule'; value: string; note: string }
export type Copy = { id: string; title: string; text: string; tag: string }

// ---- Blog ----
export type BlogKind = 'blog' | 'newsletter' | 'note'
export type BlogStatus = 'Idea' | 'Outline' | 'Drafting' | 'Editing' | 'Scheduled' | 'Published'
export type BlogPost = {
  id: string; title: string; kind: BlogKind; status: BlogStatus; date?: string
  /** What the post is about, in a line or two. */
  summary: string; body: string; keyword: string; meta: string; url: string; stars: number; updated: string
}

// ---- Shop ----
export type ProductStatus = 'idea' | 'making' | 'listed' | 'sold out' | 'retired'
export type Product = { id: string; page?: string; name: string; store: string; price: number; status: ProductStatus; stock?: number; link: string }
export type Store = { id: string; name: string; link: string; notes: string }
export type Client = { id: string; name: string; contact: string; notes: string }
export type Invoice = { id: string; page?: string; client: string; what: string; amount: number; date: string; due?: string; paid: boolean }
export type Okr = { id: string; objective: string; quarter: string; results: { id: string; text: string; progress: number }[] }

// ---- Money ----
export type Book = 'personal' | 'studio' | 'hustle'
export type Money = { id: string; date: string; amount: number; out: boolean; book: Book; category: string; note: string }
export type Budget = { id: string; category: string; amount: number }

// ---- Me ----
export type CycleDay = { flow?: 'spotting' | 'light' | 'medium' | 'heavy'; symptoms: string[]; note: string }
export type BookStatus = 'want to read' | 'reading' | 'finished' | 'dropped'
export type Reading = { id: string; notes?: string; title: string; author: string; status: BookStatus; pages: number; page: number; started?: string; finished?: string; rating: number; log: Record<string, number> }
export type Note = { id: string; title: string; body: string; color: string; pinned: boolean; sticky: boolean; updated: string }
/** A theme id: one of the built-in themes or one you made in Theme Studio. */
export type Theme = string

export type Data = {
  version: 1
  name: string
  theme: Theme
  tasks: Task[]
  events: CalEvent[]
  releases: Release[]
  goals: Goal[]
  ideas: Idea[]
  routines: Routine[]
  groceries: Grocery[]
  posts: Post[]
  scopes: string[]
  water: Record<string, number>
  waterGoal: number
  mood: Record<string, string>
  dumpDraft: string
  sideHidden?: boolean
  /** What the sidebar calls your HQ, and the little line under it. */
  hqName?: string; hqTagline?: string
  customThemes?: ThemeDef[]
  projects: Project[]; features: Feature[]; bugs: Bug[]; sprints: Sprint[]; team: Mate[]; briefs: Brief[]
  platforms: Platform[]; brand: BrandItem[]; copies: Copy[]
  blog: BlogPost[]
  products: Product[]; stores: Store[]; clients: Client[]; invoices: Invoice[]; okrs: Okr[]
  money: Money[]; budgets: Budget[]; currency: string
  periods: string[]; cycle: Record<string, CycleDay>; cycleLength: number; periodLength: number
  books: Reading[]; pagesGoal: number
  journal: Record<string, string>
  notes: Note[]
}

export const blank = (): Data => ({
  version: 1, name: '', theme: 'cybercore',
  tasks: [], events: [], releases: [], goals: [], ideas: [], routines: [], groceries: [], posts: [],
  scopes: ['Coding', 'Art', 'Business', 'Social', 'Personal'],
  water: {}, waterGoal: 8, mood: {}, dumpDraft: '',
  projects: [], features: [], bugs: [], sprints: [], team: [], briefs: [],
  platforms: [], brand: [], copies: [],
  blog: [],
  products: [], stores: [], clients: [], invoices: [], okrs: [],
  money: [], budgets: [], currency: '$',
  periods: [], cycle: {}, cycleLength: 28, periodLength: 5,
  books: [], pagesGoal: 20,
  journal: {},
  notes: [],
})

type Native = {
  load(): Promise<Data | null>; save(d: Data): Promise<boolean>; notify(t: string, b: string): Promise<void>
  info(): Promise<{ version: string; hotkey: string; dataFolder: string; platform: string }>
  openDataFolder(): Promise<void>; hideQuick(): Promise<void>; showMain(page?: string): Promise<void>
  startWithWindows(on?: boolean): Promise<boolean>
  onChanged(cb: (d: Data) => void): () => void; onGo(cb: (p: string) => void): () => void; onQuickOpen(cb: () => void): () => void
}
export const native: Native | undefined = (window as unknown as { hq?: Native }).hq

const KEY = 'cyberstudios-hq'
let data: Data = blank()
let ready = false
const subs = new Set<() => void>()
const emit = () => subs.forEach(f => f())

/** Older saves may be missing newer lists; fill them in so nothing crashes. */
const fill = (d: Partial<Data> | null): Data => ({ ...blank(), ...(d || {}) })

export async function boot() {
  try {
    let saved = native ? await native.load() : JSON.parse(localStorage.getItem(KEY) || 'null')
    // Dev preview in a browser: start from a read-only copy of this computer's HQ data (see vite.config.ts).
    if (!native && !saved && (import.meta as unknown as { env: { DEV: boolean } }).env.DEV) saved = await fetch('/__hq-dev-data').then(r => r.json()).catch(() => null)
    data = fill(saved)
  } catch { data = blank() }
  ready = true
  native?.onChanged(next => { data = fill(next); emit() })
  emit()
}

let saveTimer: number | undefined
function persist() {
  window.clearTimeout(saveTimer)
  saveTimer = window.setTimeout(() => {
    if (native) void native.save(data)
    else try { localStorage.setItem(KEY, JSON.stringify(data)) } catch { /* designing only */ }
  }, 250)
}

/** Change the data. `fn` gets a copy to edit. */
export function update(fn: (d: Data) => void) {
  const next = structuredClone(data)
  fn(next)
  data = next
  emit()
  persist()
}

export function useData(): Data {
  return useSyncExternalStore(cb => { subs.add(cb); return () => subs.delete(cb) }, () => data)
}
export const isReady = () => ready

export const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4)

/** Dates are kept as YYYY-MM-DD in local time. */
export const todayKey = () => ymd(new Date())
export const parseYmd = (s: string) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d) }
export const daysUntil = (s: string) => Math.round((parseYmd(s).getTime() - parseYmd(todayKey()).getTime()) / 86400000)
export const niceDate = (s: string) => {
  const n = daysUntil(s)
  if (n === 0) return 'today'
  if (n === 1) return 'tomorrow'
  if (n === -1) return 'yesterday'
  return parseYmd(s).toLocaleDateString(undefined, n > 0 && n < 7 ? { weekday: 'short' } : { month: 'short', day: 'numeric' })
}
export const niceTime = (t?: string) => {
  if (!t) return ''
  const [h, m] = t.split(':').map(Number)
  return `${h % 12 || 12}${m ? ':' + String(m).padStart(2, '0') : ''}${h < 12 ? 'am' : 'pm'}`
}

/** A routine's streak: days in a row it was done, counting back from today (or yesterday if today isn't ticked yet). */
export function streak(r: Routine) {
  const done = new Set(r.log)
  let d = new Date()
  if (!done.has(ymd(d))) d = addDays(d, -1)
  let n = 0
  while (done.has(ymd(d))) { n++; d = addDays(d, -1) }
  return n
}

/** Calls `fn` once a minute (and right away). */
export function useMinute(fn: () => void) {
  const latest = useRef(fn)
  latest.current = fn
  useEffect(() => { latest.current(); const t = window.setInterval(() => latest.current(), 30000); return () => window.clearInterval(t) }, [])
}

/** Lists of things with ids, so rooms can share one way of adding, changing and removing rows. */
type Lists = { [K in keyof Data as NonNullable<Data[K]> extends { id: string }[] ? K : never]-?: NonNullable<Data[K]> }
export type ListKey = keyof Lists
export type Row<K extends ListKey> = Lists[K][number]
export const rows = {
  add<K extends ListKey>(key: K, item: Row<K>, first = true) { update(d => { const l = d[key] as unknown as Row<K>[]; if (first) l.unshift(item); else l.push(item) }) },
  set<K extends ListKey>(key: K, id: string, patch: Partial<Row<K>>) { update(d => { const x = (d[key] as unknown as Row<K>[]).find(y => y.id === id); if (x) Object.assign(x, patch) }) },
  remove<K extends ListKey>(key: K, id: string) { update(d => { (d[key] as unknown as Row<K>[]) = (d[key] as unknown as Row<K>[]).filter(y => y.id !== id) }) },
}
export const money = (n: number, cur = '$') => (n < 0 ? '−' : '') + cur + Math.abs(n).toLocaleString(undefined, { minimumFractionDigits: Number.isInteger(n) ? 0 : 2, maximumFractionDigits: 2 })
