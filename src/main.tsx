import { useState, useRef, useEffect, useMemo, Component, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import {
  LayoutDashboard,
  Layers3,
  BrainCircuit,
  ChartNoAxesCombined,
  RotateCcw,
  Settings2,
  Plus,
  Moon,
  Sun,
  UserRound,
  CloudOff,
} from 'lucide-react'
import { seed, read, write, key, type Commit } from './model.ts'
import { stats, dayOf } from './learning.ts'
import {
  Context,
  useApp,
  Logo,
  Tile,
  Icon,
  tabs,
  type Modal,
  type Page,
  type Tab,
  type App,
} from './ui.tsx'
import { Collection, Decks, Editor } from './Library.tsx'
import { Preferences, Settings, download } from './Settings.tsx'
import { Study } from './Study.tsx'
import { Quiz, Results } from './Quiz.tsx'
import { Home, Progress, Revision, History } from './Dashboard.tsx'
const icons = [LayoutDashboard, Layers3, BrainCircuit, RotateCcw, ChartNoAxesCombined]
const home: Page = { tab: 'Home' }
function Shell({ page }: { page: Page }) {
  const { db, nav, modal, commit, s } = useApp()
  const selected = (t: Tab) => (page.tab === t ? 'current' : '')
  const deck = db.decks.find((d) => d.id === page.deck)
  const quiz = db.sessions.find((s) => s.id === page.result)
  const create = () =>
    db.decks.length ? modal({ type: 'card', deck: deck?.id }) : modal({ type: 'deck' })
  const initials = db.prefs.name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((n) => Array.from(n)[0])
    .join('')
    .toUpperCase()
  let body: ReactNode
  if (quiz) body = <Results session={quiz} />
  else if (page.mode === 'Quiz' && deck) body = <Quiz deck={deck} />
  else if (page.mode && page.ids)
    body = <Study first={page.first} source={page.ids} revision={page.mode === 'Revision'} />
  else if (page.tab === 'Home') body = <Home />
  else if (page.tab === 'Settings') body = <Settings />
  else if (page.tab === 'My decks') body = deck ? <Collection deck={deck} /> : <Decks />
  else if (page.tab === 'Quiz')
    body = (
      <>
        <Decks quiz />
        <History quizzes />
      </>
    )
  else if (page.tab === 'Progress') body = <Progress />
  else body = <Revision />
  return (
    <>
      <aside>
        <Logo />
        <nav aria-label="Study navigation">
          {tabs.slice(0, 5).map((t, i) => {
            const Symbol = icons[i]
            return (
              <button
                key={t}
                aria-label={t}
                aria-current={selected(t) ? 'page' : undefined}
                className={selected(t)}
                onClick={() => nav({ tab: t })}
              >
                <Symbol />
                <span className="wide">{t}</span>
                <span className="narrow">{i === 3 ? 'Review' : i === 1 ? 'Decks' : t}</span>
                {i === 3 && s.due.length > 0 && <b>{s.due.length}</b>}
              </button>
            )
          })}
        </nav>
        {!!db.decks.length && (
          <div className="quick">
            <small className="eyebrow">My decks</small>
            {db.decks.slice(0, 5).map((d) => (
              <button key={d.id} onClick={() => nav({ tab: 'My decks', deck: d.id })}>
                <Tile color={d.color} />
                <span>{d.name}</span>
              </button>
            ))}
          </div>
        )}
        <div className="foot">
          <button className={selected('Settings')} onClick={() => nav({ tab: 'Settings' })}>
            <Settings2 />
            Settings
          </button>
          <small className="flex">
            <CloudOff />
            Available offline
          </small>
        </div>
      </aside>
      <main className="page">
        <div className="top between">
          <div className="mobileBrand">
            <Logo />
          </div>
          <div className="flex tools">
            {!page.mode && (
              <button className="primary addTop" onClick={create}>
                <Plus />
                <span>{db.decks.length ? 'New card' : 'New deck'}</span>
              </button>
            )}
            <Icon
              icon={db.prefs.dark ? Sun : Moon}
              label={db.prefs.dark ? 'Use light mode' : 'Use dark mode'}
              on={() =>
                commit((d) => {
                  d.prefs.dark = !d.prefs.dark
                })
              }
            />
            <button
              aria-label="Open settings"
              title="Settings"
              className="avatar"
              onClick={() => nav({ tab: 'Settings' })}
            >
              {initials || <UserRound />}
            </button>
          </div>
        </div>
        <div className="content" key={JSON.stringify(page)}>
          {body}
        </div>
      </main>
    </>
  )
}
function Application() {
  const [db, setDb] = useState(read),
    current = useRef(db)
  const [stack, setStack] = useState<Page[]>([home]),
    page = stack.at(-1)!
  const finished = useRef(false)
  useEffect(() => {
    finished.current = false
  }, [page])
  const [dialog, modal] = useState<Modal | null>(null),
    [toast, setToast] = useState('')
  const [today, update] = useState(dayOf()),
    [stale, staleSet] = useState(false)
  const timer = useRef(0)
  function notify(msg: string) {
    setToast(msg)
    clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setToast(''), 2600)
  }
  useEffect(() => {
    const refresh = () => update(dayOf())
    const id = setInterval(refresh, 30000)
    const changed = (e: StorageEvent) => {
      if (e.key === key || !e.key) staleSet(true)
    }
    window.addEventListener('storage', changed)
    window.addEventListener('focus', refresh)
    return () => {
      clearInterval(id)
      window.removeEventListener('storage', changed)
      window.removeEventListener('focus', refresh)
    }
  }, [])
  useEffect(() => {
    document.documentElement.classList.toggle('dark', db.prefs.dark)
  }, [db.prefs.dark])
  const commit: Commit = (change, success) => {
    try {
      if (stale) throw Error('This tab is out of date. Reload to continue.')
      const next = write(current.current, change)
      setDb(next)
      current.current = next
      update(dayOf())
      if (success) notify(success)
      return true
    } catch (error) {
      notify(
        error instanceof DOMException
          ? 'Unable to save. Check available storage and browser permissions.'
          : error instanceof Error && error.message.length < 150
            ? error.message
            : 'Could not save. Check the entered information.',
      )
      return false
    }
  }
  function navigate(target: Page, replace = false) {
    modal(null)
    setStack((old) =>
      target.tab === 'Home'
        ? [home]
        : !target.deck && !target.mode && !target.result
          ? [home, target]
          : [...(replace ? old.slice(0, -1) : old), target].slice(-16),
    )
    window.scrollTo(0, 0)
  }
  function guard(action: () => void) {
    if (page.mode === 'Quiz' && !finished.current)
      modal({
        type: 'confirm',
        title: 'Leave quiz?',
        label: 'Leave quiz',
        detail: 'Only completed quizzes are saved. Unfinished answers will be lost.',
        action,
      })
    else action()
  }
  const nav: App['nav'] = (p, replace) => (replace ? navigate(p, true) : guard(() => navigate(p)))
  const back = () =>
    guard(() => {
      setStack((old) => (old.length > 1 ? old.slice(0, -1) : [home]))
      window.scrollTo(0, 0)
    })
  useEffect(() => {
    window.recallNotice = notify
    window.recallBack = () => {
      if (dialog) {
        modal(null)
        return true
      }
      if (stack.length > 1) {
        back()
        return true
      }
      return false
    }
  })
  const s = useMemo(() => stats(db, today), [db, today])
  const value: App = {
    quizDone: (v) => {
      finished.current = v
    },
    db,
    today,
    commit,
    nav,
    back,
    s,
    modal,
    notify,
    study: (deck, first) => {
      const ids = db.cards.filter((c) => c.deck === deck).map((c) => c.id)
      const start =
        first ?? (db.prefs.shuffle ? ids[Math.floor(Math.random() * ids.length)] : ids[0])
      if (!start) {
        nav({ tab: 'My decks', deck })
        return
      }
      if (
        commit((d) => {
          d.resume = start
        })
      )
        nav({ tab: 'My decks', deck, mode: 'Study', ids, first: start })
    },
    revise: (cards) => {
      if (cards.length)
        nav({ tab: 'Smart revision', mode: 'Revision', ids: cards.map((c) => c.id) })
    },
  }
  if (stale)
    return (
      <main className="empty">
        <p>Your library changed in another tab.</p>
        <button onClick={() => location.reload()}>Reload saved data</button>
      </main>
    )
  return (
    <Context.Provider value={value}>
      {db.prefs.started ? <Shell page={page} /> : <Preferences welcome />}
      {dialog && <Editor data={dialog} />}
      {toast && (
        <div role="status" className="toast">
          {toast}
        </div>
      )}
    </Context.Provider>
  )
}
function Recovery() {
  const [msg, set] = useState('')
  return (
    <main className="empty stack">
      <Logo />
      <h2>Couldn’t open your library</h2>
      <p>
        Try reloading. Check that storage is enabled. Save a recovery copy before starting over.
      </p>
      <button onClick={() => location.reload()}>Reload</button>
      <button
        onClick={() => {
          try {
            const raw = localStorage.getItem(key)
            if (!raw) throw Error()
            download('RecallIQ-recovery.json', raw)
          } catch {
            set('No readable data found.')
          }
        }}
      >
        Save recovery copy
      </button>
      <button
        onClick={() => {
          if (confirm('Replace local data with the starter library?'))
            try {
              localStorage.setItem(key, JSON.stringify(seed()))
              location.reload()
            } catch {
              set('Storage unavailable. Enable site data.')
            }
        }}
      >
        Start over
      </button>
      {msg}
    </main>
  )
}
class Boundary extends Component<{ children: ReactNode }> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  render() {
    return this.state.failed ? <Recovery /> : this.props.children
  }
}
createRoot(document.getElementById('root')!).render(
  <Boundary>
    <Application />
  </Boundary>,
)
