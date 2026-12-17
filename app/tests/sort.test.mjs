// Brain-dump sorter checks. Run with: npm test (builds sort.ts on the fly with esbuild).
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { buildSync } from 'esbuild'
import { fileURLToPath } from 'node:url'

const out = buildSync({ entryPoints: [fileURLToPath(new URL('../src/sort.ts', import.meta.url))], bundle: true, format: 'esm', write: false, platform: 'neutral' })
const { sortDump } = await import('data:text/javascript;base64,' + Buffer.from(out.outputFiles[0].text).toString('base64'))

const tue = new Date(2026, 11, 15, 9) // Tuesday Dec 15 2026

test('sorts the mockup dump', () => {
  const s = sortDump('call the printer about stickers friday, post the skin reel tomorrow 7pm, idea: cat plushie?? , buy oat milk, finish the 1.2 patch notes !high, read 20 pages', tue)
  assert.deepEqual(s.map(x => x.kind), ['task', 'post', 'idea', 'grocery', 'task', 'habit'])
  assert.equal(s[0].date, '2026-12-18'); assert.equal(s[0].text, 'call the printer about stickers')
  assert.equal(s[1].date, '2026-12-16'); assert.equal(s[1].time, '19:00'); assert.equal(s[1].text, 'skin reel')
  assert.equal(s[2].text, 'cat plushie')
  assert.equal(s[3].text, 'oat milk')
  assert.equal(s[4].priority, 'High'); assert.equal(s[4].text, 'finish the 1.2 patch notes')
})

test('dates and times', () => {
  const [a, b, c, d] = sortDump('dentist dec 20 at 3:30pm\nsend invoice 1/5\nnails next tue 2pm\npay rent in 3 days', tue)
  assert.equal(a.kind, 'event'); assert.equal(a.date, '2026-12-20'); assert.equal(a.time, '15:30')
  assert.equal(b.date, '2027-01-05')
  assert.equal(c.date, '2026-12-22'); assert.equal(c.time, '14:00')
  assert.equal(d.date, '2026-12-18')
})

test('short day words are not dates', () => {
  const [a] = sortDump('buy sun screen', tue)
  assert.equal(a.date, undefined); assert.equal(a.text, 'sun screen')
})

test('blog ideas go to the Blog room, not Social Studio', () => {
  const s = sortDump('write a blog post about the new release friday, blog: behind the scenes diary, newsletter: monthly digest, post the skin reel tomorrow', tue)
  assert.deepEqual(s.map(x => x.kind), ['blog', 'blog', 'blog', 'post'])
  assert.equal(s[0].text, 'the new release'); assert.equal(s[0].date, '2026-12-18')
  assert.equal(s[1].text, 'behind the scenes diary')
})
