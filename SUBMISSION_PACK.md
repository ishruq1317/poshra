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

The video is made and waiting on this PC (it is not in the repository, because it is 63 MB):

- `demo-video/poshra-demo.mp4`: 4 minutes 44 seconds, 1920×1080, a recording of the live site with
  an AI voice, 15 numbered steps covering every feature, both demo shops and the opening animation.
  Step 4 includes a real Print → Save as PDF on this laptop's desktop, filmed earlier the same day
  with the previous build (the video's description says so).
- `demo-video/poshra-demo.srt`: subtitles to upload with it.
- `demo-video/narration.md`: the description to paste under the video, with chapter times.

Listen to it once from start to finish before you upload. Upload it somewhere a judge can open
without signing in (for example YouTube set to "Unlisted", or Google Drive set to "Anyone with the
link"), then open the link in a private window to confirm.

### 8. Demo login credentials

```
Not applicable. Poshra has no login. The live URL opens straight into a working demo shop ("Nokshi by Sumaiya", handloom) with a month of sample orders. A second demo shop ("Bagan Bazar by Shefali", farm produce) is one button away in the yellow banner. All data stays in the visitor's own browser.
```

### 9. AI tools used

```
1. Claude Code (Anthropic) running Claude Fable 5.2: the first version. Planning, application code, tests, the logo (drawn as SVG code), documentation and deployment setup, under my direction.
2. Claude Code running Claude Opus 5.5: the second version. The delivery and orders maps, suppliers and stock-in, selling by weight and harvest pre-booking, the courier payout check, costs, the farm-produce demo shop and the opening animation, with their tests and documents, under my direction. It also checked the submission against the official rulebook.
3. Claude Fable 5.2, consulted for planning: ideas for the second version and the opening animation. It also designed the demo video's title cards, step captions and highlights. It wrote no code for the second version.
4. Claude Sonnet 5.5, run as separate sub-agents inside Claude Code: wrote the 50-message validation set and the 50-message blind test set used to measure the message reader, without seeing the reader's code.
5. Claude Opus 5.5, run as a sub-agent inside Claude Code: made the demo video. It wrote the narration from the project's documents, recorded the live site with Playwright, and joined sound to picture.
6. Kokoro-82M (open-weight text-to-speech model, Apache-2.0), voice af_heart, run offline on this PC through kokoro-js: speaks the demo video's narration.

No AI model or AI API runs inside the product. Smart Paste, Payment Check and the payout check are deterministic code that runs in the browser. No Kaggle or Hugging Face model was trained or used. The logo was drawn as SVG code by tool 1; no image generator was used.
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

The finished video is described in field 7. Its narration, with times, is in
`demo-video/narration.md` on this PC (the folder is kept out of the repository because of its size).

## What only you can do

1. **Find your Team ID email.** Registration closed on 5 December 2026. The Team ID arrives by email after the registration payment is verified, and the form needs it. If it is missing, write to the organisers' contact address in the rulebook (section 13).
2. Upload the demo video, and paste its link into field 7.
3. Fill in fields 1 and 2 and submit the form inside the window.
