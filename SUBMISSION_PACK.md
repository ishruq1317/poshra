# Submission pack — TechArenaX Vibe Coding Challenge, Season 01

Submission window: **7 December 2026, 12:00 AM to 12 December 2026, 11:59 PM (BST)** (extended from
10 December), through the Google Form on the event website.

This repository is public. **Do not type your email or team ID into this file.** Fill fields 1 and 2
straight into the form.

## The ten form fields

### 1. Team name and team ID

`<your team name>` · `<your team ID from registration>`

### 2. Team leader's registered email

`<the email you registered with>`

### 3. Project title and description

**Title**

```
Poshra (পসরা) — from chat to order in one paste
```

**Short description (one sentence)**

```
Poshra is an offline-first order desk for Facebook and WhatsApp sellers: paste a customer's chat message in English, Bangla or Banglish and get a ready order pinned on a map of Bangladesh, a payment check, a return-risk warning, supplier and stock records, a courier payout check and the profit that is really left.
```

**Full description**

```
Hundreds of thousands of people in Bangladesh, many of them women working from home, run shops entirely inside Facebook and WhatsApp. Every order arrives as a free-text chat message and is copied by hand into a notebook. Addresses get mistyped, edited or recycled bKash messages slip through, cash-on-delivery parcels are refused at the door, couriers pay out late or short, and at month end the seller knows what she sold but not what she kept. Sellers of farm produce carry more: goods bought on credit from farmers, stock that spoils, prices by the kilo, and harvests booked months ahead.

Poshra fixes the whole chain on one screen. The seller pastes the customer's message and Smart Paste fills in the name, phone, address, district, courier zone, items (by the piece or by the kilo) and delivery charge, showing exactly which words each field came from and flagging anything it had to guess. A map of Bangladesh pins the address and shades the courier zone; when a place name exists in several districts, it asks which one. Payment Check reads a bKash, Nagad or Rocket message and catches reused transaction IDs, wrong recipient numbers and wrong amounts. Poshra remembers which phone numbers have refused parcels and warns before the next order is saved.

Behind the counter, it records each batch that comes in from a farmer, weaver or maker, keeps the average cost and best-before dates, warns which batch to send first, and shows what is still owed to every supplier. Sellers can take advance bookings for a coming harvest, such as mangoes in June, and heavier parcels are charged by weight. When the courier sends its payout sheet, Poshra matches it line by line against delivered parcels and flags any short payment. The dashboard shows the profit left after courier bills, COD fees, return losses, ads and packaging, and a map of where orders go and where parcels come back from. It also produces the confirmation message, a printable invoice and the courier's bulk-upload sheet.

It needs no account and no server: all data stays on the seller's device, it installs like an app and works with no internet, in English and Bangla. Two demo shops are ready to try, a handloom shop and a farm-produce shop. The message reader is deterministic and explainable, not a cloud AI call, and its accuracy is measured openly: 94% of whole orders exactly right on a blind test set of 50 messages written by an independent author and scored once.

How it fits the three categories: the order desk, delivery map, stock and courier paperwork serve Small Business & Entrepreneurship. Suppliers, stock-in batches, best-before warnings, sale by weight and harvest pre-booking serve Agriculture & Local Supply Chains. Payment Check, the courier payout check, return-risk warnings and profit after every cost serve Personal Finance & Smart Commerce.
```

### 4. Live web app URL

```
https://ishruq1317.github.io/poshra/
```

### 5. GitHub repository URL

```
https://github.com/ishruq1317/poshra
```

### 6. Final commit URL

The format is `https://github.com/ishruq1317/poshra/commit/<full commit hash>`. Capture it **after
your last push**, using the steps in the next section.

### 7. Demo video URL

`<paste the link after you upload the recording>`

The video is made and waiting on this PC (it is not in the repository, because it is 80 MB):

- `demo-video/poshra-demo.mp4`: 6 minutes 59 seconds, 1920×1080, a recording of the live site with
  an AI voice, 14 numbered steps. Step 4 includes a real Print → Save as PDF on this laptop's desktop.
- `demo-video/poshra-demo.srt`: subtitles to upload with it.
- `demo-video/narration.md`: the description to paste under the video, with chapter times.

Listen to it once from start to finish before you upload. Upload it somewhere a judge can open
without signing in (for example YouTube set to "Unlisted", or Google Drive set to "Anyone with the
link"), then open the link in a private window to confirm.

### 8. Demo login credentials

```
Not applicable. Poshra has no login. The live URL opens straight into a working demo shop ("Nokshi by Sumaiya") with a month of sample orders. All data stays in the visitor's own browser.
```

### 9. AI tools used

```
1. Claude Code (Anthropic) running Claude Fable 5.2: planning, application code, tests, documentation and deployment setup, under my direction.
2. Claude Sonnet 5.5, run as separate sub-agents inside Claude Code: wrote the 50-message validation set and the 50-message blind test set used to measure the message reader, without seeing the reader's code.
3. Claude Opus 5.5, run as a sub-agent inside Claude Code: read the official rulebook and checked this submission against it. It also made the demo video: it wrote the narration from the project's documents, recorded the live site with Playwright, and joined sound to picture. It wrote no application code.
4. Claude Fable 5.2, run as a sub-agent inside Claude Code: designed the demo video's title cards, step captions and highlights.
5. Kokoro-82M (open-weight text-to-speech model, Apache-2.0), voice af_heart, run offline on this PC through kokoro-js: speaks the demo video's narration.

No AI model or AI API runs inside the product. Smart Paste and Payment Check are deterministic code that runs in the browser. No Kaggle or Hugging Face model was trained or used. The logo was drawn as SVG code by tool 1; no image generator was used.
```

### 10. Selected theme and categories

```
Theme 03 — Power Everyday Business
Categories: (1) Small Business & Entrepreneurship, (2) Agriculture & Local Supply Chains, (3) Personal Finance & Smart Commerce
```

## How to capture the final commit URL

Do this last, when nothing else will change.

1. Make sure everything is pushed. This must print nothing:

   ```powershell
   git status --short
   ```

2. Print the hash of the final commit:

   ```powershell
   git rev-parse HEAD
   ```

3. Check that GitHub has the same commit. This must print the same hash:

   ```powershell
   git rev-parse origin/main
   ```

4. Put the hash on the end of `https://github.com/ishruq1317/poshra/commit/` and open that address
   in a private browser window to confirm it loads.

Without a terminal: open the repository on GitHub, click the commit count at the top right of the
file list, click the first commit in the list, and copy the address from the browser.

If you push anything after copying the URL, capture it again.

After you submit, do not push to `main` again until results are announced. The live site deploys
from `main`, and the rulebook (section 08) says the final commit URL must identify the version
submitted for evaluation.

## Before you submit

- [ ] `npm run check` passes on your machine.
- [ ] The **CI** badge on the GitHub page is green, and the latest run includes a successful **deploy** job.
- [ ] The live URL opens in a private window, on a laptop and on a phone.
- [ ] The video link opens in a private window without signing in.
- [ ] The final commit URL opens and shows the latest commit.
- [ ] Fields 1 and 2 match your registration exactly.

## Demo video

What the rulebook asks (section 09): a video is required, there is no length limit, it should explain
the problem, the users, the solution and the main features, show the working app, and point out
anything incomplete. The link must open for the judges. It says nothing about who narrates, so your
own voice or a text-to-speech voice are both within the rules, as long as the recording is of the
real app and any AI voice tool is listed in field 9.

A finished video already exists (see field 7). The script below is only for recording it again in
your own voice.

Aim for about four minutes. Record at 1920×1080 with the browser at 100% zoom. Use a fresh private
window so the demo shop is in its starting state. Speak slowly; let each result sit on screen for a
second before moving on.

### Script and shot list

| # | Time | On screen | Say |
|---|---|---|---|
| 1 | 0:00–0:25 | A real-looking chat message, then a paper notebook or the bare message on screen | "This is how an order arrives for a Facebook seller in Bangladesh. Free text, half Bangla, half English. She copies it into a notebook by hand, thirty times a day. A wrong digit means a returned parcel. A fake bKash message means lost goods. And at the end of the month she knows what she sold, not what she kept." |
| 2 | 0:25–0:40 | Open the live URL. Dashboard of the demo shop | "This is Poshra. It is for home-based sellers who take orders in chat and deliver by courier. There is no sign-up. It opens into a demo shop so you can try everything straight away." |
| 3 | 0:40–1:20 | Click the sample chip **Banglish, risky buyer**. Pause on the filled form, then on the highlighted message, then on the red banner | "I paste the customer's message. Poshra fills in the name, phone, address, district, courier zone, items and delivery charge. On the left it shows which words each field came from, so I can trust it or fix it. And it has recognised this phone number: this buyer has refused three parcels. It tells me to take the delivery charge in advance, before I lose money again." |
| 4 | 1:20–1:50 | Click **Save order**, then **Confirm order**. Scroll to the confirmation message, toggle to বাংলা, click **Copy message** | "Saving takes one click. Confirming holds the stock. Poshra writes the confirmation I send back, in English or Bangla, with the exact cash amount, because a clear amount means fewer refusals at the door." |
| 5 | 1:50–2:30 | Open **Payment check**. Click **Reused transaction ID**, then **Sent to a wrong number**, then **Money received**, then **Record on order** | "Customers often send a payment message as proof. Here the transaction ID was already used on an earlier order. Here the money went to a number that is not my shop. Poshra stops both. This one is fine, so I record it on the order. Poshra reads the text only. It cannot ask bKash whether the money arrived, and it says so on screen." |
| 6 | 2:30–2:55 | **Home**. Point at "Your money, honestly" and "Where the profit goes" | "Most sellers count only the first line: profit on goods. Poshra subtracts courier bills, COD fees and the money lost on returned parcels, and shows what was really kept." |
| 7 | 2:55–3:15 | **Orders** → **Courier sheet (CSV)**. Then open one order → **Invoice** | "The same data becomes the courier's bulk-upload sheet and a printable invoice. No retyping." |
| 8 | 3:15–3:35 | Switch to **বাংলা**. Resize the window to phone width, or show a phone. Turn Wi-Fi off and reload | "The whole app works in Bangla, on a phone, and with no internet. Everything is stored on the seller's own device. There is no server and no account, so there is nothing to leak and nothing to pay for." |
| 9 | 3:35–4:05 | **About** → **Run the test on this device**. Point at the blind test row | "The message reader is not a cloud AI. It is a rule-based reader built for how Bangladeshi customers type, and it runs in a couple of milliseconds. I measured it honestly: on a blind set of fifty messages written by a separate author and scored once, it gets ninety-four percent of whole orders exactly right. The messages are synthetic, so real chats will be harder. That is why every guess is flagged and every field can be edited." |
| 10 | 4:05–4:25 | About page, "Not built yet" card | "What is not built yet: syncing across devices, booking couriers directly, reading payment screenshots, and confirming payments with the provider. None of that is in the app today, and the app says so." |
| 11 | 4:25–4:35 | GitHub page showing the green CI badge, then the live URL | "The code is public, with automated tests and an accessibility check on every push. Poshra: from chat to order in one paste." |

### Recording tips

- For shot 1, type or paste a sample message into a plain chat-style note. Do not show a real customer's message or number.
- Offline step: in Chrome, press F12 → Network → set "No throttling" to "Offline", then reload. Set it back afterwards.
- Phone view: F12 → the phone/tablet icon. Or record a short clip on a real phone.
- If you make a mistake, start a new private window so the demo data resets. **Settings → Load the demo shop** also resets it.
- Technical points worth saying if you have time: TypeScript in strict mode, 69 unit tests, 22 end-to-end runs, zero WCAG 2.1 AA violations found by axe on every screen in both languages.

## What only you can do

1. **Find your Team ID email.** Registration closed on 5 December 2026. The Team ID arrives by email after the registration payment is verified, and the form needs it. If it is missing, write to the organisers' contact address in the rulebook (section 13).
2. Record and upload the demo video, and paste its link into field 7.
3. Fill in fields 1 and 2 and submit the form inside the window.
