import { createContext, useContext, useEffect, useRef, type ReactNode } from 'react'
import {
  BookOpen,
  Boxes,
  Braces,
  Calculator,
  Database,
  Globe2,
  Inbox,
  Search,
  X,
  ChevronRight,
  Star,
  type LucideIcon,
} from 'lucide-react'
import { type Card, type DB, type Deck, type Commit, type Session } from './model.ts'
import { type stats, master, pct } from './learning.ts'
export const tabs = ['Home', 'My decks', 'Quiz', 'Smart revision', 'Progress', 'Settings'] as const
export type Tab = (typeof tabs)[number]
export type Page = {
  tab: Tab
  deck?: string
  mode?: Session['mode']
  ids?: string[]
  result?: string
  first?: string
}
export type Modal =
  | { type: 'card'; card?: Card; deck?: string }
  | { type: 'deck'; deck?: Deck }
  | { type: 'confirm'; title: string; detail: string; action: () => void; label: string }
export interface App {
  db: DB
  today: number
  s: ReturnType<typeof stats>
  commit: Commit
  nav: (page: Page, replace?: boolean) => void
  modal: (m: Modal | null) => void
  notify: (message: string) => void
  back: () => void
  study: (id: string, first?: string) => void
  revise: (cards: Card[]) => void
  quizDone: (v: boolean) => void
}
export const Context = createContext<App>(null!)
export const useApp = () => useContext(Context)
export const deckIcons = [Braces, Database, Boxes, Calculator, Globe2, BookOpen]
export function Icon({
  icon: Icon,
  label,
  on,
  active = false,
  disabled = false,
}: {
  icon: LucideIcon
  label: string
  on: () => void
  active?: boolean
  disabled?: boolean
}) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      className={'icon' + (active ? ' active' : '')}
      disabled={disabled}
      onClick={on}
    >
      <Icon />
    </button>
  )
}
export function Favorite({ card }: { card: Card }) {
  const { commit } = useApp()
  return (
    <Icon
      icon={Star}
      label={card.fav ? 'Remove favorite' : 'Mark as favorite'}
      active={card.fav}
      on={() =>
        commit((d) => {
          d.cards.find((c) => c.id === card.id)!.fav = !card.fav
        })
      }
    />
  )
}
export function Logo() {
  return (
    <div className="logo">
      <img src="LOGO_URL" alt="" />
      Recall<span>IQ</span>
    </div>
  )
}
export function Art() {
  return <img src="ART_URL" className="art" alt="" />
}
export function Tile({
  color,
  icon: Symbol = deckIcons[color],
}: {
  color: number
  icon?: LucideIcon
}) {
  return (
    <span className={'tile tone' + color}>
      <Symbol />
    </span>
  )
}
export function Bar({ value, max = 100 }: { value: number; max?: number }) {
  return (
    <div
      role="progressbar"
      aria-label="Progress"
      aria-valuenow={Math.min(max, value)}
      aria-valuemin={0}
      aria-valuemax={max || 1}
      className="bar"
    >
      <i style={{ width: Math.min(100, pct(value, max)) + '%' }} />
    </div>
  )
}
export function DeckRow({ d }: { d: Deck }) {
  const { db, nav } = useApp()
  const cards = db.cards.filter((c) => c.deck === d.id)
  const value = pct(cards.filter(master).length, cards.length)
  return (
    <button className="row plain" onClick={() => nav({ tab: 'My decks', deck: d.id })}>
      <Tile color={d.color} />
      <span className="grow">
        <strong>{d.name}</strong>
        <small>
          {cards.length} {cards.length === 1 ? 'card' : 'cards'} · {d.subject}
        </small>
      </span>
      <span className="mini">
        <small>{value}% mastered</small>
        <Bar value={value} />
      </span>
      <ChevronRight />
    </button>
  )
}
export function SearchBox({
  value,
  set,
  placeholder,
}: {
  value: string
  set: (s: string) => void
  placeholder: string
}) {
  return (
    <label className="search">
      <Search />
      <input
        type="search"
        aria-label={placeholder}
        placeholder={placeholder}
        value={value}
        onChange={(e) => set(e.target.value)}
      />
    </label>
  )
}
export function Empty({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="empty">
      <Inbox />
      <strong>{title}</strong>
      {children}
    </div>
  )
}
export function Dialog({ title, children }: { title: string; children: ReactNode }) {
  const { modal } = useApp()
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const el = ref.current!
    el.showModal()
    return () => el.close()
  }, [])
  return (
    <dialog
      ref={ref}
      onCancel={(e) => {
        e.preventDefault()
        modal(null)
      }}
      aria-labelledby="dialog-title"
    >
      <div className="between">
        <h2 id="dialog-title">{title}</h2>
        <Icon label="Close" icon={X} on={() => modal(null)} />
      </div>
      {children}
    </dialog>
  )
}
export function Heading({
  title,
  detail,
  children,
}: {
  title: string
  detail?: string
  children?: ReactNode
}) {
  return (
    <header className="between heading">
      <div>
        <h1>{title}</h1>
        {detail && <p>{detail}</p>}
      </div>
      {children}
    </header>
  )
}
