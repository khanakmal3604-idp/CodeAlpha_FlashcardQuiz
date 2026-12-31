import { useState } from 'react'
import { ArrowLeft, ArrowRight, Check, X, RefreshCw, Trophy, ChevronRight } from 'lucide-react'
import { norm, type Deck, type Session } from './model.ts'
import { questions, finish, score } from './learning.ts'
import { useApp, Tile, Empty, Bar } from './ui.tsx'

export function Quiz({ deck }: { deck: Deck }) {
  const { db, commit, back, quizDone } = useApp()
  const pool = db.cards.filter((c) => c.deck === deck.id)
  const [list, reorder] = useState(() => questions(pool))
  const [index, setIndex] = useState(0)
  const [answers, save] = useState<string[]>([])
  const [response, set] = useState('')
  const q = list[index],
    submitted = answers[index]
  const again = () => {
    quizDone(false)
    reorder(questions(pool))
    setIndex(0)
    save([])
    set('')
    window.scrollTo(0, 0)
  }
  if (!list.length)
    return (
      <Empty title="No questions available">
        <button onClick={back}>Back to decks</button>
      </Empty>
    )
  if (!q) return <Results session={db.sessions[0]} retry={again} />
  const right = norm(response) === norm(q.a)
  function submit() {
    if (submitted) {
      setIndex(index + 1)
      set('')
      window.scrollTo(0, 0)
      return
    }
    if (!response.trim()) return
    const next = answers.concat(response.trim())
    if (next.length === list.length) {
      if (!commit((db) => finish(db, deck.name, list, next))) return
      quizDone(true)
    }
    save(next)
  }
  return (
    <div className="study stack">
      <div className="between">
        <button className="plain link" onClick={back}>
          <ArrowLeft />
          Exit quiz
        </button>
        <small>
          Question {index + 1} of {list.length}
        </small>
      </div>
      <Bar value={index + 1} max={list.length} />
      <form
        className="panel stack quiz"
        onSubmit={(e) => {
          e.preventDefault()
          submit()
        }}
      >
        <span className="eyebrow">{deck.name}</span>
        <h2>{q.q}</h2>
        {q.options.length ? (
          q.options.map((option, i) => (
            <button
              type="button"
              key={option}
              className={
                'option ' +
                (submitted
                  ? option === q.a
                    ? 'correct'
                    : option === response
                      ? 'incorrect'
                      : ''
                  : option === response
                    ? 'chosen'
                    : '')
              }
              aria-pressed={option === response}
              aria-disabled={!!submitted}
              onClick={() => {
                if (!submitted) set(option)
              }}
            >
              <b>{'ABCD'[i]}</b>
              <span className="grow">{option}</span>
              {submitted && option === q.a && <Check />}
              {submitted && !right && option === response && <X />}
            </button>
          ))
        ) : (
          <label>
            Your answer
            <textarea
              readOnly={!!submitted}
              placeholder="Type the answer from your card"
              value={response}
              maxLength={2000}
              onChange={(e) => set(e.target.value)}
            />
            <small>
              Use the wording on the card. Capital letters and extra spaces do not matter.
            </small>
          </label>
        )}
        {submitted && (
          <div role="status" className={'feedback ' + (right ? 'correct' : 'incorrect')}>
            <strong>{right ? 'Correct!' : 'The answer is ' + q.a}</strong>
            {q.note && <p>{q.note}</p>}
          </div>
        )}
        <button className="primary" disabled={!response.trim()}>
          {submitted
            ? index + 1 === list.length
              ? 'View results'
              : 'Next question'
            : 'Submit answer'}
          <ArrowRight />
        </button>
      </form>
      <small className="center">
        {answers.length === list.length
          ? 'Results saved.'
          : 'Finish the quiz to save your results.'}
      </small>
    </div>
  )
}
export function Results({ session, retry }: { session: Session; retry?: () => void }) {
  const { nav, back } = useApp()
  const { points, total, accuracy } = score(session.events)
  const misses = session.events.filter((e) => !e.ok)
  return (
    <div className="study stack">
      <section className="panel finish stack">
        <Tile icon={Trophy} color={3} />
        <h2>{session.title}</h2>
        <strong className="score">{accuracy}%</strong>
        <p>
          {points} of {total} correct
        </p>
        <div className="flex wrap">
          {retry && (
            <button className="primary" onClick={retry}>
              <RefreshCw />
              Retry quiz
            </button>
          )}
          <button onClick={() => (retry ? nav({ tab: 'Quiz' }, true) : back())}>
            {retry ? 'More quizzes' : 'Go back'}
          </button>
        </div>
      </section>
      <h2>{misses.length ? 'Review missed answers' : 'All answers correct'}</h2>
      {misses.map((e) => (
        <section className="panel stack" key={e.card}>
          <strong>{e.answer?.q}</strong>
          <span className="error">Your answer · {e.answer?.given}</span>
          <span className="success">Correct answer · {e.answer?.a}</span>
        </section>
      ))}
      {retry && (
        <button className="link plain" onClick={() => nav({ tab: 'Progress' })}>
          See progress
          <ChevronRight />
        </button>
      )}
    </div>
  )
}
