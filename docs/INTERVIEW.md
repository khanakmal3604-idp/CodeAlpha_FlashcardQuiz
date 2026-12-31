# Explain RecallIQ in an interview

## A 30-second introduction

“I built RecallIQ for my CodeAlpha App Development internship. As a student, I wanted a way to practise recalling answers and keep track of what I kept forgetting. A learner can make decks, reveal answers, rate cards and take a quiz. The app uses each result to plan the next review. The same React and TypeScript interface runs in a browser and inside an Android app. All core features work offline.”

Use your own words. Open the code and run the example below before presenting. Describe any help you used honestly.

## Follow one card through the app

1. In **My decks**, create a deck called **Office SQL**. Add “Which join keeps every employee even if their department is missing?” with the answer **LEFT JOIN**. Add a second question about keeping only matches, answered **INNER JOIN**.
2. React shows the editor from `Library.tsx`. When you save, it trims spaces. The deck ID connects the card to its subject. `model.ts` checks the shape and rejects empty questions, repeated questions in that deck and nonexistent deck IDs.
3. A new ID creates a card. Looking up the deck ID reads its cards. Saving the same card ID updates it. Confirming delete removes the matching ID. These four operations are called **CRUD**. Deleting a deck also removes its cards.
4. React stores the current library in memory. Each change is made on a copy. The whole copy is validated and written as JSON under `recalliq.library.v1` in local storage. The interface receives the updated copy only after saving succeeds. On restart, the app reads and checks this JSON.
5. Try **Show Answer**. It changes which face is visible. You have not earned a review yet. Press **Need Practice** and the app logs one event. The card is now due today. In Smart revision mark it **Known** at Medium. Its next review is due in two days.
6. Answer one quiz question correctly and one incorrectly. One out of two is 50%. Open Progress and Quiz history. The wrong answer remains visible even if you later edit the original question.

## Technology choices

| Technology | Why it was selected |
| --- | --- |
| React | Reuses components such as a deck icon, progress bar, dialog and flashcard face. When state changes, React updates the visible screen. |
| TypeScript | Catches mistakes involving card fields and screen parameters before building. |
| Zod | Checks data at runtime. A backup file can contain anything, even with correct TypeScript code. |
| Local storage | Simple offline persistence for small libraries. A single JSON snapshot is easy to move between devices. Larger libraries would benefit from IndexedDB or SQLite with incremental writes. |
| Java and Android WebView | One shared interface runs on Android and Windows. Java handles Android Back and system file selection. This is a hybrid Android app. |
| CSS, SVG, Lucide and DM Sans | Local icons, typography, chart bars, progress ring and flip animation work without a CDN. |
| esbuild and Sharp | Combine the app into an offline document and produce launcher icons. |
| Node tests and Playwright | Test algorithms in isolation, then use the built app as a learner would. |

## Common questions

**How do you avoid fake analytics?** Each rating or completed quiz answer creates a timestamped event. Count events by local day for the weekly chart. Count consecutive active days for the streak. Count cards with at least three consecutive successful recalls for mastery. New users begin with no events.

**What does spaced repetition mean?** Wait longer after a success. For a Medium card the intervals are 2, 4 and 8 days after three successful reviews. Hard cards start at 1 day and Easy cards start at 3. A miss resets the interval and success count. This is a simple rule-based scheduler. No AI service is required.

**How are quiz options made?** Shuffle up to ten questions without repeating any. For each one, exclude its own answer from the alternatives, remove duplicate strings, take up to three options from the same deck and shuffle the correct answer back in. With one unique answer the learner types it. The app checks normalized text, so it cannot grade paraphrases.

**How do you calculate accuracy?** Divide correct answers by all answers from completed quizzes and multiply by 100. For example, scores of 1/2 and 5/6 give 6/8 or 75% overall. A simple average of the two percentages would give the wrong weight to the shorter quiz.

**What is the difference between quiz accuracy and subject recall?** Accuracy uses quiz answers alone. Subject recall also includes study ratings. Mastery is a separate count of current cards. A review count may exceed the number of cards.

**What happens if an import fails?** The app checks the file size, parses the JSON and validates its structure and references before replacing any saved state. A card import merges content. A full restore overwrites the library after confirmation. Exported files are plain text, so keep them private.

**Why use a service worker?** It caches the web files for a repeat visit on localhost or HTTPS. Study records are stored separately. The portable HTML and Android builds already contain the app and need no first network visit.

**How do you prevent double counting?** A session records at most one rating per card. The interface disables another rating in that run and the model also rejects duplicates. Opening a new session allows deliberate practice.

**What would you improve?** Use a database for very large libraries, add user-approved alternative answers and test accessibility on more physical phones. The current version is meant for small personal decks.

## Practise changing it

- Add a new starter question in `src/samples.ts`. Use the same question, answer and explanation layout. Run the build. Try a fresh browser profile because existing libraries keep their data. Update the starter-count tests if you change the number of starter cards.
- Find `schedule` in `src/learning.ts`. Change the first Medium interval from 2 to 3 on a practice copy. Add a test for the new expected day before rebuilding.
- Find the colour variables at the start of `src/style.css`. Change the main fill, rebuild and verify contrast in both themes.

**Memory cue** — Create, reveal, rate, schedule, measure.
