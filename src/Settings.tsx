import { useEffect, useState, type FormEvent } from 'react'
import {
  ArrowRight,
  Check,
  Download,
  Upload,
  Moon,
  Sun,
  RotateCcw,
  ShieldCheck,
  HardDrive,
} from 'lucide-react'
import { validate, reset, exportCards, merge } from './model.ts'
import { useApp, Art, Logo, Heading } from './ui.tsx'
declare global {
  interface Window {
    RecallFiles?: { save: (name: string, json: string) => void; open: (restore: boolean) => void }
    recallImport?: (data: string, restore: boolean) => void
    recallNotice?: (message: string) => void
    recallBack?: () => boolean
  }
}
export function download(name: string, json: string) {
  if (window.RecallFiles) {
    window.RecallFiles.save(name, json)
    return
  }
  const url = URL.createObjectURL(new Blob([json], { type: 'application/json' }))
  const a = document.createElement('a')
  a.href = url
  a.download = name
  document.body.append(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 30000)
}
export function Preferences({ welcome = false }: { welcome?: boolean }) {
  const { db, commit } = useApp()
  const [goal, setGoal] = useState(String(db.prefs.goal))
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const name = String(form.get('name') || '').trim()
    if (
      commit(
        (d) =>
          Object.assign(d.prefs, {
            name,
            goal: Number(goal),
            started: true,
            shuffle: form.has('shuffle'),
          }),
        welcome ? '' : 'Preferences saved',
      )
    )
      window.scrollTo(0, 0)
  }
  const form = (
    <form onSubmit={submit} className="stack">
      <label>
        Your name <span className="muted">(optional)</span>
        <input name="name" maxLength={32} placeholder="First name" defaultValue={db.prefs.name} />
      </label>
      {welcome ? (
        <fieldset>
          <legend>Daily goal</legend>
          <div className="choices">
            {[5, 10, 20].map((n) => (
              <button
                key={n}
                className={goal === String(n) ? 'chosen' : ''}
                type="button"
                aria-pressed={goal === String(n)}
                onClick={() => setGoal(String(n))}
              >
                {n} cards
              </button>
            ))}
          </div>
        </fieldset>
      ) : (
        <>
          <label>
            Daily goal (reviews)
            <input
              type="number"
              min={1}
              max={200}
              value={goal}
              required
              onChange={(e) => setGoal(e.target.value)}
            />
          </label>
          <label className="flex">
            <input name="shuffle" type="checkbox" defaultChecked={db.prefs.shuffle} />
            Shuffle new study sessions
          </label>
        </>
      )}
      <button className="primary">
        {welcome ? (
          <>
            Get Started <ArrowRight />
          </>
        ) : (
          <>
            <Check />
            Save preferences
          </>
        )}
      </button>
    </form>
  )
  if (!welcome) return form
  return (
    <main className="welcome">
      <section className="panel welcomeCard">
        <div className="introArt">
          <Logo />
          <Art />
          <div className="introNote flex">
            <ShieldCheck />
            Offline by design. No account needed.
          </div>
        </div>
        <div className="introForm">
          <h1>
            Learn Smarter.
            <br />
            <em>Remember Longer.</em>
          </h1>
          <p>Build flashcards, test yourself and revisit tricky questions at the right time.</p>
          {form}
        </div>
      </section>
    </main>
  )
}
export function Settings() {
  const { db, commit, modal, notify, nav } = useApp()
  useEffect(() => {
    window.recallImport = (json, restore) => {
      void load(new Blob([json]), restore)
    }
    return () => {
      delete window.recallImport
    }
  })
  async function load(file: Blob, restore: boolean) {
    if (file.size > 4200000) {
      notify('Choose a RecallIQ file under 4.2 MB.')
      return
    }
    try {
      const raw = JSON.parse(await file.text())
      if (restore) {
        const next = validate(raw)
        modal({
          type: 'confirm',
          title: 'Restore backup?',
          label: 'Restore backup',
          detail:
            'Replace your library, preferences and history with ' +
            next.decks.length +
            ' decks, ' +
            next.cards.length +
            ' cards and ' +
            next.sessions.length +
            ' sessions? Save your current backup first.',
          action: () => {
            if (commit((d) => Object.assign(d, next), 'Backup restored')) nav({ tab: 'Home' }, true)
          },
        })
      } else {
        let added = 0
        merge(structuredClone(db), raw)
        if (
          commit((d) => {
            added = merge(d, raw)
          })
        )
          notify(added + ' new cards imported. Duplicate questions skipped.')
      }
    } catch {
      notify('This is not a valid RecallIQ ' + (restore ? 'backup.' : 'card file.'))
    }
  }
  const save = (all: boolean) => {
    try {
      download(
        'RecallIQ-' + (all ? 'backup' : 'cards') + '.json',
        JSON.stringify(all ? db : exportCards(db)),
      )
    } catch {
      notify('Could not save this file. Check device storage.')
    }
  }
  return (
    <>
      <Heading title="Settings" detail="Make RecallIQ work for you." />
      <div className="columns">
        <div className="stack">
          <section className="panel stack">
            <h2>Study preferences</h2>
            <Preferences />
          </section>
          <section className="panel stack">
            <h2>Appearance</h2>
            <div className="choices">
              {['Light', 'Dark'].map((s, i) => (
                <button
                  key={s}
                  className={db.prefs.dark === !!i ? 'chosen' : ''}
                  aria-pressed={db.prefs.dark === !!i}
                  onClick={() =>
                    commit((d) => {
                      d.prefs.dark = !!i
                    })
                  }
                >
                  {i ? <Moon /> : <Sun />}
                  {s}
                </button>
              ))}
            </div>
          </section>
        </div>
        <div className="stack">
          <section className="panel stack">
            <h2>Data and backup</h2>
            <small>
              Your data stays on this device. Keep a backup before clearing storage, moving the HTML
              file or uninstalling.
            </small>
            {[false, true].map((all) => (
              <div key={String(all)} className="stack filegroup">
                <strong>{all ? 'Full backup' : 'Flashcards only'}</strong>
                <small>
                  {all
                    ? 'Includes settings, answers and history. Store the JSON file privately.'
                    : 'Merge decks and cards by name and question. Existing cards are kept.'}
                </small>
                <div className="pair">
                  <button onClick={() => save(all)}>
                    {all ? <HardDrive /> : <Download />}
                    {all ? 'Back up' : 'Export cards'}
                  </button>
                  <button
                    onClick={() =>
                      window.RecallFiles
                        ? window.RecallFiles.open(all)
                        : document.getElementById('file' + all)?.click()
                    }
                  >
                    <Upload />
                    {all ? 'Restore' : 'Import cards'}
                  </button>
                </div>
                <input
                  id={'file' + all}
                  type="file"
                  accept=".json,application/json,text/plain"
                  hidden
                  onChange={(e) => {
                    const f = e.target.files?.[0]
                    if (f) void load(f, all)
                    e.target.value = ''
                  }}
                />
              </div>
            ))}
            <button
              className="error"
              onClick={() =>
                modal({
                  type: 'confirm',
                  title: 'Reset all progress?',
                  label: 'Reset progress',
                  detail:
                    'This clears study history, quiz scores, mastery and review dates. Your decks, cards, favorites and preferences will stay.',
                  action: () => commit(reset, 'Progress reset'),
                })
              }
            >
              <RotateCcw />
              Reset progress
            </button>
          </section>
          <section className="panel stack">
            <div className="between">
              <Logo />
              <small>v1.0.0</small>
            </div>
            <p>
              Smart Flashcard Quiz
              <br />
              Developed by Pathan Akmal Khan
              <br />
              CodeAlpha · App Development Intern
            </p>
          </section>
        </div>
      </div>
    </>
  )
}
