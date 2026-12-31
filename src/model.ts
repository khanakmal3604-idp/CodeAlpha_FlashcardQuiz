import { z } from 'zod'
import { samples } from './samples.ts'
export const uid = () =>
  Array.from(crypto.getRandomValues(new Uint32Array(4)), (n) => n.toString(36)).join('-')
export const norm = (s: string) => s.trim().toLowerCase().replace(/\s+/g, ' ')
export const levels = ['Easy', 'Medium', 'Hard'] as const
const line = (n: number) => z.string().trim().min(1).max(n)
const id = line(80),
  count = z.number().int().min(0).max(1e8),
  day = z.number().int().min(-100000).max(500000)
const deck = z.object({
  id,
  name: line(64),
  subject: line(40),
  color: z.number().int().min(0).max(5),
})
const content = z.object({
  id,
  deck: id,
  q: line(1000),
  a: line(2000),
  note: z.string().max(1800),
  tags: z.array(line(32)).max(10),
  level: z.enum(levels),
})
const card = content.extend({
  fav: z.boolean(),
  wins: count,
  seen: count,
  gap: count,
  due: day.nullable(),
})
const prefs = z.object({
  started: z.boolean(),
  name: z.string().trim().max(32),
  goal: z.number().int().min(1).max(200),
  shuffle: z.boolean(),
  dark: z.boolean(),
})
const answer = z.object({ q: line(1000), a: line(2000), given: line(2000) })
const event = z.object({
  card: id,
  ok: z.boolean(),
  day,
  time: z.number().int().min(0).max(4e13),
  subject: line(40),
  answer: answer.optional(),
})
const session = z.object({
  id,
  mode: z.enum(['Study', 'Quiz', 'Revision']),
  title: line(80),
  events: z.array(event).min(1),
})
const schema = z.object({
  version: z.literal(1),
  prefs,
  decks: z.array(deck).max(500),
  cards: z.array(card).max(10000),
  sessions: z.array(session),
  resume: id.nullable(),
})
export type DB = z.infer<typeof schema>
export type Deck = z.infer<typeof deck>
export type Card = z.infer<typeof card>
export type Level = Card['level']
export type Session = z.infer<typeof session>
export type Run = Omit<Session, 'events'>
export type Answer = z.infer<typeof answer>
export type Change = (data: DB) => void
export type Commit = (f: Change, message?: string) => boolean
export const key = 'recalliq.library.v1'
const fresh = { seen: 0, wins: 0, gap: 0, due: null }
export function seed(): DB {
  const decks = samples.map(([name, subject], color) => ({ id: uid(), name, subject, color }))
  const cards = samples.flatMap(([, , items], i) =>
    items.map((s, j) => {
      const [q, a, note] = s.split('|')
      return {
        id: uid(),
        deck: decks[i].id,
        q,
        a,
        note,
        tags: [],
        fav: false,
        level: levels[j < 2 ? 0 : j < 5 ? 1 : 2],
        ...fresh,
      }
    }),
  )
  return {
    version: 1,
    decks,
    cards,
    sessions: [],
    prefs: { name: '', goal: 10, started: false, shuffle: false, dark: false },
    resume: null,
  }
}
function ensure(good: unknown, msg: string) {
  if (!good) throw Error(msg)
}
function unique(a: string[]) {
  return a.length === new Set(a).size
}
function refs(d: Deck[], c: z.infer<typeof content>[]) {
  const ids = new Set(d.map((x) => x.id))
  ensure(ids.size === d.length && unique(d.map((x) => norm(x.name))), 'Choose a unique deck name.')
  ensure(
    unique(c.map((x) => x.id)) && unique(c.map((x) => JSON.stringify([x.deck, norm(x.q)]))),
    'This deck already has that question.',
  )
  ensure(
    c.every((x) => ids.has(x.deck)),
    'Choose an existing deck.',
  )
}
export function validate(raw: unknown) {
  const data = schema.parse(raw)
  refs(data.decks, data.cards)
  ensure(data.resume === null || data.cards.some((c) => c.id === data.resume), 'Invalid position.')
  ensure(
    data.cards.every((c) => c.wins <= c.seen && c.seen > 0 === (c.due !== null)),
    'Invalid progress.',
  )
  ensure(unique(data.sessions.map((s) => s.id)), 'Repeated sessions.')
  for (const s of data.sessions) {
    ensure(unique(s.events.map((e) => e.card)), 'This card has already been rated.')
    for (const e of s.events)
      ensure(
        s.mode === 'Quiz'
          ? e.answer && e.ok === (norm(e.answer.a) === norm(e.answer.given))
          : !e.answer,
        'Inconsistent quiz history.',
      )
  }
  return data
}
export function read() {
  const raw = localStorage.getItem(key)
  return raw === null ? seed() : validate(JSON.parse(raw))
}
export function write(db: DB, change: Change) {
  const copy = structuredClone(db)
  change(copy)
  const next = validate(copy)
  const raw = JSON.stringify(next)
  ensure(
    new Blob([raw]).size <= 4000000,
    'Storage limit reached. Save a backup before reducing your library or resetting progress.',
  )
  localStorage.setItem(key, raw)
  return next
}
export function saveDeck(db: DB, d: Deck) {
  const value = deck.parse(d),
    old = db.decks.find((x) => x.id === d.id)
  if (old) Object.assign(old, value)
  else db.decks.push(value)
}
export function saveCard(db: DB, c: z.infer<typeof content>) {
  const next = content.parse(c),
    old = db.cards.find((x) => x.id === c.id)
  if (old) Object.assign(old, next, old.q !== next.q || old.a !== next.a ? fresh : {})
  else db.cards.push({ ...next, ...fresh, fav: false })
}
export function remove(db: DB, kind: 'card' | 'deck', id: string) {
  if (kind === 'deck') db.decks = db.decks.filter((d) => d.id !== id)
  db.cards = db.cards.filter((c) => (kind === 'deck' ? c.deck : c.id) !== id)
  if (!db.cards.some((c) => c.id === db.resume)) db.resume = null
}
export function reset(db: DB) {
  db.sessions = []
  db.resume = null
  db.cards.forEach((c) => Object.assign(c, fresh))
}
const pack = z.object({
  format: z.literal('RecallIQ-cards-1'),
  decks: z.array(deck).max(500),
  cards: z.array(content).max(10000),
})
export const exportCards = (db: DB) =>
  pack.parse({ format: 'RecallIQ-cards-1', decks: db.decks, cards: db.cards })
export function merge(db: DB, raw: unknown) {
  const p = pack.parse(raw)
  refs(p.decks, p.cards)
  const map = new Map<string, string>()
  for (const d of p.decks) {
    const old = db.decks.find((x) => norm(x.name) === norm(d.name))
    const id = old?.id ?? uid()
    if (!old) saveDeck(db, { ...d, id })
    map.set(d.id, id)
  }
  const known = new Set(db.cards.map((c) => JSON.stringify([c.deck, norm(c.q)])))
  let added = 0
  for (const c of p.cards) {
    const deck = map.get(c.deck)!
    if (!known.has(JSON.stringify([deck, norm(c.q)]))) {
      saveCard(db, { ...c, deck, id: uid() })
      added++
    }
  }
  return added
}
