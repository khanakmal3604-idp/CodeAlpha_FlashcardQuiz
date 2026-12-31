import { useState, type FormEvent } from 'react'
import {
  Star,
  Trash2,
  Plus,
  ArrowLeft,
  Pencil,
  Play,
  BrainCircuit,
  Check,
  FolderPlus,
  ChevronDown,
} from 'lucide-react'
import {
  uid,
  saveCard,
  saveDeck,
  levels,
  remove,
  norm,
  type Card,
  type Deck,
  type Level,
} from './model.ts'
import { master, pct } from './learning.ts'
import {
  useApp,
  Dialog,
  SearchBox,
  Icon,
  Tile,
  Empty,
  Bar,
  Heading,
  deckIcons,
  Favorite,
  type Modal,
} from './ui.tsx'

export function Editor({ data }: { data: Modal }) {
  const { db, commit, modal } = useApp()
  const c = data.type === 'card' ? data.card : undefined
  const d = data.type === 'deck' ? data.deck : undefined
  const [color, setColor] = useState(d?.color ?? db.decks.length % 6)
  const [error, setError] = useState('')
  const cancel = () => modal(null)
  if (data.type === 'confirm')
    return (
      <Dialog title={data.title}>
        <p>{data.detail}</p>
        <div className="actions">
          <button onClick={cancel} autoFocus>
            Cancel
          </button>
          <button
            className="danger"
            onClick={() => {
              cancel()
              data.action()
            }}
          >
            {data.label}
          </button>
        </div>
      </Dialog>
    )
  const isDeck = data.type === 'deck'
  const title = isDeck ? (d ? 'Edit deck' : 'New deck') : c ? 'Edit flashcard' : 'New flashcard'
  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const form = new FormData(e.currentTarget)
    const get = (k: string) => String(form.get(k) || '').trim()
    if (isDeck && (!get('name') || !get('subject')))
      return setError('Enter a deck name and a subject.')
    if (!isDeck && (!get('question') || !get('answer')))
      return setError('Both the question and the answer are required.')
    const tags = get('tags')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
    if (tags.length > 10 || tags.some((t) => t.length > 32))
      return setError('Use up to 10 tags of 32 characters each.')
    if (
      commit(
        (draft) => {
          if (isDeck)
            saveDeck(draft, {
              id: d?.id ?? uid(),
              name: get('name'),
              subject: get('subject'),
              color,
            })
          else
            saveCard(draft, {
              id: c?.id ?? uid(),
              q: get('question'),
              a: get('answer'),
              deck: get('deck'),
              note: get('note'),
              tags,
              level: get('difficulty') as Level,
            })
        },
        (isDeck ? 'Deck' : 'Flashcard') + (d || c ? ' updated' : ' created'),
      )
    )
      cancel()
    else setError('Could not save. Check for duplicates or storage limits.')
  }
  return (
    <Dialog title={title}>
      <form className="stack" onSubmit={submit}>
        {data.type === 'deck' ? (
          <>
            <label>
              Deck name
              <input
                name="name"
                maxLength={64}
                placeholder="e.g. Networking"
                defaultValue={d?.name}
                required
              />
            </label>
            <label>
              Subject
              <input
                name="subject"
                maxLength={40}
                placeholder="e.g. Computer science"
                defaultValue={d?.subject}
                required
              />
            </label>
            <fieldset>
              <legend>Deck icon</legend>
              <div className="choices">
                {deckIcons.map((_, i) => (
                  <button
                    type="button"
                    className={color === i ? 'chosen' : ''}
                    key={i}
                    aria-label={['Code', 'Database', 'Cubes', 'Maths', 'World', 'Book'][i]}
                    aria-pressed={color === i}
                    onClick={() => setColor(i)}
                  >
                    <Tile color={i} />
                  </button>
                ))}
              </div>
            </fieldset>
          </>
        ) : (
          <>
            <div className="pair">
              <label>
                Deck
                <select name="deck" defaultValue={c?.deck ?? data.deck}>
                  {db.decks.map((deck) => (
                    <option key={deck.id} value={deck.id}>
                      {deck.name}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Difficulty
                <select name="difficulty" defaultValue={c?.level ?? 'Medium'}>
                  {levels.map((l) => (
                    <option key={l}>{l}</option>
                  ))}
                </select>
              </label>
            </div>
            <label>
              Question
              <textarea
                aria-label="Question"
                name="question"
                placeholder="What do you want to remember?"
                required
                maxLength={1000}
                defaultValue={c?.q}
              />
            </label>
            <label>
              Answer
              <textarea
                aria-label="Answer"
                name="answer"
                placeholder="Write a clear answer"
                required
                maxLength={2000}
                defaultValue={c?.a}
              />
            </label>
            <details open={!!(c?.note || c?.tags.length)}>
              <summary>
                Explanation and tags <ChevronDown />
              </summary>
              <label>
                Explanation
                <textarea
                  name="note"
                  maxLength={1800}
                  placeholder="Add an example or memory tip"
                  defaultValue={c?.note}
                />
              </label>
              <label>
                Tags
                <input
                  name="tags"
                  placeholder="loops, practice"
                  defaultValue={c?.tags.join(', ')}
                />
              </label>
            </details>
            {c && (
              <small>
                Changing the question or answer restarts mastery. Past sessions stay in your
                history.
              </small>
            )}
          </>
        )}
        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
        <div className="actions">
          <button type="button" onClick={cancel}>
            Cancel
          </button>
          <button className="primary">
            <Check />
            {d || c ? 'Save changes' : isDeck ? 'Create deck' : 'Create card'}
          </button>
        </div>
      </form>
    </Dialog>
  )
}

export function Decks({ quiz = false }: { quiz?: boolean }) {
  const { db, nav, modal } = useApp()
  const [term, set] = useState(''),
    [subject, filter] = useState(''),
    [order, sort] = useState('Default')
  const counts = new Map(
    db.decks.map((d) => {
      const cards = db.cards.filter((c) => c.deck === d.id)
      return [d.id, { size: cards.length, value: pct(cards.filter(master).length, cards.length) }]
    }),
  )
  const decks = db.decks.filter(
    (d) =>
      (!subject || d.subject === subject) && norm(d.name + ' ' + d.subject).includes(norm(term)),
  )
  if (order === 'Name') decks.sort((a, b) => a.name.localeCompare(b.name))
  if (order === 'Most cards') decks.sort((a, b) => counts.get(b.id)!.size - counts.get(a.id)!.size)
  if (order === 'Least mastered')
    decks.sort((a, b) => counts.get(a.id)!.value - counts.get(b.id)!.value)
  const create = () => modal({ type: 'deck' })
  return (
    <>
      <Heading
        title={quiz ? 'Quiz' : 'My decks'}
        detail={
          quiz
            ? 'Choose a deck for a short practice quiz.'
            : db.decks.length + ' decks · ' + db.cards.length + ' flashcards'
        }
      >
        {!quiz && (
          <button className="primary" onClick={create}>
            <FolderPlus />
            New deck
          </button>
        )}
      </Heading>
      <div className="filters">
        <SearchBox placeholder="Search decks" value={term} set={set} />
        <select
          aria-label="Subject filter"
          value={subject}
          onChange={(e) => filter(e.target.value)}
        >
          <option value="">All subjects</option>
          {[...new Set(db.decks.map((d) => d.subject))].map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
        <select aria-label="Sort decks" value={order} onChange={(e) => sort(e.target.value)}>
          {['Default', 'Name', 'Most cards', 'Least mastered'].map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
      </div>
      <div className="deckGrid">
        {decks.map((d) => {
          const { size, value } = counts.get(d.id)!
          return (
            <button
              key={d.id}
              className="panel deck stack"
              onClick={() =>
                nav(
                  quiz && size
                    ? { tab: 'Quiz', deck: d.id, mode: 'Quiz' }
                    : { tab: 'My decks', deck: d.id },
                )
              }
            >
              <div className="between">
                <Tile color={d.color} />
                <small>{d.subject}</small>
              </div>
              <strong>{d.name}</strong>
              {quiz ? (
                <div className="between">
                  <small>
                    {size
                      ? Math.min(10, size) + (size === 1 ? ' question' : ' questions')
                      : 'Empty deck'}
                  </small>
                  <span className="link">{size ? 'Start quiz' : 'Add cards'}</span>
                </div>
              ) : (
                <>
                  <div className="between">
                    <small>
                      {size} {size === 1 ? 'card' : 'cards'}
                    </small>
                    <small>{value}% mastered</small>
                  </div>
                  <Bar value={value} />
                </>
              )}
            </button>
          )
        })}
      </div>
      {!decks.length && (
        <Empty title={db.decks.length ? 'No matching decks' : 'Create your first deck'}>
          {!db.decks.length && (
            <button className="primary" onClick={create}>
              New deck
            </button>
          )}
        </Empty>
      )}
    </>
  )
}
export function Collection({ deck }: { deck: Deck }) {
  const { db, nav, modal, study, commit } = useApp()
  const [term, set] = useState(''),
    [level, filter] = useState(''),
    [fav, toggle] = useState(false),
    [shown, show] = useState('')
  const cards = db.cards.filter((c) => c.deck === deck.id)
  const filtered = cards.filter(
    (c) =>
      (!fav || c.fav) &&
      (!level || c.level === level) &&
      norm([c.q, c.a, c.note, ...c.tags].join(' ')).includes(norm(term)),
  )
  const add = () => modal({ type: 'card', deck: deck.id })
  const destroy = (c?: Card) =>
    modal({
      type: 'confirm',
      title: c ? 'Delete flashcard?' : 'Delete deck?',
      label: c ? 'Delete card' : 'Delete deck',
      detail: c
        ? '“' + c.q + '” will be removed. This cannot be undone.'
        : 'This removes ' +
          deck.name +
          ' and its ' +
          cards.length +
          ' cards. Past study results stay in your history.',
      action: () => {
        if (
          commit(
            (d) => remove(d, c ? 'card' : 'deck', c?.id ?? deck.id),
            c ? 'Card deleted' : 'Deck deleted',
          ) &&
          !c
        )
          nav({ tab: 'My decks' }, true)
      },
    })
  return (
    <>
      <button className="plain link" onClick={() => nav({ tab: 'My decks' }, true)}>
        <ArrowLeft />
        My decks
      </button>
      <div className="between collection">
        <div className="flex">
          <Tile color={deck.color} />
          <div>
            <h1>{deck.name}</h1>
            <p>
              {deck.subject} · {cards.length} {cards.length === 1 ? 'card' : 'cards'}
            </p>
          </div>
        </div>
        <div className="flex tight">
          <Icon label="Edit deck" icon={Pencil} on={() => modal({ type: 'deck', deck })} />
          <Icon label="Delete deck" icon={Trash2} on={() => destroy()} />
        </div>
      </div>
      <div className="flex wrap">
        <button className="primary" disabled={!cards.length} onClick={() => study(deck.id)}>
          <Play />
          Study
        </button>
        <button
          disabled={!cards.length}
          onClick={() => nav({ tab: 'Quiz', deck: deck.id, mode: 'Quiz' })}
        >
          <BrainCircuit />
          Quiz
        </button>
        <button onClick={add}>
          <Plus />
          Add card
        </button>
      </div>
      <div className="filters">
        <SearchBox value={term} set={set} placeholder="Search cards or tags" />
        <select
          value={level}
          onChange={(e) => filter(e.target.value)}
          aria-label="Filter difficulty"
        >
          <option value="">All levels</option>
          {levels.map((l) => (
            <option key={l}>{l}</option>
          ))}
        </select>
        <button className={fav ? 'soft' : ''} aria-pressed={fav} onClick={() => toggle(!fav)}>
          <Star />
          Favorites
        </button>
      </div>
      <div className="stack">
        {filtered.map((c) => (
          <section key={c.id} className="panel item stack">
            <div className="between">
              <div className="flex wrap">
                <span className="tag">{c.level}</span>
                {master(c) && <span className="tag good">Mastered</span>}
                {c.tags.map((t, i) => (
                  <small key={i}>#{t}</small>
                ))}
              </div>
              <div className="flex tight">
                <Favorite card={c} />
                <Icon icon={Pencil} label="Edit card" on={() => modal({ type: 'card', card: c })} />
                <Icon icon={Trash2} label="Delete card" on={() => destroy(c)} />
              </div>
            </div>
            <h3>{c.q}</h3>
            {shown === c.id && (
              <>
                <p>{c.a}</p>
                <small>{c.note}</small>
              </>
            )}
            <div className="between">
              <button className="link plain" onClick={() => show(shown === c.id ? '' : c.id)}>
                {shown === c.id ? 'Hide Answer' : 'Show Answer'}
              </button>
              <button className="plain link" onClick={() => study(deck.id, c.id)}>
                Study here <Play />
              </button>
            </div>
          </section>
        ))}
      </div>
      {!filtered.length && (
        <Empty title={cards.length ? 'No cards match your filters' : 'This deck is empty'}>
          {!cards.length && (
            <button onClick={add}>
              <Plus />
              Add first card
            </button>
          )}
        </Empty>
      )}
    </>
  )
}
