<p align="center"><img src="icon.svg" alt="Finanxe logo" width="112"></p>

<h1 align="center">Finanxe</h1>

<p align="center">The bills you pay every month, simple and private.<br>An installable web app that keeps your data only on your device.</p>

<p align="center"><a href="README.md">Español</a> · <b>English</b></p>

<p align="center">
  <a href="https://go.finanxe.app/"><img src="docs/badges/en/app.svg" alt="app: go.finanxe.app"></a>
  <img src="docs/badges/en/offline.svg" alt="offline: once opened">
  <img src="docs/badges/en/privacy.svg" alt="your data: only on your device">
  <img src="docs/badges/en/dependencies.svg" alt="dependencies: none">
  <img src="docs/badges/en/languages.svg" alt="languages: Spanish · English · Portuguese">
  <img src="docs/badges/en/version.svg" alt="version: CalVer">
  <a href="LICENSE"><img src="docs/badges/en/license.svg" alt="license: AGPL-3.0-or-later"></a>
</p>

**Open the app: [go.finanxe.app](https://go.finanxe.app/)**. It installs to the home screen and, once opened, works offline.
To see it with sample data, open the [demo](https://go.finanxe.app/?demo=en): it doesn't save anything on your device.

<p align="center"><img src="docs/screenshots/month-en.png" alt="The month view: income, spending and what's left at the top, then one card per bill with its amount, due date and a Paid button" width="480"></p>

## Contents

- [Background](#background)
- [Features](#features)
- [Supported browsers](#supported-browsers)
- [Getting started](#getting-started)
- [Privacy and security](#privacy-and-security)
- [Development](#development)
- [Deployment](#deployment)
- [Versioning](#versioning)
- [Data format](#data-format)
- [Contributing](#contributing)
- [Supporting Finanxe](#supporting-finanxe)
- [Reporting a security issue](#reporting-a-security-issue)
- [License](#license)

## Background

Many people keep track of their money in a spreadsheet, or not at all. Spreadsheets work, but they're fiddly on a
tablet, easy to break, and they don't remind you of anything. Budgeting apps go the other way: they ask you to log
every coffee, connect your bank, and create an account on someone else's server.

Finanxe sits in between. It's built around one idea: **most of what you spend each month is a handful of bills**
(rent, electricity, water, phone, the credit card, groceries). If you write those down once a month, you already know
almost everything you need: how much you spend, whether it's going up, and how much is left to save.

**Goals**

- **Simple enough for anyone.** Made for people who aren't into technology and don't keep records: big buttons, few
  screens, plain words. If it needs explaining, it's too complicated.
- **Private by design.** Your finances stay on your device. No sign-up, no server, no tracking, no third parties.
- **Useful from the first month.** Pick your bills, type what you paid, and you see spending, what's left over and
  what's coming due.
- **Better habits, not more work.** Small nudges instead of rules: a savings goal with a date, a short monthly review
  that suggests saving a bit more, and an optional 50/30/20 guide.
- **Light and lasting.** Plain web files with no dependencies, which open fast, work offline once opened and will
  still run years from now.

**Non-goals.** Finanxe doesn't track daily expenses, connect to banks, sync between devices or give financial advice.
Those are deliberate choices to keep it small and private.

## Features

- **Month:** one card per bill with last month's amount as a hint; income, spending and what's left over; one-off
  expenses kept apart so they don't distort normal months. Fixed-amount bills and savings (insurance, a plan, a saving
  taken from your pay) come filled in each month with the last amount, and things bought for next month (end-of-month groceries) carry a mark saying so.
- **Pay twice a month (optional):** if your income comes twice a month, you write down each payment, and the
  month's income is the two added together.
- **Due dates:** "due in 3 days" and "overdue" reminders, autopay bills, and an option for people who pay in
  arrears (December's bill, in January).
- **Savings:** apart from the bills, with a monthly target or a goal with a date ("set aside $74,000 a month until June").
- **Month review:** how last month went, with a one-tap offer to save a little more.
- **Summary:** two views. The month: against the previous one and with the 50/30/20 rule. The year: month by month in
  bars, where most of the money goes, your savings, and how much to set aside for once-a-year payments.
- **Loans:** what you lend, in installments or due on a set date: who owes what, who's late, and a reminder
  message to share on WhatsApp.
- **Savings withdrawals:** if you take money out of savings, record it with the amount, date and reason. What you have
  goes down and the goal tells you how much to set aside now, so the numbers stay real.
- **Banks (optional):** if you pay from several banks, how much to transfer to each one every month, with their fees
  counted as bills.
- **Excel or CSV download:** everything you entered in an `.xlsx` file with a summary (a chart, by year and by category),
  a sheet of months, one with every payment and one per year. The figures are formulas: change an amount in Excel and
  everything recalculates. The CSV has the same data in plain rows, to take it to another app.
- **Spreadsheet import:** download a template with your bills and months, fill it in Excel, Numbers or Google Sheets,
  and import it with a preview.
- **Backups** to a file you keep (Drive, iCloud, WhatsApp, email), with a reminder every 30 days, optionally locked
  with a password. In Chrome and Edge on a computer you can choose a folder and the backup is saved straight into it.
- **Spanish, English and Portuguese** (Brazilian, with words that also read well in Portugal), chosen on first launch and changeable any time; a short tour for first-time users.
- **Your country:** amounts and dates are written as they are there, in any of the app's languages. If you need something
  else, adjust the symbol, the decimals and the separators.
- **What's new:** a dot on **More** says there's something new, without interrupting. The last three stay there, in case
  you want to see them again.

## Supported browsers

| Browser | Minimum version |
|---|---|
| Chrome, Edge (Android, Windows, macOS, Linux) | 92 |
| Samsung Internet | 16 |
| Firefox | 98 |
| Safari (iPhone, iPad, Mac) | 15.4 (iOS/iPadOS 15.4) |

These come from what the app uses: JavaScript from 2022 (`Array.prototype.at`, `??=`), the `<dialog>` element,
IndexedDB and Web Crypto ([MDN browser compatibility data](https://github.com/mdn/browser-compat-data)). On an older
browser the page says so and explains how to update, instead of showing a broken app ([`check.js`](check.js)).

Installing to the home screen works in Chrome, Edge and Samsung Internet (Android and computers), and in Safari on
iPhone, iPad and Mac. Firefox for computers can't install web apps, but the app works in a tab.

## Getting started

1. Open **[go.finanxe.app](https://go.finanxe.app/)** on the tablet or phone.
2. Choose the language. The next screen offers to install it on the home screen, with the steps for that device.
3. Tap the bills you pay and, optionally, enter your monthly income.
4. Each month, type what you paid and tap **Paid**.
5. Now and then, **More → Save backup**. Your data exists only on that device: the backup is what brings it back if
   the device is lost or replaced.

> [!IMPORTANT]
> On iPhone and iPad, install it before you start. The installed app and Safari keep separate data, and Safari may
> erase a site's data after days without opening it. If you already started in Safari, save a backup there and open
> it in the installed app.

## Privacy and security

- **On the device only.** Data is stored in the browser's IndexedDB. Nothing is sent anywhere, and there is no server
  that could hold it. The app asks the browser to keep it even when space runs low, and **More** shows whether the
  browser agreed.
- **Encrypted backups.** A backup can be locked with a password: it's encrypted on the device (AES-GCM, with a key
  from PBKDF2-SHA256 at 600,000 iterations, the
  [OWASP recommendation](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html)), so a copy
  left in email or the cloud can't be read. Without the password nobody can open it, the author included.
- **Content Security Policy.** Only the app's own files may load. No connections to other sites, no inline code, and
  no other site may show the app inside a frame. Even a crafted backup file can't send data out or run code.
- **Trusted Types.** The browser only lets HTML into the page through one function of the app, which refuses any tag
  that can run code. Data always goes in escaped, and any other way of injecting HTML is blocked by the browser.
- **Durable saves.** Each save is written to disk before it counts as done (IndexedDB with `durability: "strict"`), so
  a power cut right after saving loses nothing.
- **No dependencies.** No npm packages, frameworks or third-party scripts, so there's no supply chain to compromise.
- **What the host sees.** Like any website, the server that delivers the files sees the visitor's IP address. It never
  sees anything typed into the app. The host, Cloudflare, only shows the maintainer totals (requests, visitors,
  countries).

The full [privacy policy and terms of use](https://go.finanxe.app/legal/#en) are in the app, under **More**
([source](legal/index.html)).

## Development

No build step and no dependencies: plain HTML, CSS and JavaScript.

```bash
git clone https://github.com/finanxe/app.git finanxe
cd finanxe
git config core.hooksPath .githooks   # once: turns on automatic versioning (see Versioning)
python3 -m http.server 8770 --bind 127.0.0.1
# open http://127.0.0.1:8770 (localhost allows the service worker and Web Crypto without HTTPS)
```

To also get the production response headers (CSP, Trusted Types and the rest of [`_headers`](_headers)), serve it with
Wrangler, Cloudflare's CLI (it needs a recent Node.js):

```bash
npx wrangler dev --port 8770
```

### Project structure

| File | What it is |
|---|---|
| `index.html` | The page shell and its security policy. |
| `legal/index.html` | Privacy policy and terms of use, in Spanish, English (`legal/#en`) and Portuguese (`legal/#pt`). |
| `check.js` | Runs first, in old JavaScript: shows a message on browsers that can't run the app. |
| `i18n.js` | Languages: the English and Portuguese dictionaries and helpers. Loaded before `app.js`. |
| `app.js` | The whole app: data, views, rules. |
| `app.css` | Styles. |
| `sw.js` | Service worker: offline use and updates. |
| `manifest.webmanifest`, icons | What's needed to install it as an app. |
| `screenshots/` | Images the install prompt shows on Android. Made with the made-up sample data. |
| `_headers` | Response headers on the server: the security policy, plus what only works as a header. |
| `wrangler.jsonc`, `.assetsignore` | Hosting on Cloudflare Workers (static files only), and which files are not published. |
| `docs/data-format.md` | The data and backup format, and the rules behind the numbers. |
| `docs/badges/` | The READMEs' badges, as SVG files in the repository (no outside services); `make.py` makes them, in Spanish and in `en/`. |
| `tests/` | A sample backup with made-up data, its expected results, and the check that compares them. |
| `.githooks/pre-commit` | Writes the new version into `app.js` and `sw.js` on every commit that changes the app. |
| `package.json`, `eslint.config.mjs`, `.nvmrc` | Development tools: test commands, ESLint rules and the Node.js version. Not published. |
| `.github/workflows/check.yml` | Runs the linter and the tests in GitHub Actions. |
| `LICENSE` | The GNU Affero General Public License, version 3. |

### Tests

```bash
npm test          # the three checks; nothing to install
npm ci            # once, only for the linter
npm run lint      # ESLint: common mistakes, and syntax the supported browsers don't understand
```

`package.json` only has development tools: the published app has no dependencies. GitHub Actions runs the linter and the
tests on every pull request and every push to `main` ([`check.yml`](.github/workflows/check.yml)); it publishes nothing.

`tests/check-sample.mjs` opens `tests/sample-backup.json` (made-up data) with the app's own code, on a fixed date, and checks the numbers
against `tests/sample-expected.json`: active bills, suggested amounts, income, savings goals, loans and transfers.
No browser or dependencies needed. Any app that reads Finanxe backups can run the same check against the same files.

`tests/check-storage.mjs` checks saving against a simulated database that fails on purpose: a canceled save doesn't block
the next ones, a read error isn't taken for an empty app, and two windows don't erase each other's changes.

`tests/check-app.mjs` checks a new day with the app open, the suggested savings and the format of each country, the Excel formulas, and
backups that are damaged or from a newer version, and that every field has a name for screen readers.

### Translations

On-screen texts are written in Spanish inside `app.js`, each one as `` T`…` ``. In Spanish they show as is; in English
and Portuguese they're looked up in the `EN` and `PT` dictionaries in `i18n.js`, where `{0}`, `{1}`… stand for the `${…}` values in order. A
missing translation falls back to Spanish and is listed in `T_MISSING` (check it in the browser console). Texts typed
by the person are never translated. The only exception is `check.js`, which carries its own texts because it must
work where `i18n.js` can't run.

To add a text: write it as `` T`…` `` in `app.js` and add its translation to `EN` and `PT`. `tests/check-app.mjs` fails if
one is missing.

## Deployment

The app is served by [Cloudflare Workers static assets](https://developers.cloudflare.com/workers/static-assets/)
at `go.finanxe.app`: files only, no server code. Every push to `main` is deployed automatically by Workers Builds,
using [`wrangler.jsonc`](wrangler.jsonc). [`.assetsignore`](.assetsignore) keeps this README, `docs/`, `tests/` and
the repository files from being published.

Each deploy carries a new version (see [Versioning](#versioning)). Its number is also the name of the service
worker's cache, so installed apps pick up the new version the next time they open online.

## Versioning

Finanxe uses [calendar versioning](https://calver.org/), `YEAR.MONTH.DAY.N`: `2026.12.20.3` is the third version of
20 December 2026. The app has no programming interface for others to depend on, so a number that says how recent it
is helps more than one that says what "breaks". The backup format has its own number (`format` in
[docs/data-format.md](docs/data-format.md)), and that is what keeps old backups working.

The version is written by [`.githooks/pre-commit`](.githooks/pre-commit) on every commit that changes the app, into
`app.js` (shown in **More**) and `sw.js` (the offline cache's name). Docs and tests don't change it. Nothing to do by
hand, once `git config core.hooksPath .githooks` is set in the clone.

Not every version is a release. When there's something worth telling (a new feature, an important fix), publish a
[release](https://github.com/finanxe/app/releases) tagged with the deployed version, without a "v":

```sh
gh release create 2026.12.20.4 --target <commit> --title "Finanxe 2026.12.20.4" --notes-file notes.md
```

## Data format

Backups are a JSON file. Its fields, how older backups are converted, and the rules behind each number (due dates,
goals, loans, transfers) are in [docs/data-format.md](docs/data-format.md).

## Contributing

Bug reports and suggestions are welcome in [GitHub Issues](https://github.com/finanxe/app/issues). Please never
attach a real backup or screenshots with real amounts: use the made-up sample in `tests/sample-backup.json`.

Before opening a pull request, run the checks and the linter (see [Tests](#tests)) and add the English and Portuguese text of any new on-screen text
to `i18n.js`. Contributions are accepted under the project's license (AGPL-3.0-or-later).

## Supporting Finanxe

Finanxe is free and has no ads. If it helps you, you can support it with any amount through
[Mercado Pago](https://link.mercadopago.cl/finanxe) (also under **More → Support Finanxe** in the app). It's optional and changes nothing in
the app; the app itself never contacts Mercado Pago.

## Reporting a security issue

Please don't open a public issue for a security problem. Report it privately through
[GitHub's private vulnerability reporting](https://github.com/finanxe/app/security/advisories/new) instead.
The site says the same in [`/.well-known/security.txt`](https://go.finanxe.app/.well-known/security.txt)
([RFC 9116](https://www.rfc-editor.org/rfc/rfc9116)); its `Expires` date must be renewed before it passes, once a year.

## License

Copyright (C) 2026 Marcos Bucarey. Finanxe is free software under the
[GNU Affero General Public License v3.0 or later](LICENSE) (AGPL-3.0-or-later): you may use, study, share and modify
it. If you publish a modified version, including as a website, you must offer its users the source code of that
version under the same license.

**Trademark.** The license covers the code, not the name. "Finanxe" and its logo identify this project: a modified
version must use a different name and logo, so people can tell it apart from the original (AGPL-3.0, section 7e).
Saying that your version is based on Finanxe is fine.
