import { type Card, type DB, type Answer, type Session, type Run, uid, norm } from './model.ts'
export const pct = (n: number, t: number) => (t ? Math.round((n * 100) / t) : 0)
export const master = (c: Card) => c.wins >= 3
export function dayOf(t = Date.now()) {
  const d = new Date(t)
  return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000
}
export const date = (
  d: number,
  o: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short' },
) => new Date(d * 86400000).toLocaleDateString('en-GB', { ...o, timeZone: 'UTC' })
export function shuffle<T>(items: T[]) {
  const a = items.slice()
  for (let i = a.length - 1; i > 0; i--) {
    let j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}
export function schedule(c: Card, ok: boolean, day: number) {
  const first = { Easy: 3, Medium: 2, Hard: 1 }[c.level],
    factor = { Easy: 2.6, Medium: 2, Hard: 1.6 }[c.level]
  const wins = ok ? c.wins + 1 : 0
  const gap = !ok
    ? 0
    : wins === 1
      ? first
      : Math.min(120, Math.max(c.gap + 1, Math.round(c.gap * factor)))
  return { ...c, wins, gap, seen: c.seen + 1, due: day + gap }
}
export function rate(
  db: DB,
  run: Run,
  id: string,
  ok: boolean,
  answer?: Answer,
  time = Date.now(),
) {
  const c = db.cards.find((x) => x.id === id)
  if (!c) throw Error('Card unavailable.')
  let s = db.sessions.find((x) => x.id === run.id)
  if (!s) {
    s = { ...run, events: [] }
    db.sessions.unshift(s)
  }
  if (s.events.some((e) => e.card === id)) throw Error('Already rated.')
  const day = dayOf(time)
  s.events.push({
    card: id,
    ok,
    time,
    day,
    answer,
    subject: db.decks.find((d) => d.id === c.deck)!.subject,
  })
  Object.assign(c, schedule(c, ok, day))
  if (run.mode === 'Study') db.resume = id
}
export function questions(pool: Card[]) {
  const options = new Map(pool.map((c) => [norm(c.a), c.a]))
  return shuffle(pool)
    .slice(0, 10)
    .map((c) => {
      const others = shuffle([...options].filter(([k]) => k !== norm(c.a)).map(([, a]) => a)).slice(
        0,
        3,
      )
      return { ...c, options: others.length ? shuffle([...others, c.a]) : [] }
    })
}
export function finish(db: DB, title: string, cards: Card[], answers: string[]) {
  if (!cards.length || cards.length !== answers.length) throw Error('Incomplete quiz.')
  const run: Run = { id: uid(), title, mode: 'Quiz' }
  cards.forEach(({ id, q, a }, i) =>
    rate(db, run, id, norm(a) === norm(answers[i]), { q, a, given: answers[i] }),
  )
}
export function score(events: Session['events']) {
  const points = events.filter((e) => e.ok).length
  return { points, total: events.length, accuracy: pct(points, events.length) }
}
export function stats(db: DB, today: number) {
  const events = db.sessions.flatMap((s) => s.events),
    counts = new Map<number, number>()
  events.forEach((e) => counts.set(e.day, (counts.get(e.day) || 0) + 1))
  let streak = 0
  for (let d = counts.has(today) ? today : today - 1; counts.has(d); d--) streak++
  const planned = db.cards.filter((c) => c.due !== null).sort((a, b) => a.due! - b.due!)
  const due = planned.filter((c) => c.due! <= today),
    upcoming = planned.filter((c) => c.due! > today)
  const weak = planned.filter((c) => !c.wins || (c.level === 'Hard' && !master(c)))
  const topics = [
    ...new Set([...db.decks.map((d) => d.subject), ...events.map((e) => e.subject)]),
  ].map((name) => {
    const ids = new Set(db.decks.filter((d) => d.subject === name).map((d) => d.id))
    const cards = db.cards.filter((c) => ids.has(c.deck))
    return {
      name,
      size: cards.length,
      mastered: cards.filter(master).length,
      weak: cards.filter((c) => c.seen && !c.wins).length,
      ...score(events.filter((e) => e.subject === name)),
    }
  })
  return {
    due,
    upcoming,
    weak,
    topics,
    streak,
    counts,
    done: counts.get(today) || 0,
    total: events.length,
    mastered: db.cards.filter(master).length,
    quiz: score(events.filter((e) => e.answer)),
  }
}
