# Finanxe

**The bills you pay every month, simple and private.** A small app for tablets and phones that helps you write down
your monthly payments, see where your money goes, and save a little more, without accounts, banks or the cloud.

**English** · [Español](README.es.md)

**Open it:** https://go.finanxe.app/ (installs to the home screen and works offline)

<p align="center"><img src="docs/screenshots/month-en.png" alt="The month view: income, spending and what's left at the top, then one card per bill with its amount, due date and a Pay button" width="480"></p>

## Why Finanxe

Many people keep track of their money in a spreadsheet, or not at all. Spreadsheets work, but they're fiddly on a
tablet, easy to break, and they don't remind you of anything. Budgeting apps go the other way: they ask you to log
every coffee, connect your bank, and create an account on someone else's server.

Finanxe sits in between. It's built around one idea: **most of what you spend each month is a handful of bills**
(rent, electricity, water, phone, the credit card, groceries). If you write those down once a month, you already know
almost everything you need: how much you spend, whether it's going up, and how much is left to save.

### What we're aiming for

- **Simple enough for anyone.** Made for people who aren't into technology and don't keep records: big buttons, few
  screens, plain words. If it needs explaining, it's too complicated.
- **Private by design.** Your finances stay on your device. No sign-up, no server, no tracking, no third parties.
- **Useful from the first month.** Pick your bills, type what you paid, and you see spending, what's left over and
  what's coming due.
- **Better habits, not more work.** Small nudges instead of rules: a savings goal with a date, a short monthly review
  that suggests saving a bit more, and an optional 50/30/20 guide.
- **Light and lasting.** Plain web files that open fast, work offline and will still run years from now.

### What it isn't

Finanxe doesn't track daily expenses, connect to banks, sync between devices or give financial advice. Those are
deliberate choices to keep it small and private.

## Features

- **Month:** one card per bill with last month's amount as a hint; income, spending and what's left over;
  one-off expenses kept apart so they don't distort normal months.
- **Due dates:** "due in 3 days" and "overdue" reminders, autopay bills, and an option for people who pay a month's
  bills early the next month.
- **Savings:** savings accounts with a monthly target or a goal with a date ("set aside $74,000 a month until June").
- **Month review:** how last month went, with a one-tap offer to save a little more.
- **Summary:** this month vs last, the year in bars, where most of the money goes, and how much to set aside for
  once-a-year payments.
- **Loans:** when someone buys with your card and pays you back in installments: who owes what, who's late, and a
  reminder message to share on WhatsApp.
- **Banks (optional):** if you pay from several banks, how much to transfer to each one every month, with their fees
  counted as bills.
- **Spreadsheet import:** download a template with your bills and months, fill it in Excel, Numbers or Google Sheets,
  and import it with a preview.
- **Backups** to a file you keep (Drive, iCloud, WhatsApp, email), with a reminder every 30 days, optionally locked
  with a password.
- **Spanish and English**, chosen on first launch and changeable any time; a short tour for first-time users.

## Getting started

1. Open **https://go.finanxe.app/** on the tablet or phone.
2. Install it on the home screen:
   - **iPad / iPhone:** Safari → Share (⬆️) → "Add to Home Screen". Always open it from that icon: on iOS, a site
     that isn't installed may lose its data after weeks without being opened. The installed app doesn't see what was
     entered in Safari: if you started there, save a backup first and open it in the installed app.
   - **Android:** Chrome → ⋮ menu → "Install app".
3. Choose the language, tap the bills you pay, and (optionally) enter your monthly income.
4. Each month, type what you paid and tap **Pay**.
5. Now and then, **More → Save backup**. Your data exists only on that device: the backup is what brings it back if
   the tablet is lost or replaced.

## Privacy

- Data is stored only in the browser on the device (IndexedDB). Nothing is sent anywhere. The app asks the browser
  to keep it even when space runs low, and **More** shows whether the browser agreed.
- A backup can be locked with a password: it's encrypted on the device (AES-GCM, key from PBKDF2-SHA256 with 600,000
  iterations, Web Crypto), so a copy left in email or the cloud can't be read. Without the password nobody can open
  it, the author included.
- The page's security policy (CSP) blocks connections to any other site and any inline code, so even a crafted
  backup file can't send data out or run code.
- Trusted Types: the browser only lets HTML into the page through one function of the app, which refuses any tag that
  can run code. Data always goes in escaped, and any other way of injecting HTML is blocked by the browser itself.
- Each save is written to disk before it counts as done (IndexedDB with `durability: "strict"`), so a power cut right
  after saving loses nothing.
- Publishing the app's code exposes no one's data: there is no server that holds any.

## Development

No build step and no dependencies: plain HTML, CSS and JavaScript.

```bash
git clone https://github.com/bucarey/finanxe.git
cd finanxe
python3 -m http.server 8770 --bind 127.0.0.1
# open http://127.0.0.1:8770 (localhost allows the service worker without HTTPS)
```

| File | What it is |
|---|---|
| `index.html` | The page shell and its security policy. |
| `app.js` | The whole app: data, views, rules. |
| `i18n.js` | Languages: the English dictionary and helpers. Loaded before `app.js`. |
| `app.css` | Styles. |
| `sw.js` | Service worker: offline use and updates. |
| `manifest.webmanifest`, icons | What's needed to install it as an app. |
| `screenshots/` | Images the install prompt shows (Android). Made with the made-up sample data. |
| `_headers` | Response headers on the server: the security policy, plus what only works as a header. |
| `wrangler.jsonc`, `.assetsignore` | Hosting on Cloudflare Workers (static files only) and which files are not published. |
| `docs/data-format.md` | The data and backup format, and the rules behind the numbers. |
| `tests/` | A sample backup with made-up data, its expected results, and the check that compares them. |

### Tests

```bash
node tests/check-sample.mjs
```

Opens `tests/sample-backup.json` (made-up data) with the app's own code, on a fixed date, and checks the numbers
against `tests/sample-expected.json`: active bills, suggested amounts, income, savings goals, loans and transfers.
No browser or dependencies needed. Any app that reads Finanxe backups can run the same check against the same files.

### Translations

On-screen texts are written in Spanish inside `app.js`, each one as `` T`…` ``. In Spanish they show as is; in English
they're looked up in the `EN` dictionary in `i18n.js`, where `{0}`, `{1}`… stand for the `${…}` values in order. A
missing translation falls back to Spanish and is listed in `T_MISSING` (check it in the browser console). Texts typed by
the person are never translated.

To add a text: write it as `` T`…` `` in `app.js` and add its translation to `EN`.

### Publishing a new version

The site is served by GitHub Pages from the `main` branch. When you change any file, bump `CACHE` in `sw.js`
(e.g. `finanxe-v9` → `finanxe-v10`) so installed apps pick up the new version the next time they open online.
HTTPS is required for installing and offline use (GitHub Pages provides it).

### Data format

Backups are a JSON file. Its fields, how older backups are converted, and the rules behind each number (due dates,
goals, loans, transfers) are in [docs/data-format.md](docs/data-format.md).
