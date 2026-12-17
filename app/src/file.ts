import { todayKey, uid, update } from './store'
import type { Sorted } from './sort'

const EMOJI: [RegExp, string][] = [[/read|book|pages/i, '📖'], [/water|drink/i, '💧'], [/walk|run|gym|stretch|yoga|workout/i, '🏃'],
  [/vitamin|supplement|pill|meds/i, '💊'], [/sugar|snack/i, '🍬'], [/journal|write/i, '📓'], [/meditat|breath/i, '🧘'], [/skin|face|teeth/i, '🫧'], [/sleep|bed/i, '🌙']]

/** Puts sorted brain-dump items where they belong: tasks, posts, ideas, groceries, routines, calendar. */
export function fileSorted(items: Sorted[]) {
  update(d => {
    const now = todayKey()
    for (const it of items) {
      if (it.kind === 'task') d.tasks.unshift({ id: uid(), title: it.text, done: false, due: it.date, time: it.time, priority: it.priority, created: now })
      else if (it.kind === 'post') d.posts.unshift({ id: uid(), title: it.text, date: it.date, time: it.time, status: it.date ? 'Scheduled' : 'Idea' })
      else if (it.kind === 'blog') d.blog.unshift({ id: uid(), title: it.text, kind: 'blog', status: 'Idea', date: it.date, summary: '', body: '', keyword: '', meta: '', url: '', stars: it.priority === 'Very High' ? 3 : it.priority === 'High' ? 2 : 0, updated: new Date().toISOString() })
      else if (it.kind === 'idea') d.ideas.unshift({ id: uid(), name: it.text, description: '', tag: 'project idea', stars: it.priority === 'Very High' ? 3 : it.priority === 'High' ? 2 : 1, status: 'fragment', featured: false, created: now })
      else if (it.kind === 'grocery') d.groceries.unshift({ id: uid(), name: it.text, done: false })
      else if (it.kind === 'habit') d.routines.push({ id: uid(), emoji: EMOJI.find(([re]) => re.test(it.text))?.[1] || '🌸', name: it.text, log: [] })
      else d.events.push({ id: uid(), title: it.text, date: it.date || now, time: it.time, kind: 'personal' })
    }
  })
}
