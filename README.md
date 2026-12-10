<img src="public/favicon.svg" alt="" width="84" align="right">

# Poshra (পসরা) — from chat to order in one paste

[![CI](https://github.com/ishruq1317/poshra/actions/workflows/ci.yml/badge.svg)](https://github.com/ishruq1317/poshra/actions/workflows/ci.yml)

**Live app: https://ishruq1317.github.io/poshra/** · no sign-up, no login, opens with a demo shop already running.

Poshra is an order desk for people who sell through Facebook and WhatsApp. The seller pastes the
message a customer wrote, in English, Bangla or Banglish, and gets a ready order: name, phone,
address, courier zone, items, delivery charge and total. It then checks the payment message, warns
about buyers who have refused parcels before, and shows the profit that is really left after courier
bills and returns. It pins every address on a map of Bangladesh, records what came in from each
farmer or maker and what is still owed to them, sells by the kilo with advance booking for a coming
harvest, and checks that the courier paid out every cash-on-delivery parcel. Everything runs on the
seller's own device and keeps working with no internet.

![The dashboard of the demo shop](docs/screenshots/01-dashboard.png)

Built for the **TechArenaX Vibe Coding Challenge, Season 01**.
Theme: **03 — Power Everyday Business**. All three of its categories: **Small Business &
Entrepreneurship**, **Agriculture & Local Supply Chains** and **Personal Finance & Smart Commerce**.

---

## The problem

Sumaiya sells hand-stitched kantha and jamdani from her home in Dhaka. Her shop is a Facebook page.
On a good day thirty people message her, and every message looks different:

> apu 1ta nokshi katha r 2ta kacher churi lagbe. Imran Khan, Commerce College Road, Agrabad, Chittagong. 01711000112

She copies each one by hand into a notebook, works out the delivery charge, and types a
confirmation back. Three things go wrong, again and again:

1. **Copying mistakes.** A wrong digit in a phone number or a missed item means a parcel that comes back.
2. **Fake or recycled payment messages.** A customer forwards a bKash "sent" message that was
   edited, sent to a different number, or already used for an earlier order.
3. **Refused parcels.** With cash on delivery, a buyer who refuses at the door costs her the
   courier fee both ways. The same few numbers do it repeatedly, and a notebook does not remember.

At the end of the month she knows what she sold. She does not know what she kept.

Shefali has the same problems and a few more. She sells khejur gur, Sundarbans honey, ghee and
mangoes from Jashore, bought on credit from date-palm tappers, beekeepers and an orchard. She sells
by the kilo, so the courier charges by weight. Liquid gur spoils in weeks, so the oldest batch must go
first. Mangoes are booked in advance, months before the harvest. And the courier pays her
cash-on-delivery money in batches, a few days late, sometimes a little short.

General tools do not fit. Spreadsheets do not read chat messages. Store builders assume a website,
a card payment and a steady connection. Sumaiya has a phone, mobile money and patchy internet.

## Who it is for

Home-based and small sellers in Bangladesh who take orders in chat and deliver by courier, mostly
cash on delivery. Typically one person with one phone, comfortable in Bangla, selling ten to a few
hundred orders a month.

## What Poshra does

| | |
|---|---|
| **Smart Paste** | Paste a chat message. Poshra fills the order form and underlines, in the original message, where each field came from. Anything it had to guess is marked "check this". |
| **Order pipeline** | New → Confirmed → Shipped → Delivered, or Returned / Cancelled. Confirming holds the stock; returning or cancelling puts it back. |
| **Payment Check** | Paste a bKash, Nagad or Rocket message. Poshra reads the amount, sender and transaction ID, then checks for a reused ID, a wrong recipient number, a wrong amount, an old date, or a customer-side "sent" copy. |
| **Return-risk memory** | Customers are built from the seller's own orders. A number that refused parcels before triggers a warning on the next order, before it is saved. |
| **Honest profit** | Sales, minus cost of goods, minus courier bills and COD fees, minus the courier money lost on returns. |
| **The paperwork** | A confirmation message to send back (English or Bangla, copy or open in WhatsApp), a printable invoice, and a courier bulk-upload sheet (CSV). |
| **Delivery map** | The pasted address is pinned on a map of Bangladesh, the district is outlined and the courier zone shaded, with the charge beside it. A place name found in several districts (there are four Kaliganjs) asks which one. Tap any district to set it. The map is offline data; no address is sent to a map service. |
| **Suppliers and stock-in** | Each batch from a farmer, weaver or maker raises stock and updates the average cost. Best-before dates warn a week ahead, oldest batch first. Every supplier shows bought, paid and still owed. |
| **Sell by weight, book the harvest** | Products can be sold by the kilo; Smart Paste reads "2.5 kg" or "২.৫ কেজি". Parcels over 1 kg cost more to deliver, by a rate the seller sets. Products with a future ship date take advance bookings. |
| **Courier payout check** | Paste or open the courier's payout sheet. Every line is matched to a delivered parcel; short payments and unknown invoices are flagged, and cash still with the courier is shown on the dashboard. |
| **Costs and the orders map** | Facebook ads, packaging and other costs come off the profit. A map shows which districts the orders go to and where parcels come back from. |
| **Yours, offline** | No account and no server. Installable as an app, works with no connection, with one-file backup and restore. English and Bangla interface, taka or dollar display. |

| Smart Paste, with a repeat refuser flagged | Payment Check stopping a wrong-number payment |
|---|---|
| ![Smart Paste](docs/screenshots/02-smart-paste.png) | ![Payment Check](docs/screenshots/04-payment-check.png) |

| On a phone, in Bangla | The saved order |
|---|---|
| <img src="docs/screenshots/10-mobile-bangla.png" alt="Poshra on a phone in Bangla" width="320"> | ![Order](docs/screenshots/03-order.png) |

## Try it in five minutes

Open the [live app](https://ishruq1317.github.io/poshra/). No login is needed. It starts as a demo
shop, "Nokshi by Sumaiya", with a month of orders.

1. **Paste an order.** On the home screen, press the sample chip **Banglish, risky buyer**. The form
   fills itself, the message shows what was read, and a red banner warns that this number has
   refused three parcels. Press **Save order**.
2. **See the order.** Press **Confirm order** and the stock is held. Scroll to the confirmation
   message and switch it between English and বাংলা.
3. **Check a payment.** Open **Payment check** and press **Reused transaction ID**, then **Sent to a
   wrong number**, then **Money received**. Record the last one on its order.
4. **Read the money.** Back on **Home**, compare "Profit on goods sold" with "What you really kept".
5. **Switch language.** Press **বাংলা** in the sidebar (top bar on a phone).
6. **Go offline.** Turn off your connection and reload. Everything still works.
7. **See the evidence.** Open **About** and press **Run the test on this device**. The parser is
   scored on 140 labelled messages in your own browser.

8. **Switch to the farm shop.** In the yellow banner press **Try the farm-produce shop**. Press the
   sample chip **Bangla message**: ten kilos of Himsagar mango to Sylhet are read, pinned on the map,
   charged by weight and marked as a pre-booking.
9. **Follow the supply chain.** Open **Suppliers**: what is owed to each tapper and beekeeper, and the
   gur batch to send first. Press **Receive** to add a batch.
10. **Check the courier.** Open **Money** and press **Try a sample sheet**. One parcel was paid ৳50
    short, and one invoice is not yours.
11. **Watch it open.** Open the live link in a new private window to see the opening animation
    (skipped when the device asks for reduced motion).

To use it for a real shop, open **Settings → Start my own shop**.

## How Smart Paste works

There is no cloud AI and no trained model behind it. It is a rule-based reader written for the way
Bangladeshi customers actually type, so every field can be traced back to the words it came from,
it runs in a few milliseconds on a cheap phone, and it costs nothing to run.

1. Normalise the text: Bangla digits to Latin, joiners and stray punctuation removed.
2. Find mobile numbers first, with or without `+88`, spaces or dashes.
3. Match items against the seller's own product list, including the nicknames and Banglish
   spellings they saved, and read quantities such as `2ta`, `৩টি`, `x2` or `2.5 kg`.
4. Recognise all 64 districts, 495 upazilas and the main city areas, then set the courier zone and
   delivery charge. When an upazila name exists in more than one district, keep the best guess and
   offer the others on the map.
5. Sort what is left into name, address and small talk. Anything guessed is flagged.

### Measured accuracy

A message counts as correct only when the name, phone, district, zone and every item are all
exactly right.

| Message set | Messages | Whole order | Name | Phone | District | Zone | Items |
|---|---:|---:|---:|---:|---:|---:|---:|
| Development (written while building) | 40 | 97.5% | 100% | 100% | 97.5% | 97.5% | 97.5% |
| Validation (independent author, first run 70%, tuned once) | 50 | 100% | 100% | 100% | 100% | 100% | 100% |
| **Blind test (independent author, scored once, never tuned)** | 50 | **94%** | 96% | 100% | 100% | 100% | 98% |

How to read this honestly:

- The **blind test** row is the number to trust. Those 50 messages were written by a separate AI
  author that never saw the parser. The parser was frozen before they were scored, and it has not
  been changed to fix the three it got wrong.
- The validation set scored **70%** on its first run. That gap is what an optimistic
  developer-written test hides, and it is why a blind set exists.
- All messages are **synthetic**. Real chats will be messier. That is why every guess is flagged
  and every field stays editable.

Reproduce it with `npm run bench`, or press the button on the About page, which runs the same
scoring code in the browser.

## Architecture

```mermaid
flowchart LR
  chat["Customer's chat message<br/>or payment SMS"] -->|paste| ui

  subgraph device["Seller's phone or laptop: everything runs here"]
    ui["Screens<br/>src/pages · src/ui · src/app"]
    parser["Smart Paste and Payment Check<br/>src/parser · pure functions"]
    domain["Money, stock and risk rules<br/>src/domain · pure functions"]
    db[("IndexedDB through Dexie<br/>src/db")]
    sw["Service worker<br/>offline cache"]
    ui --> parser
    ui --> domain
    ui <--> db
  end

  host["GitHub Pages<br/>static files only"] -->|first visit| sw
  ui -->|copy or WhatsApp link| customer["Confirmation to the customer"]
  ui -->|CSV| courier["Courier bulk upload"]
  ui -->|JSON file| backup["Backup the seller keeps"]
```

There is no backend, no database server, no account system and no API key. The only network
traffic is downloading the app itself.

```
src/
  parser/   Smart Paste, payment-SMS reader, district data, and the three scored message sets
  domain/   order totals, profit model, stock holds, customer risk, messages, courier CSV
  db/       IndexedDB schema, transactions, validated backup and restore, demo shop
  i18n/     English and Bangla dictionaries (a missing Bangla key is a compile error)
  app/      providers, layout shell, routes
  pages/    one file per screen
  map/      Bangladesh district map (generated by scripts/build-map.mjs) and the map components
  ui/       buttons, dialogs, fields, toasts, chart, opening animation
e2e/        Playwright journeys and the accessibility sweep
scripts/    secret scan, district and map data builds, icons, screenshots
```

**Stack:** React 19, TypeScript 6 (strict), Vite 8, Tailwind CSS 4, Dexie 4 (IndexedDB),
React Router 8, vite-plugin-pwa (Workbox), Vitest 5, Playwright with axe-core, ESLint 9.

## Quality

| Check | Result |
|---|---|
| Unit tests | 85 tests in 10 files: parser, payment reader, money and stock rules, suppliers, weights, payout check, database, backup, messages, translations |
| End-to-end tests | 15 journeys, each on a desktop and a phone profile (30 runs), against the production build |
| Accessibility | axe-core finds **zero WCAG 2.1 A/AA violations** on 13 screens, in both languages, on both profiles |
| Console | The end-to-end run fails on any console error; there are none |
| Types and lint | `tsc` strict with `noUncheckedIndexedAccess`; ESLint with the React compiler and jsx-a11y rules; both clean |
| Continuous integration | Every push runs secret scan, lint, unit tests, build and end-to-end tests. The site deploys only if all pass |
| Size | About 200 kB of JavaScript (gzip) on first load; the map (49 kB) loads only when needed; about 1.2 MB cached for full offline use |

Accessibility is built in: semantic landmarks and headings, a skip link, full keyboard
operation, visible focus, labelled fields with errors announced, native dialogs, status changes
announced, 44 px touch targets, reduced-motion support, a table alternative for the chart and the
orders map, and a spoken summary of the delivery map.
Status is never shown by colour alone.

Security and privacy:

- Customer data never leaves the device. There is nothing on a server to leak.
- A content security policy blocks inline scripts, third-party scripts and any request to another origin.
- Restored backup files are validated field by field before anything is replaced.
- The courier CSV neutralises cells that a spreadsheet would run as a formula.
- A secret scan runs before every commit and in CI. The repository has never contained a credential.

## What works and what does not

Working today, all of it in the live app:

- Smart Paste for English, Bangla and Banglish, with source highlights and "check this" flags
- Order pipeline with automatic stock holds, edit and delete
- Payment Check for bKash, Nagad and Rocket messages
- Customers with return-risk labels, products with nicknames and stock
- Dashboard with real profit, return losses, sales chart and best sellers
- Confirmation message, printable invoice, courier CSV
- Offline use, install as an app, backup and restore
- English and Bangla interface, taka or dollar display
- Delivery map with zone shading and a "which one?" choice, and a map of orders by district
- Suppliers, stock-in batches with average cost and best-before dates, and supplier payments
- Selling by the kilo, weight-based delivery charge, and harvest pre-booking
- Courier payout check, cash still with couriers, and ads and other costs in the profit
- Two demo shops (handloom and farm produce) and an opening animation

Not built. None of this is in the app, and the About page says so too:

- **Syncing across devices.** One shop lives in one browser. Moving phones means using the backup file.
- **Booking with couriers directly.** The seller uploads the CSV to the courier themselves.
- **Reading payment screenshots.** Payment Check reads pasted text only.
- **Confirming a payment with the provider.** Poshra cannot ask bKash, Nagad or Rocket whether
  money arrived. It catches the common tricks in the message; the seller should still look at their
  own balance for high-value orders.
- **Street-level pins.** The map pins the upazila or city area, not the house.
- **Fetching payout sheets automatically.** The seller pastes or opens the file the courier sends.

Known limits:

- The accuracy figures come from synthetic messages, as explained above.
- Risk labels use only the seller's own history with a number, so a first-time buyer is always "new".
- Dollar display uses a rate the seller types in. There is no live exchange-rate feed.
- The payout check needs a sheet with an invoice or order number column and an amount column, as
  courier exports have. Other layouts are refused with a message, not guessed.
- Clearing the browser's site data erases the shop. The app says this and offers a backup.
- GitHub Pages has no rewrite rules. Links to the fixed screens work directly; a link to one specific
  order, opened in a browser that has never loaded the app, goes through the host's 404 fallback
  page. The app still loads, and every later visit comes from the offline cache.

## Run it locally

Needs Node.js 22.12 or newer.

```bash
git clone https://github.com/ishruq1317/poshra.git
cd poshra
npm install
npm run dev        # http://localhost:5173
```

No environment variables, keys or accounts are needed. If you plan to commit, turn on the
pre-commit secret scan once with `git config core.hooksPath .githooks`.

| Command | What it does |
|---|---|
| `npm run dev` | Development server |
| `npm run build` | Type-check and build to `dist/` |
| `npm run preview` | Serve the production build |
| `npm test` | Unit tests |
| `npm run bench` | Print the accuracy table for the development set |
| `npm run e2e` | End-to-end and accessibility tests (run `npm run build` first; first time: `npx playwright install chromium`) |
| `npm run check` | Everything CI runs, in order |
| `npm run secrets` | Secret scan |

## Deployment

The live site is GitHub Pages, published by [the CI workflow](.github/workflows/ci.yml) after all
checks pass. It is free and needs no card. The build reads `BASE_PATH` so the same code runs from
`/poshra/` or from a root domain; `vercel.json` is included for anyone who prefers to host it on Vercel.

## AI tools used

- **Claude Code** (Anthropic) with **Claude Fable 5.2** as the coding agent for the first version:
  planning, application code, tests, the logo (drawn as SVG code), documentation and deployment setup,
  directed by the participant.
- **Claude Opus 5.5** as the coding agent for the second version: the delivery and orders maps,
  suppliers and stock-in, selling by weight and pre-booking, the courier payout check, costs, the
  farm-produce demo shop and the opening animation, with their tests and documents.
- **Claude Fable 5.2** gave planning ideas for the second version and the opening animation, and
  designed the demo video's title cards and captions. It wrote none of the second version's code.
- **Claude Sonnet 5.5**, run as separate sub-agents inside Claude Code: wrote the 50-message
  validation set and the 50-message blind test set, with expected answers, without seeing the parser.
- **Claude Opus 5.5** also read the official rulebook and checked the submission against it.
- **The demo video**: Claude Opus 5.5 wrote the narration from this repository's documents, recorded
  the live site with Playwright and joined sound to picture. The voice is Kokoro-82M (an open-weight text-to-speech model, Apache-2.0),
  voice af_heart, run offline through kokoro-js.

No AI model runs inside the product. Smart Paste and Payment Check are ordinary deterministic code.

## Licence and credits

MIT, see [LICENSE](LICENSE). Map boundaries are from geoBoundaries (BBS, OCHA ROAP), CC BY 3.0 IGO.
Third-party libraries, fonts and data are listed in
[THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md). The rule-by-rule compliance check is in
[docs/COMPLIANCE.md](docs/COMPLIANCE.md).

Poshra is not affiliated with bKash, Nagad, Rocket, WhatsApp, Facebook or any courier. All names,
phone numbers and transaction IDs in the demo shop are invented.
