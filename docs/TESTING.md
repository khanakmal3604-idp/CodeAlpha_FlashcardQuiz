# Testing and acceptance

Version 1.0.0 · CodeAlpha App Development · Task 1 · Pathan Akmal Khan

## Executed checks

| Check | Observed result |
| --- | --- |
| npm ci, npm run check, npm run build | Installed the locked packages, passed strict TypeScript checks and produced self-contained HTML and a separate offline-capable web build. |
| npm test | Eight passing tests covering CRUD, invalid data, round trips, difficulty intervals, mastery, streaks, quiz integrity and merging. |
| npm run test:ui | Playwright Chromium passed offline startup, question and answer faces, flip transform, first and last boundaries, Previous, Next, Finish, edits, delete cancellation and confirmation, empty deck, favorites, keyboard, shuffle, filtering and sorting. |
| Quiz and revision | The single-card typed-answer test scored 1/1. The six-question test deliberately missed one and showed 5/6 or 83%. Review, retry, history, daily counts, charts and the due queue were exercised. |
| Persistence | Reloaded after edits and theme changes. Exported both JSON types, rejected malformed content, merged a removed deck, reset progress and compared the restored library field by field to the original. |
| Responsive and offline | Checked all five tabs at 320, 360, 390, 412, 768, 1024 and 1366 CSS pixels for horizontal overflow. Tested touch in a 360 × 800 mobile browser, disabled networking, reloaded the cached web app and saved a new card. One offline reload measured 157 ms on the build machine. This is a smoke measurement, not a device benchmark. |
| Android packaging | Built with Android Platform 35, Build Tools 35.0.0, ECJ 3.39 and OpenJDK 21. Verified v2 and v3 signatures and alignment. Inspected the manifest for permissions and compared the embedded app byte for byte with the tested HTML. |

The ten screenshots came from the browser suite using the sample name Sam. To regenerate them after building, set SCREENSHOTS=1 before running the browser test. The quiz order is random.

## Checks to repeat on the target devices

1. Install the APK on an Android phone with a recent WebView. In airplane mode, open it, create a deck and card, then force-close and reopen it. Confirm the card remains. Try Back, rotation, keyboard opening and closing, and dark mode.
2. Save a full backup using the Android picker. Cancel once. Save again and restore on Windows. Make sure settings, favorites and quiz history match. Back up on both devices before restoring.
3. Check a long explanation and long tags on a narrow display, test TalkBack, increased font size, reduced motion and keyboard focus.
4. On Windows, extract the ZIP, open the standalone HTML in Edge and Chrome, restart the browser and confirm progress. Recheck dates after a real midnight and try low-storage behaviour.

## Assignment checklist

| Item | Evidence or remaining step |
| --- | --- |
| 1. Front question and back answer | Study screen and the question / answer screenshots |
| 2. Show Answer | Working button with Hide Answer, tested in Chromium |
| 3. Next and Previous | Tested in both directions. First Previous is disabled and Finish replaces Next at the end. |
| 4–6. Add, edit and delete | Browser and model tests, including validation and safe deletion |
| 7. Clean interface | Responsive layout, two themes, empty states and reduced motion |
| 8. GitHub | Use the repository named CodeAlpha_FlashcardQuiz. Confirm a fresh download contains the source and passes the build before submission. |
| 9. LinkedIn | Attach the separate product demonstration and include the repository URL. Posting is a separate action. |
| 10. Submission form | Use the authorized form for the January 2027 batch. Check the links and keep the submission receipt. |

Browser results do not establish physical-device compatibility. No claim of store distribution, a LinkedIn post or a submitted form is made.
