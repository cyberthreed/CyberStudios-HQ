import { addDays, ymd, type Priority } from './dates'

/**
 * The brain-dump sorter. Takes messy text ("call the printer friday, idea: cat plushie??, buy oat milk !high")
 * and splits it into tasks, posts, ideas, groceries, habits and events, picking up dates, times and priorities.
 * Plain rules, no internet: everything stays on this computer.
 */
export type SortedKind = 'task' | 'post' | 'blog' | 'idea' | 'grocery' | 'habit' | 'event'
export type Sorted = { kind: SortedKind; text: string; date?: string; time?: string; priority: Priority }

export const KIND_EMOJI: Record<SortedKind, string> = { task: '🧷', post: '💌', blog: '✍️', idea: '💡', grocery: '🛒', habit: '🌸', event: '🗓️' }

const DAYS = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday']
const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec']
const GROCERIES = /\b(milk|oat milk|eggs|bread|cheese|butter|yogurt|fruit|banana|bananas|apples?|berries|strawberr(y|ies)|veggies|vegetables|lettuce|spinach|rice|pasta|cereal|coffee|tea|snacks|chips|chicken|beef|tofu|juice|water bottles|toilet paper|paper towels|shampoo|conditioner|soap|toothpaste|cat food|cat litter|litter|groceries)\b/i

function findDate(s: string, now: Date): { date?: string; rest: string } {
  let m: RegExpMatchArray | null
  const cut = (match: string) => s.replace(match, ' ')
  if ((m = s.match(/\b(today|tonight)\b/i))) return { date: ymd(now), rest: cut(m[0]) }
  if ((m = s.match(/\b(tomorrow|tmrw|tmr)\b/i))) return { date: ymd(addDays(now, 1)), rest: cut(m[0]) }
  // "sun", "sat", "mon" are real words, so short forms only count after on/by/this/next ("sun screen" isn't Sunday).
  if ((m = s.match(/\b(?:(on|by|this|next) )?(sun|mon|tues?|wed(?:nes)?|thu(?:rs?)?|fri|sat(?:ur)?)(day)?\b/i))
    && (m[1] || m[3] || /^(tue|wed|thu|fri)/i.test(m[2]))) {
    m = [m[0], m[2]] as unknown as RegExpMatchArray
    const want = DAYS.findIndex(d => d.startsWith(m![1].toLowerCase().slice(0, 3)))
    let ahead = (want - now.getDay() + 7) % 7
    if (ahead === 0) ahead = 7
    if (/\bnext\b/i.test(m[0]) && ahead < 7) ahead += 7
    return { date: ymd(addDays(now, ahead)), rest: cut(m[0]) }
  }
  if ((m = s.match(/\b(?:on |by )?(jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*\.? (\d{1,2})(?:st|nd|rd|th)?\b/i))) {
    const d = new Date(now.getFullYear(), MONTHS.indexOf(m[1].toLowerCase().slice(0, 3)), Number(m[2]))
    if (d < addDays(now, -1)) d.setFullYear(d.getFullYear() + 1)
    return { date: ymd(d), rest: cut(m[0]) }
  }
  if ((m = s.match(/\b(?:on |by )?(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?\b/))) {
    const y = m[3] ? (m[3].length === 2 ? 2000 + Number(m[3]) : Number(m[3])) : now.getFullYear()
    const d = new Date(y, Number(m[1]) - 1, Number(m[2]))
    if (!m[3] && d < addDays(now, -1)) d.setFullYear(d.getFullYear() + 1)
    return { date: ymd(d), rest: cut(m[0]) }
  }
  if ((m = s.match(/\bin (\d{1,2}) days?\b/i))) return { date: ymd(addDays(now, Number(m[1]))), rest: cut(m[0]) }
  if ((m = s.match(/\bnext week\b/i))) return { date: ymd(addDays(now, 7)), rest: cut(m[0]) }
  return { rest: s }
}

function findTime(s: string): { time?: string; rest: string } {
  const m = s.match(/\b(?:at |@ ?)?(\d{1,2})(?::(\d{2}))? ?(am|pm|a\.m\.|p\.m\.)\b/i) || s.match(/\b(?:at |@ ?)(\d{1,2}):(\d{2})\b/i)
  if (!m) {
    const noon = s.match(/\b(?:at )?(noon|midnight)\b/i)
    if (noon) return { time: noon[1].toLowerCase() === 'noon' ? '12:00' : '00:00', rest: s.replace(noon[0], ' ') }
    return { rest: s }
  }
  let h = Number(m[1]); const min = Number(m[2] || 0)
  const ap = (m[3] || '').toLowerCase()
  if (ap.startsWith('p') && h < 12) h += 12
  if (ap.startsWith('a') && h === 12) h = 0
  if (h > 23 || min > 59) return { rest: s }
  return { time: `${String(h).padStart(2, '0')}:${String(min).padStart(2, '0')}`, rest: s.replace(m[0], ' ') }
}

function findPriority(s: string): { priority: Priority; rest: string } {
  const m = s.match(/(?:^|\s)!(very ?high|vh|urgent|high|h|moderate|mod|medium|med|m|low|l)\b|(?:^|\s)(!!!|!!)(?=\s|$)/i)
  if (!m) return { priority: '', rest: s }
  const w = (m[1] || m[2]).toLowerCase().replace(' ', '')
  const priority: Priority = w === '!!!' || w === 'veryhigh' || w === 'vh' || w === 'urgent' ? 'Very High'
    : w === '!!' || w === 'high' || w === 'h' ? 'High' : w.startsWith('m') ? 'Moderate' : 'Low'
  return { priority, rest: s.replace(m[0], ' ') }
}

const tidy = (s: string) => s.replace(/\s+/g, ' ').replace(/\s+([,.!?])/g, '$1').replace(/^[\s,.\-–—:;]+|[\s,\-–—:;]+$/g, '').trim()

/** Splits on commas, new lines, semicolons and bullets, but not commas inside a date like "dec 20, 2026". */
export function splitDump(text: string) {
  return text.split(/\n|;|•|(?:,(?!\s*\d{4}))/).map(s => s.trim()).filter(Boolean)
}

export function sortOne(raw: string, now = new Date()): Sorted | null {
  let s = raw.trim().replace(/^[-*·]\s*/, '')
  if (!s) return null
  let kind: SortedKind | null = null
  const lead = s.match(/^(task|todo|to do|post|blog|newsletter|idea|grocery|groceries|buy|habit|event|cal|calendar)\s*[:\-]\s*/i)
  if (lead) {
    const w = lead[1].toLowerCase()
    kind = w.startsWith('task') || w.startsWith('to') ? 'task' : w === 'post' ? 'post' : w === 'blog' || w === 'newsletter' ? 'blog' : w === 'idea' ? 'idea'
      : w.startsWith('grocer') || w === 'buy' ? 'grocery' : w === 'habit' ? 'habit' : 'event'
    s = s.slice(lead[0].length)
  }
  const p = findPriority(s); s = p.rest
  const t = findTime(s); s = t.rest
  const d = findDate(s, now); s = d.rest
  if (!kind) {
    if (/^(write|draft|outline)\b.*\b(blog|newsletter|article)\b|\b(blog post|blog idea|newsletter idea)\b/i.test(s)) kind = 'blog'
    else if (/\?\?\s*$|^(what if|maybe|could|imagine)\b|\bidea\b/i.test(s)) kind = 'idea'
    else if (/^(post|upload|share|film|shoot)\b.*\b(reel|tiktok|story|stories|carousel|post|video|vlog|insta|instagram|youtube|tumblr)\b|^post\b/i.test(s)) kind = 'post'
    else if (/^(buy|get|pick up|grab)\b/i.test(s) && GROCERIES.test(s)) kind = 'grocery'
    else if (/^(buy|grocery)\b/i.test(s)) kind = 'grocery'
    else if (/\b(every ?day|daily|each day|every morning|every night|habit)\b/i.test(s) || /^(read|drink|walk|stretch|meditate|journal) \d+/i.test(s)) kind = 'habit'
    else if (t.time && /\b(appointment|appt|dentist|doctor|nails|hair|lunch|dinner|party|meeting|call with|date|class|concert|birthday|bday)\b/i.test(s)) kind = 'event'
    else kind = 'task'
  }
  let text = s.replace(/\?\?+\s*$/, '')
  if (kind === 'grocery') text = text.replace(/^(buy|get|pick up|grab)\s+/i, '')
  if (kind === 'habit') text = text.replace(/\b(every ?day|daily|each day)\b/i, '')
  if (kind === 'post') text = text.replace(/^post\s+(the\s+)?/i, '')
  if (kind === 'blog') text = text.replace(/^(write|draft|outline)\s+(a\s+|the\s+)?/i, '').replace(/^(blog post|blog idea|newsletter idea)\s*(about|on)?\s*/i, '')
  text = tidy(text)
  if (!text) return null
  return { kind, text, date: d.date, time: t.time, priority: p.priority }
}

export function sortDump(text: string, now = new Date()): Sorted[] {
  return splitDump(text).map(s => sortOne(s, now)).filter((x): x is Sorted => !!x)
}
