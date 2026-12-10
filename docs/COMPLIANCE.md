# Security and rule compliance audit

Audit date: 5 December 2026. Each line says what was checked and how to check it again.
Re-run the commands in the last section before submitting.

## Competition rules

| Rule | Status | Evidence |
|---|---|---|
| Exactly one theme | Met | Theme 03, Power Everyday Business. Nothing in the app belongs to another theme. |
| Categories from that theme only | Met | All three of Theme 03: Small Business & Entrepreneurship (order desk, delivery map, stock, courier paperwork), Agriculture & Local Supply Chains (suppliers, stock-in batches, best-before, sale by weight, harvest pre-booking) and Personal Finance & Smart Commerce (payment check, courier payout check, real profit after returns and costs). |
| No fake functionality | Met | Every control in the app does what its label says. Each claimed feature is covered by an automated test or was exercised on the live site. There are no "coming soon" screens. |
| Incomplete features declared | Met | Six planned items are listed as not built in the README and on the app's About page. |
| Original work | Met | No template, UI kit or copied project. Third-party code is limited to the libraries in `THIRD_PARTY_NOTICES.md`. |
| Third-party licences respected | Met | All dependencies are MIT, ISC, Apache-2.0, MPL-2.0 (test tool only) or OFL-1.1 (fonts). The district names are MIT; the map boundaries are geoBoundaries, CC BY 3.0 IGO, credited in the app's About page, the README and `THIRD_PARTY_NOTICES.md`. |
| AI tools declared | Met | README "AI tools used" and `SUBMISSION_PACK.md` field 9. |
| Public repository | Met | https://github.com/ishruq1317/poshra |
| Public live URL | Met | https://ishruq1317.github.io/poshra/ opens with no login. |
| Demo credentials | Not applicable | The app has no accounts. A judge lands in a working demo shop. |
| Cost | $0 | GitHub free plan for code, CI and hosting. No paid API, database or card-gated service. No server that can sleep or expire. |

## Honest accuracy reporting

| Claim | Status | Evidence |
|---|---|---|
| Parser accuracy figures are real | Met | `npm test` prints them; `src/parser/blind.test.ts` and `heldout.test.ts` fail if they drop. The About page recomputes them in the browser. |
| The blind set was never tuned on | Met | Commit `05bd50f` added the blind set and its score. The same commit rewrote two regular expressions to satisfy the linter, with identical behaviour and identical scores on all three sets. The parser changed once after that, on 10 December 2026, to read decimal kilograms ("2.5 kg") and to list the other districts for a shared place name. Scores on all three sets were compared before and after that change and are identical (development 97.5%, validation 100%, blind 94%), and the three blind failures are still failures. |
| The limits of the test data are stated | Met | README and About both say the messages are synthetic and AI-written. |

## Secrets

| Check | Status | Evidence |
|---|---|---|
| Token files are ignored by Git | Met | `.gitignore` lists them by name and by pattern; `git check-ignore -v` confirms. |
| No secret in any commit, ever | Met | Pattern search over the full history (`git log -p --all`) finds zero matches for Hugging Face, Kaggle, GitHub or private-key formats, and no token file name was ever committed. |
| Scan before every commit | Met | `.githooks/pre-commit` runs `scripts/secret-scan.mjs`; CI runs it again. |
| No secret in browser code | Met | The app uses no key, token or environment variable. There is no `.env` file and no `VITE_` variable. |
| Kaggle and Hugging Face tokens | Unused | No model is trained or called, so the tokens are never read. They stay only on the participant's machine. |
| Personal details in the repository | None | Commits use GitHub's no-reply address. No personal email appears in any file. |

## Application security

| Area | Status | Evidence |
|---|---|---|
| Data exposure | No server-side data | Orders and customers live in the visitor's own browser (IndexedDB). The app makes no network request other than loading itself (`grep` for `fetch`, `XMLHttpRequest`, `sendBeacon`, `WebSocket` in `src/`: none). |
| Script injection | Guarded | Pasted text is rendered by React as text. No `dangerouslySetInnerHTML`, `innerHTML` or `eval` in `src/`. |
| Content security policy | In place | Built into `index.html` by `vite.config.ts`: scripts and connections from the app's own origin only, no inline script, no plugins. The end-to-end suite runs under it. |
| Spreadsheet formula injection | Guarded | `courierCsv` prefixes cells that start with `=`, `+`, `-` or `@`; covered by `src/domain/messages.test.ts`. |
| Untrusted file import | Guarded | `validateBackup` checks type and shape of every record before anything is replaced; covered by `src/db/db.test.ts`. |
| External links | Safe | The two links that open a new tab carry `rel="noopener noreferrer"`. |
| Tracking | None | No analytics, cookies, ads or third-party requests. Fonts are served from the app's own files. |
| Dependencies | Clean in production | `npm audit --omit=dev`: 0 vulnerabilities. `npm audit` reports 4 moderate advisories in `glob` and `minimatch`, used only by the build tooling on this project's own file names; they are not shipped to users. |

Known limits of the hosting: GitHub Pages cannot send custom response headers, so the content
security policy is delivered in the page and click-jacking protection (`frame-ancestors`) is not
available there. The app holds no account and no server data, so there is nothing for a framing
attack to act on beyond the visitor's own local shop.

## Quality gates

| Gate | Status | Evidence |
|---|---|---|
| Lint and types | Clean | `npm run lint`, `npm run typecheck` |
| Unit tests | 69 passing | `npm test` |
| End-to-end tests | 22 passing | `npm run e2e`, on the production build, desktop and phone profiles |
| Accessibility | 0 WCAG 2.1 A/AA violations | axe-core sweep of 11 screens in English and Bangla, inside `npm run e2e` |
| Console errors | 0 | The end-to-end tests fail on any console error |
| Live site | Verified | The same end-to-end suite passes against the live URL (`E2E_BASE_URL=https://ishruq1317.github.io/poshra/ npx playwright test`) |

Automated accessibility testing finds many problems but not all of them. The tests also cover the
skip link, focus moving to the error summary, and error states on fields. A full manual pass with a
real screen reader was not done.

## Re-run before submitting

```bash
npm run check                                   # secret scan, lint, types, unit tests, build, e2e
git log -p --all | grep -cE "hf_[A-Za-z0-9]{30,}|KGAT_[A-Za-z0-9]{20,}|gh[pousr]_[A-Za-z0-9]{30,}"   # must print 0
git status --short                              # must be empty
```
