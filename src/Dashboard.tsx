import { useState } from 'react'
import {
  ArrowRight,
  ArrowLeft,
  ChevronRight,
  Layers3,
  CopyCheck,
  RotateCcw,
  FolderOpen,
  Play,
  Flame,
  Plus,
  Clock3,
  Target,
  BrainCircuit,
  Star,
  CalendarDays,
  ChartNoAxesCombined,
  GraduationCap,
  BookOpen,
  type LucideIcon,
} from 'lucide-react'
import { useApp, Art, Heading, Bar, Tile, Empty, Icon, DeckRow } from './ui.tsx'
import { date, pct, score } from './learning.ts'
import { type Card } from './model.ts'
function Metrics({ extended = false }: { extended?: boolean }) {
  const { db, s } = useApp()
  const rows: [LucideIcon, number, string, string | number][] = extended
    ? [
        [Layers3, 0, 'Total reviews', s.total],
        [Target, 1, 'Quiz accuracy', s.quiz.total ? s.quiz.accuracy + '%' : '—'],
        [CopyCheck, 4, 'Mastery', pct(s.mastered, db.cards.length) + '%'],
        [Flame, 3, 'Day streak', s.streak],
      ]
    : [
        [Layers3, 0, 'Flashcards', db.cards.length],
        [FolderOpen, 1, 'Study decks', db.decks.length],
        [CopyCheck, 4, 'Mastered', s.mastered],
        [RotateCcw, 3, 'Due today', s.due.length],
      ]
  return (
    <div className="metrics">
      {rows.map(([icon, color, title, value]) => (
        <div key={title} className="panel flex">
          <Tile icon={icon} color={color} />
          <div>
            <strong>{value}</strong>
            <small>{title}</small>
          </div>
        </div>
      ))}
    </div>
  )
}
function Goal() {
  const { s, db } = useApp()
  const goal = db.prefs.goal,
    progress = Math.min(100, pct(s.done, goal))
  return (
    <div className="panel goal">
      <div className="between">
        <h2>Daily goal</h2>
        <span className="streak">
          <Flame />
          {s.streak}-day streak
        </span>
      </div>
      <div className="flex daily">
        <div className="ring">
          <svg viewBox="0 0 106 106">
            <circle cx={53} cy={53} r={46} />
            <circle
              cx={53}
              cy={53}
              r={46}
              opacity={progress ? 1 : 0}
              pathLength={100}
              strokeDasharray={progress + ' 100'}
            />
          </svg>
          <strong>{progress}%</strong>
        </div>
        <div>
          <h2>
            {s.done} <span>/ {goal}</span>
          </h2>
          <p>cards reviewed</p>
          <small>{s.done >= goal ? 'Goal reached!' : goal - s.done + ' to go'}</small>
        </div>
      </div>
    </div>
  )
}
function Week({ large = false }: { large?: boolean }) {
  const { s, today } = useApp()
  const [offset, set] = useState(0),
    [pick, choose] = useState<number | null>(null)
  const days = Array.from({ length: 7 }, (_, i) => today - offset * 7 + i - 6)
  const values = days.map((d) => s.counts.get(d) || 0),
    max = Math.max(1, ...values)
  const value = pick !== null ? s.counts.get(pick) || 0 : values.reduce((a, b) => a + b, 0)
  return (
    <section className={'panel week ' + (large ? 'large' : '')}>
      <div className="between">
        <h2>Weekly activity</h2>
        <div className="flex tight">
          <Icon
            label="Previous week"
            icon={ArrowLeft}
            on={() => {
              set(offset + 1)
              choose(null)
            }}
          />
          <Icon
            label="Next week"
            icon={ArrowRight}
            disabled={!offset}
            on={() => {
              set(offset - 1)
              choose(null)
            }}
          />
        </div>
      </div>
      <small aria-live="polite">
        {pick !== null ? date(pick) : date(days[0]) + ' – ' + date(days[6])} · {value} review
        {value === 1 ? '' : 's'}
      </small>
      <div className="chart">
        {days.map((d, i) => (
          <button
            key={d}
            className={'plain ' + (pick === d ? 'picked' : '') + (d === today ? ' now' : '')}
            aria-label={date(d) + ', ' + values[i] + ' reviews'}
            aria-pressed={pick === d}
            onClick={() => choose(pick === d ? null : d)}
          >
            <span className="track">
              <i style={{ height: (values[i] * 100) / max + '%' }} />
            </span>
            <span>{date(d, { weekday: 'short' })}</span>
          </button>
        ))}
      </div>
    </section>
  )
}
export function History({
  quizzes = false,
  compact = false,
}: {
  quizzes?: boolean
  compact?: boolean
}) {
  const { db, nav } = useApp()
  const [limit, more] = useState(6)
  const list = db.sessions.filter((s) => !quizzes || s.mode === 'Quiz')
  return (
    <section className="panel history">
      <div className="between">
        <h2>{quizzes ? 'Quiz history' : compact ? 'Recent sessions' : 'Session history'}</h2>
        {compact && !!list.length && (
          <button className="link plain" onClick={() => nav({ tab: 'Progress' })}>
            View all
            <ChevronRight />
          </button>
        )}
      </div>
      {!list.length && (
        <div className="hint flex">
          <Clock3 />
          <span>
            {quizzes
              ? 'Finish a quiz to see your score and missed answers here.'
              : 'Your first rated card or finished quiz will start your history.'}
          </span>
        </div>
      )}
      {list.slice(0, compact ? 3 : limit).map((s) => {
        const last = s.events.at(-1)!,
          quiz = s.mode === 'Quiz'
        const row = (
          <>
            <Tile
              color={quiz ? 1 : s.mode === 'Study' ? 0 : 3}
              icon={quiz ? BrainCircuit : s.mode === 'Study' ? BookOpen : RotateCcw}
            />
            <div className="grow">
              <strong>{s.title}</strong>
              <small>
                {s.mode} · {date(last.day)} ·{' '}
                {new Date(last.time).toLocaleTimeString('en-GB', {
                  hour: '2-digit',
                  minute: '2-digit',
                })}
              </small>
            </div>
            <span>
              {quiz
                ? score(s.events).accuracy + '%'
                : score(s.events).points + ' / ' + s.events.length + ' known'}
            </span>
            {quiz && <ChevronRight />}
          </>
        )
        return quiz ? (
          <button
            key={s.id}
            className="row plain"
            onClick={() => nav({ tab: 'Quiz', result: s.id })}
          >
            {row}
          </button>
        ) : (
          <div key={s.id} className="row">
            {row}
          </div>
        )
      })}
      {!compact && list.length > limit && (
        <button className="link plain" onClick={() => more(limit + 10)}>
          Show more
        </button>
      )}
    </section>
  )
}
export function Home() {
  const { db, s, today, nav, study, modal, revise } = useApp()
  const hour = new Date().getHours(),
    name = db.prefs.name.split(' ')[0]
  const chosen = db.cards.find((c) => c.id === db.resume) ?? db.cards[0]
  const deck = db.decks.find((d) => d.id === chosen?.deck),
    group = db.cards.filter((c) => c.deck === chosen?.deck)
  const recommended = s.due[0] ?? s.upcoming[0]
  return (
    <div className="dashboard stack">
      <div className="greet">
        <h1>
          Good {hour < 12 ? 'morning' : hour < 17 ? 'afternoon' : 'evening'}
          {name ? ', ' + name : ''}!
        </h1>
        <p className="flex">
          <CalendarDays />
          {date(today, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}
        </p>
      </div>
      <div className="board">
        <section className="hero">
          <div className="heroText">
            <span className="eyebrow">
              <Layers3 /> {db.resume ? 'Pick up where you left off' : 'Start learning'}
            </span>
            <h2>{deck?.name ?? 'Make your first card'}</h2>
            {deck ? (
              <p>
                Card {group.indexOf(chosen) + 1} of {group.length} · {deck.subject}
              </p>
            ) : (
              <p>Create your own study library.</p>
            )}
            {deck ? (
              <button className="primary" onClick={() => study(deck.id, chosen.id)}>
                <Play fill="currentColor" />
                Continue Learning
              </button>
            ) : (
              <button
                className="primary"
                onClick={() => modal(db.decks.length ? { type: 'card' } : { type: 'deck' })}
              >
                <Plus />
                {db.decks.length ? 'New card' : 'New deck'}
              </button>
            )}
          </div>
          <Art />
        </section>
        <Goal />
      </div>
      <Metrics />
      <div className="board">
        <section className="panel decksHome">
          <div className="between">
            <h2>My decks</h2>
            <button className="plain link" onClick={() => nav({ tab: 'My decks' })}>
              View all
              <ArrowRight />
            </button>
          </div>
          {db.decks.slice(0, 4).map((d) => (
            <DeckRow d={d} key={d.id} />
          ))}
          {!db.decks.length && (
            <Empty title="No decks yet">
              <button onClick={() => modal({ type: 'deck' })}>New deck</button>
            </Empty>
          )}
        </section>
        <div className="stack">
          <Week />
          <section className="panel suggestion">
            <div className="between">
              <h2>Smart revision</h2>
              <Icon
                icon={ArrowRight}
                label="Open revision queue"
                on={() => nav({ tab: 'Smart revision' })}
              />
            </div>
            {recommended ? (
              <>
                <small>
                  {s.due.length
                    ? s.due.length + ' due today'
                    : 'Next review · ' + date(recommended.due!)}
                </small>
                <button
                  className="plain snippet"
                  onClick={() => revise(s.due.length ? s.due : [recommended])}
                >
                  {recommended.q}
                </button>
              </>
            ) : (
              <p>Rate a card to get your first review date.</p>
            )}
          </section>
        </div>
      </div>
      <History compact />
    </div>
  )
}
function CardList({ cards, empty }: { cards: Card[]; empty: string }) {
  const { db, today, revise } = useApp()
  const [limit, more] = useState(6)
  if (!cards.length) return <p>{empty}</p>
  return (
    <>
      {cards.slice(0, limit).map((c) => {
        const d = db.decks.find((d) => d.id === c.deck)!
        return (
          <button key={c.id} className="plain row" onClick={() => revise([c])}>
            <Tile color={d.color} />
            <div className="grow">
              <strong>{c.q}</strong>
              <small>
                {d.name} · {c.due === null ? 'New' : c.due <= today ? 'Due today' : date(c.due)} ·{' '}
                {c.level}
              </small>
            </div>
            <ChevronRight />
          </button>
        )
      })}
      {limit < cards.length && (
        <button className="link plain" onClick={() => more(limit + 12)}>
          Show more
        </button>
      )}
    </>
  )
}
export function Revision() {
  const { s, db, nav, revise } = useApp()
  return (
    <div className="stack wideGap">
      <Heading
        title="Smart revision"
        detail="Missed cards come back today. Three successful recalls in a row count as mastery."
      />
      <section className="panel stack">
        <div className="between wrap">
          <h2>Today’s queue · {s.due.length}</h2>
          {!!s.due.length && (
            <button className="primary" onClick={() => revise(s.due)}>
              <Play />
              Review now
            </button>
          )}
        </div>
        <CardList
          cards={s.due}
          empty="You’re all caught up. Study new cards or take a quiz to plan your next review."
        />
        {!s.due.length && (
          <button className="link plain" onClick={() => nav({ tab: 'My decks' })}>
            Study a deck
            <ArrowRight />
          </button>
        )}
      </section>
      <div className="columns">
        <section className="panel stack">
          <h2>Weak topics</h2>
          {s.topics
            .filter((t) => t.weak > 0)
            .map((t) => (
              <div key={t.name}>
                {t.name} · {t.weak} missed
              </div>
            ))}
          {!s.topics.some((t) => t.weak) && <p>No outstanding misses.</p>}
          <small>Review missed cards before starting a new topic.</small>
        </section>
        <section className="panel stack">
          <h2>Mastered topics</h2>
          {s.topics
            .filter((t) => t.size && t.mastered === t.size)
            .map((t) => (
              <div key={t.name} className="success">
                {t.name}
              </div>
            ))}
          <p>
            {s.mastered} of {db.cards.length} cards mastered. Master every card in a subject to
            complete it.
          </p>
        </section>
      </div>
      <section className="panel stack">
        <h2>Upcoming reviews</h2>
        <CardList cards={s.upcoming} empty="Your next scheduled reviews will appear here." />
      </section>
      <section className="panel stack">
        <h2 className="flex">
          <Star />
          Favorites
        </h2>
        <CardList cards={db.cards.filter((c) => c.fav)} empty="Star a flashcard to save it here." />
      </section>
    </div>
  )
}
export function Progress() {
  const { s } = useApp()
  return (
    <div className="stack wideGap">
      <Heading
        title="Your progress"
        detail="Every rated flashcard and every answer in a completed quiz counts as one review."
      />
      <Metrics extended />
      <div className="columns">
        <Week large />
        <section className="panel stack">
          <h2 className="flex">
            <Target />
            Quiz accuracy
          </h2>
          <strong className="score">{s.quiz.total ? s.quiz.accuracy + '%' : '—'}</strong>
          <Bar value={s.quiz.points} max={s.quiz.total} />
          <p>
            {s.quiz.total
              ? s.quiz.points + ' correct answers out of ' + s.quiz.total
              : 'Finish a quiz to see your accuracy.'}
          </p>
          <small>{s.done} reviews today</small>
        </section>
      </div>
      <section className="panel stack">
        <h2 className="flex">
          <ChartNoAxesCombined />
          Subject performance
        </h2>
        <small>
          Recall includes cards marked Known and correct quiz answers. Mastery uses your current
          cards.
        </small>
        {!s.topics.length && <p>Add a deck to track your subjects.</p>}
        {s.topics.map((t) => (
          <div key={t.name} className="topic">
            <div className="between">
              <strong>{t.name}</strong>
              <small>
                {t.total ? t.accuracy + '% recall · ' + t.total + ' reviews' : 'No reviews'}
              </small>
            </div>
            <Bar value={t.accuracy} />
            <small>
              {t.mastered} / {t.size} mastered
            </small>
          </div>
        ))}
      </section>
      <section className="panel stack">
        <h2 className="flex">
          <GraduationCap />
          Difficult flashcards
        </h2>
        <CardList
          cards={s.weak}
          empty="Missed cards and hard cards you’re still learning will appear here."
        />
      </section>
      <History />
    </div>
  )
}
