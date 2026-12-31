import { useState, useEffect } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Shuffle,
  RotateCw,
  Check,
  RefreshCw,
  PartyPopper,
  BookOpen,
  Eye,
} from 'lucide-react'
import { uid, levels, type Level } from './model.ts'
import { shuffle, rate } from './learning.ts'
import { useApp, Favorite, Bar, Tile, Empty } from './ui.tsx'

export function Study({
  source,
  revision,
  first,
}: {
  source: string[]
  revision: boolean
  first?: string
}) {
  const { db, commit, back, nav } = useApp()
  const [run, setRun] = useState(uid)
  const [random, setRandom] = useState(db.prefs.shuffle && !revision)
  const [pool, setPool] = useState(source)
  const [order, setOrder] = useState(() =>
    random
      ? [first ?? source[0], ...shuffle(source.filter((id) => id !== (first ?? source[0])))]
      : source,
  )
  const [index, setIndex] = useState(() => (first ? Math.max(0, order.indexOf(first)) : 0))
  const [flipped, flip] = useState(false),
    [end, done] = useState(false)
  const card = db.cards.find((c) => c.id === order[index]),
    deck = db.decks.find((d) => d.id === card?.deck)
  const events = db.sessions.find((s) => s.id === run)?.events ?? []
  const rated = events.find((e) => e.card === card?.id)
  function move(i: number) {
    if (i < 0 || i >= order.length) return
    if (
      !revision &&
      !commit((d) => {
        d.resume = order[i]
      })
    )
      return
    flip(false)
    setIndex(i)
    window.scrollTo(0, 0)
  }
  function mark(known: boolean) {
    if (card && deck && flipped && !rated)
      commit((d) =>
        rate(
          d,
          {
            id: run,
            mode: revision ? 'Revision' : 'Study',
            title: revision ? 'Smart revision' : deck.name,
          },
          card.id,
          known,
        ),
      )
  }
  function level(l: Level) {
    if (card)
      commit((d) => {
        d.cards.find((c) => c.id === card.id)!.level = l
      })
  }
  function toggle() {
    if (!card) return
    const next = random ? pool : [card.id, ...shuffle(pool.filter((id) => id !== card.id))]
    setOrder(next)
    setIndex(next.indexOf(card.id))
    setRandom(!random)
    flip(false)
  }
  function next() {
    if (index === order.length - 1) {
      done(true)
      window.scrollTo(0, 0)
    } else move(index + 1)
  }
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (
        e.ctrlKey ||
        e.metaKey ||
        e.altKey ||
        end ||
        document.querySelector('dialog[open]') ||
        e.repeat
      )
        return
      if (
        e.code === 'Space' &&
        (!document.activeElement?.matches('button:focus-visible') ||
          document.activeElement.closest('.face'))
      )
        flip((v) => !v)
      else if (e.key === 'ArrowLeft') move(index - 1)
      else if (e.key === 'ArrowRight') next()
      else if (e.key.toLowerCase() === 'k') mark(true)
      else if (e.key.toLowerCase() === 'p') mark(false)
      else if (e.key.toLowerCase() === 'f' && card)
        commit((d) => {
          d.cards.find((c) => c.id === card.id)!.fav = !card.fav
        })
      else return
      e.preventDefault()
    }
    document.addEventListener('keydown', key)
    return () => document.removeEventListener('keydown', key)
  })
  if (!card || !deck)
    return (
      <Empty title="No cards to study">
        <button onClick={back}>Go back</button>
      </Empty>
    )
  if (end) {
    const known = events.filter((e) => e.ok).length
    const repeat = (ids: string[]) => {
      if (!revision)
        commit((d) => {
          d.resume = ids[0]
        })
      setRun(uid())
      setPool(ids)
      setOrder(ids)
      setRandom(false)
      setIndex(0)
      flip(false)
      done(false)
    }
    return (
      <section className="panel finish stack">
        <Tile icon={PartyPopper} color={2} />
        <h1>Session complete</h1>
        <p>
          You rated {events.length} of {order.length} cards. {known} known · {events.length - known}{' '}
          need practice.
        </p>
        {events.length > known && (
          <button
            className="primary"
            onClick={() => repeat(events.filter((e) => !e.ok).map((e) => e.card))}
          >
            Practice missed cards
          </button>
        )}
        <button onClick={() => repeat(source)}>
          <RefreshCw />
          Study again
        </button>
        <button className="plain link" onClick={() => nav({ tab: 'Home' }, true)}>
          Back to home
        </button>
      </section>
    )
  }
  return (
    <div className="study stack">
      <div className="between">
        <button className="plain link" onClick={back}>
          <ArrowLeft />
          Exit study
        </button>
        <button className={random ? 'soft' : ''} aria-pressed={random} onClick={toggle}>
          <Shuffle />
          Shuffle
        </button>
      </div>
      <div className="between">
        <div className="flex">
          <Tile color={deck.color} />
          <div>
            <small>{revision ? 'Smart revision' : deck.subject}</small>
            <h2>{deck.name}</h2>
          </div>
        </div>
        <strong className="count">
          {index + 1} / {order.length}
        </strong>
      </div>
      <Bar value={index + 1} max={order.length} />
      <div className={'flip ' + (flipped ? 'turned' : '')} key={card.id}>
        <div className="rotor">
          {[false, true].map((side) => (
            <section
              key={String(side)}
              className={'face panel ' + (side ? 'rear' : '')}
              aria-hidden={flipped !== side}
              inert={flipped !== side}
            >
              <div className="between">
                <span className="eyebrow">
                  {side ? <BookOpen /> : <Eye />}
                  {side ? 'Answer' : 'Question'}
                </span>
                <Favorite card={card} />
              </div>
              <div className="question">
                <h2 className={(side ? card.a : card.q).length > 95 ? 'long' : ''}>
                  {side ? card.a : card.q}
                </h2>
                {side && card.note && <p>{card.note}</p>}
              </div>
              <div className="center">
                <button className={side ? '' : 'primary'} onClick={() => flip(!side)}>
                  <RotateCw />
                  {side ? 'Hide Answer' : 'Show Answer'}
                </button>
              </div>
            </section>
          ))}
        </div>
      </div>
      <div className="between steps">
        <button onClick={() => move(index - 1)} disabled={!index}>
          <ChevronLeft />
          Previous
        </button>
        <div className="seg">
          {levels.map((l) => (
            <button
              key={l}
              aria-pressed={card.level === l}
              disabled={!!rated}
              onClick={() => level(l)}
            >
              {l}
            </button>
          ))}
        </div>
        {index === order.length - 1 ? (
          <button className="primary" onClick={next}>
            Finish
            <ArrowRight />
          </button>
        ) : (
          <button onClick={next}>
            Next
            <ChevronRight />
          </button>
        )}
      </div>
      {rated ? (
        <div className="soft rating" role="status">
          <Check />
          {rated.ok
            ? 'Known. Review in ' + card.gap + (card.gap === 1 ? ' day.' : ' days.')
            : 'Saved to today’s revision queue.'}
        </div>
      ) : flipped ? (
        <div className="pair">
          <button className="incorrect" onClick={() => mark(false)}>
            <RefreshCw />
            Need Practice
          </button>
          <button className="correct" onClick={() => mark(true)}>
            <Check />
            Known
          </button>
        </div>
      ) : (
        <small className="center">Think of your answer, then reveal the card to rate it.</small>
      )}
      <small className="keys">← → Navigate　 Space Flip　 K Known　 P Practice　 F Favorite</small>
    </div>
  )
}
