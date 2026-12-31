# RecallIQ – Smart Flashcard Quiz

**Learn Smarter. Remember Longer.**

Make a card, try to recall the answer, then check it. RecallIQ brings missed questions back today and spaces out the ones you remember. The Android app and the desktop version work offline, without signing in.

![RecallIQ dashboard after a study session and a quiz](docs/screenshots/dashboard.png)

| Project | Details |
| --- | --- |
| Developer | Pathan Akmal Khan |
| Internship | CodeAlpha · App Development Intern |
| Dates | 1 January 2027 to 30 January 2027 |
| Assignment | Task 1 – Flashcard Quiz App |
| Repository | [CodeAlpha_FlashcardQuiz](https://github.com/khanakmal3604-idp/CodeAlpha_FlashcardQuiz) |
| Version | 1.0.0 · MIT |

## Try it in one minute

1. Download the repository ZIP and extract it. Use the **release** directory.
2. **Windows** users can double-click [RecallIQ.html](release/RecallIQ.html) in a current Edge or Chrome browser. Keep the file at a stable path and use the same browser profile. GitHub’s source viewer only shows code.
3. **Android** users can open [RecallIQ.apk](release/RecallIQ.apk) from Files and use the system installer on a device that permits local apps. This is a self-signed demonstration build for Android 8+ with an updated Android System WebView. Keep system protections enabled. If local installation is unavailable, try the desktop build. File hashes are in [SHA256SUMS.txt](release/SHA256SUMS.txt).
4. Enter an optional first name, choose a daily goal and tap **Get Started**. Try **Continue Learning** and **Show Answer**. Rate a card **Need Practice**, then open **Smart revision**. Mark it **Known** to see its next review date.

| Question | Answer | Quiz | Dark theme |
| --- | --- | --- | --- |
| ![Question](docs/screenshots/question.png) | ![Answer](docs/screenshots/answer.png) | ![Quiz](docs/screenshots/quiz.png) | ![Dark](docs/screenshots/dark.png) |

## Features

- **Home** shows the last study position, daily goal, library totals, weekly activity, streak, revision recommendation and recent sessions. Select a day on the chart for its count. Use the arrows to compare seven-day windows.
- **My decks** starts with 32 questions across Python, SQL, OOP, quantitative aptitude and general knowledge. Add, rename, search, sort, filter and delete decks. Assign a subject and an icon. Each card inherits the subject of its deck.
- **New card** opens the editor. Questions and answers are required. Difficulty, explanations and comma-separated tags help organise cards. Use the pencil to edit and the bin to delete after confirmation. Changing a question or answer resets that card’s mastery. Past scores stay in history.
- **Study** supports Show Answer, Hide Answer, Previous, Next, Finish, shuffle, favorites, difficulty and rating. Reveal the answer to rate it once per session. Moving between cards alone never counts as learning. Use the arrow keys to navigate, Space to flip with focus off controls, F to favorite, K for Known and P for Need Practice.
- **Quiz** samples up to ten cards per deck without replacement. It uses distinct answers from that deck as choices. A typed question appears when no different answer is available. Submit for feedback. The final submission saves all answers. Review missed questions, retry with a new sample or reopen a past result.
- **Smart revision** groups due, upcoming, weak and mastered material. It also collects favorites. **Progress** separates quiz accuracy from overall recall and shows difficult questions.
- **Settings** opens from the avatar or sidebar. Switch themes, change the goal, choose default shuffle, export and merge cards, create or restore a full backup or confirm a progress reset. Reset keeps decks, content, favorites and preferences.

## Develop locally

Use Node.js 22.16+ or Node 24 and npm. Run these commands in the extracted project folder. The first install needs internet for free packages. The finished app does not.

```sh
npm ci
npm run build
npm start
```

Open [the local web build](http://127.0.0.1:4173). The service worker caches the web shell after the first successful load. The separate single-file build in `dist/RecallIQ.html` needs no server. After edits, run the build again and reload the page. Stop the server with Ctrl+C.

```sh
npm run check
npm test
npx playwright install chromium --only-shell
npm run test:ui
```

For the Android build, install JDK 17, Android SDK Platform 35 and Android SDK Build Tools 35.0.0. Put Java and keytool on PATH and set ANDROID_HOME to the SDK directory. Run `npm run android`. The script compiles Java, builds DEX, aligns the APK, signs it locally and checks the result. It also supports Eclipse ECJ via the ECJ environment variable and custom ANDROID_JAR and BUILD_TOOLS paths. No hosted build account is required.

The build script generates local demo signing material under the user's home directory in `.recalliq-local`. Keep it private. A build signed by a different key cannot replace the supplied APK in place. Back up first. A production release needs its own managed signing key.

## How it works

| Layer | Files and role |
| --- | --- |
| Interface | React 19, TypeScript, DM Sans, Lucide icons and hand-drawn SVG artwork. `src/main.tsx` owns navigation, state and error recovery. `ui.tsx` contains shared controls. |
| Screens | `Library.tsx`, `Study.tsx`, `Quiz.tsx`, `Dashboard.tsx` and `Settings.tsx` render the product. CSS handles mobile layouts, flip animations and reduced motion. |
| Data | `model.ts` owns schemas, edits, backup validation and persistence. `samples.ts` provides starter content. Each mutation changes a private copy. Zod validates it before a single storage write. Failed writes leave the previous library intact. |
| Learning | `learning.ts` implements scheduling, shuffle, quiz choices, accuracy, streaks and subject summaries. Each review records the local calendar day and subject at the time. |
| Distribution | esbuild embeds the app, fonts and images. The Java activity packages that document, blocks external page loads, handles Back and uses the Android document picker. No Internet or broad storage permission is declared. |

A missed answer resets consecutive successes to zero and is due now. A first correct answer waits **1 day for Hard, 2 for Medium or 3 for Easy**. Later successes multiply the previous interval by 1.6, 2 or 2.6 respectively, rounding to whole days and capping at 120 days. Three consecutive successes confer mastery. A user may practise early. Mastery describes activity in this app, without predicting exam results.

Accuracy is total correct answers divided by total submitted answers in completed quizzes, rounded to the nearest percent. A study rating or one completed quiz answer adds one review. A streak counts consecutive active local dates ending today, or yesterday until today ends. The daily goal counts reviews, including repeats across sessions. Historical activity survives deleting cards. A full reset clears that history.

## Data and limits

- Use a full JSON backup to transfer between Windows and Android. Browser profiles, file paths, web origins and the installed APK have separate storage. There is no cloud sync. Opening multiple editors is discouraged. A second tab asks for a reload when storage changes.
- Export cards shares content without progress. Import merges by deck name and skips duplicate questions. Restore replaces the whole library after confirmation. JSON is readable text. Store backups privately. Clearing app data, uninstalling or private browsing may remove local progress.
- Designed for small personal libraries. Limits are 4 MB serialized data, 500 decks and 10,000 cards, subject to browser quota. Very large histories can make writes slower. Incomplete quizzes are discarded. A study restart resumes the card, not the exact shuffled order.
- Quiz generation cannot judge whether two different strings mean the same thing. Keep prompts unambiguous and answers distinct. Typed checks ignore capitalization and repeated whitespace.
- See [testing and acceptance](docs/TESTING.md) and the [interview walkthrough](docs/INTERVIEW.md). More [screenshots](docs/screenshots) show actual test activity.

## License

Original source is available under the [MIT license](LICENSE). Bundled dependencies, icons and font retain the terms in [third-party notices](THIRD_PARTY_NOTICES.txt).
