import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  seed,
  saveDeck,
  saveCard,
  remove,
  uid,
  validate,
  reset,
  exportCards,
  merge,
} from '../src/model.ts'
import { schedule, rate, stats, questions, score, finish, dayOf, master } from '../src/learning.ts'
test('deck and card CRUD, clearing resume and cascade', () => {
  const db = seed(),
    deck = { id: uid(), name: 'Study', subject: 'Science', color: 1 }
  saveDeck(db, deck)
  saveDeck(db, { ...deck, name: 'Updated' })
  const card = { ...db.cards[0], id: uid(), deck: deck.id }
  saveCard(db, card)
  saveCard(db, { ...card, a: 'Updated' })
  assert.equal(db.cards.at(-1).a, 'Updated')
  assert.equal(db.decks.at(-1).name, 'Updated')
  db.resume = card.id
  remove(db, 'card', card.id)
  assert.equal(db.resume, null)
  saveCard(db, card)
  remove(db, 'deck', deck.id)
  assert.equal(db.cards.length, 32)
  assert.equal(db.decks.length, 5)
})
test('invalid contents, duplicates and orphan references fail validation', () => {
  for (const entry of [
    { q: ' ' },
    { a: '' },
    { tags: ['x'.repeat(35)] },
    { deck: 'missing' },
    { id: uid() },
  ]) {
    const db = seed()
    assert.throws(() => {
      saveCard(db, { ...db.cards[0], ...entry })
      validate(db)
    })
  }
})
test('fresh state has no invented activity and round trips safely', () => {
  const db = seed()
  assert.equal(stats(db, dayOf()).total, 0)
  assert.deepEqual(validate(JSON.parse(JSON.stringify(db))), db)
  assert.throws(() => validate({ ...db, decks: [] }))
})
test('misses return today, three wins confer mastery, hard intervals are shorter', () => {
  let c = seed().cards[0]
  assert.ok(
    schedule({ ...c, level: 'Hard' }, true, 1).due < schedule({ ...c, level: 'Easy' }, true, 1).due,
  )
  for (let i = 0; i < 3; i++) {
    const next = schedule(c, true, c.due ?? 1)
    assert.ok(next.gap > c.gap)
    c = next
  }
  assert.ok(master(c))
  c = schedule(c, false, 19)
  assert.equal(c.due, 19)
  assert.equal(c.wins, 0)
})
test('one rating per card per run, streak across local year boundary', () => {
  const db = seed(),
    c = db.cards[0],
    at = new Date(2027, 0, 1, 15).getTime(),
    run = { id: uid(), mode: 'Study', title: 'Example' }
  rate(db, run, c.id, false, undefined, at - 86400000)
  assert.throws(() => rate(db, run, c.id, true, undefined, at))
  rate(db, { ...run, id: uid() }, c.id, true, undefined, at)
  const s = stats(db, dayOf(at))
  assert.equal(s.done, 1)
  assert.equal(s.streak, 2)
  assert.equal(s.upcoming.length, 1)
  assert.equal(stats(db, dayOf(at) + 2).streak, 0)
  reset(db)
  assert.equal(db.sessions.length, 0)
  assert.equal(c.seen, 0)
})
test('unique options, typed fallback, scores and history integrity', () => {
  const db = seed(),
    qs = questions(db.cards.slice(0, 6))
  assert.equal(new Set(qs[0].options).size, 4)
  assert.equal(questions([db.cards[0]])[0].options.length, 0)
  finish(
    db,
    'Quiz',
    qs,
    qs.map((q, i) => (i % 2 ? 'wrong' : ' ' + q.a.toUpperCase() + ' ')),
  )
  assert.deepEqual(score(db.sessions[0].events), { points: 3, total: 6, accuracy: 50 })
  assert.equal(stats(validate(db), dayOf()).quiz.accuracy, 50)
  db.sessions[0].events[0].ok = false
  assert.throws(() => validate(db))
})
test('import skips duplicates, restores missing cards and rejects broken packs', () => {
  const db = seed(),
    p = exportCards(db)
  assert.equal(merge(db, p), 0)
  remove(db, 'deck', db.decks[0].id)
  assert.equal(merge(db, p), 8)
  assert.throws(() => merge(db, { ...p, decks: [] }))
})
test('content edits restart mastery and preserve historical quiz answers', () => {
  const db = seed(),
    c = db.cards[0]
  finish(db, 'Python', [c], [c.a])
  const prior = c.a
  saveCard(db, { ...c, a: 'Edited' })
  assert.equal(db.cards[0].wins, 0)
  assert.equal(validate(db).sessions[0].events[0].answer.a, prior)
})
