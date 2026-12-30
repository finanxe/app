# Finanxe data format

How Finanxe stores its data and what a backup file (`finanxe-backup-YYYY-MM-DD.json`) contains.
Read it if you want to inspect a backup, write a tool that reads or creates one, or change the app.

- [Where the data lives](#where-the-data-lives)
- [The backup file](#the-backup-file)
- [Tables](#tables)
- [Rules](#rules)
- [Validation](#validation)
- [Older formats](#older-formats)

## Where the data lives

Everything is in the browser's IndexedDB on the device: database `finanxe`, store `kv`, one JSON document.
Nothing is ever sent to a server. "More → Save backup" writes that same document as a `.json` file, and
"Open a backup" replaces the device's data with one. The device also keeps its language choice in
`localStorage` (`fx-lang`).

## The backup file

One JSON object, current format **2**. Names in the data are in English; texts typed by the person
(bill names, categories, notes) are kept exactly as written, in any language.

```json
{
  "app": "finanxe",
  "format": 2,
  "owner_name": "Carmen",
  "lang": "es",
  "created_at": "2026-10-01T12:00:00.000Z",
  "modified_at": "2026-12-17T21:05:00.000Z",
  "last_backup": "2026-12-01T09:00:00.000Z",
  "exported_at": "2026-12-17T21:06:00.000Z",
  "due_next": 0,
  "halves": 0,
  "country": "CL",
  "currency": "CLP",
  "decimals": 0,
  "symbol": null,
  "separators": null,
  "review_done": "2026-12",
  "budget": { "on": true, "need": 50, "want": 30, "save": 20 },
  "categories": [], "accounts": [], "payments": [], "income": [],
  "purchases": [], "repayments": [], "banks": [], "transfers": [], "withdrawals": []
}
```

| Field | Type | Meaning |
|---|---|---|
| `app` | `"finanxe"` | Marks the file as a Finanxe backup. |
| `format` | integer | Data format version (2). |
| `owner_name` | string | Optional name shown in the header. |
| `lang` | `"es"` / `"en"` / `"pt"` / `null` | Screen language last used with this data. |
| `created_at`, `modified_at`, `last_backup`, `exported_at` | ISO date-time or `null` | Housekeeping. `last_backup` drives the 30-day backup reminder. |
| `due_next` | 0 / 1 | "When you pay": 1 = a month's bills are paid at month end or early next month (see [Due dates](#due-dates)). |
| `country` | ISO 3166-1 alpha-2 code / `"other"` | How amounts and dates are written, and the usual decimals. The Spanish-speaking countries, Brazil, the United States and the euro countries; `"other"` = any other one. Missing or unknown = taken from `currency` (Spain for the euro, the United States for the dollar), so the amounts look as they did before this field existed. |
| `currency` | ISO 4217 code | The country's currency; it follows `country` (`XXX`, "no currency", with `"other"`). Kept so earlier versions can read the data. Missing or unknown, with no `country` = `CLP`. |
| `symbol` | string / `null` | The person's own symbol, up to 5 characters. `null` = the country's. Always set with `"other"`. |
| `separators` | `".,"` / `",."` / `" ,"` / `null` | The person's own thousands and decimal marks, in that order. `null` = the country's. Always set with `"other"`. |
| `decimals` | 0 / 2 | Whether amounts have decimals (cents). Missing = the currency's default (0 for `ARS`, `CLP`, `COP`, `CRC`, `PYG`, `UYU`; 2 for the rest). Changing the country or the decimals in More doesn't convert: each amount keeps its figure, so the stored numbers are multiplied by 100 when decimals are added, and divided by 100 and rounded when they're removed. |
| `halves` | 0 / 1 | 1 = the income comes twice a month (quincenas): it's entered as two payments, and the month's income is their sum. Missing = 0. |
| `review_done` | `YYYY-MM` or `null` | Last month whose "How it went" card was closed. |
| `budget` | object | The 50/30/20 rule: `on`, and the three percentages (they add up to 100). |

Months are always `YYYY-MM` strings, days `YYYY-MM-DD`. Amounts are whole numbers in the smallest unit in use:
whole units with `decimals = 0` (`45000` = $45.000), cents with `decimals = 2` (`1250` = 12,50 €).

### Backup with a password

A locked backup wraps the same document, encrypted on the device with Web Crypto:

```json
{ "app": "finanxe", "format": 2, "exported_at": "2026-12-18T12:00:00.000Z",
  "encrypted": { "cipher": "AES-GCM", "kdf": "PBKDF2-SHA256", "iterations": 600000, "salt": "<base64, 16 bytes>", "iv": "<base64, 12 bytes>" },
  "data": "<base64: AES-GCM ciphertext and tag of the backup JSON, UTF-8>" }
```

The key is 256 bits, derived from the password with PBKDF2-SHA256 over `salt` and `iterations`. Salt and IV are new
for every backup. Opening checks `cipher`, `kdf` and that `iterations` is between 100,000 and 5,000,000 before
deriving anything (a crafted file can't make the device work for minutes); a wrong password fails the GCM tag check.
The decrypted document is then validated like any other backup. Only `exported_at` is readable without the password.

## Tables

### `categories`
| Field | Type | Meaning |
|---|---|---|
| `id` | integer | |
| `name` | string | As typed. The default ones are created in the screen language (`Casa`/`Home`, `Transporte`/`Transport`, `Personal`, `Tarjetas`/`Cards`, `Ahorro`/`Savings`, `Otros gastos`/`Other expenses`, `Bancos`/`Banks`, `General`, `Salud`/`Health`, `Educación`/`Education`, `Seguros`/`Insurance`; also in Portuguese) and are recognized in any language. A bill with no category chosen goes in `General`. |
| `sort` | integer | Display order, chosen by the person. In the month, bills without a due date and paid ones follow it. |
| `bucket` | `"need"` / `"want"` / `"save"` / `null` | Part of the 50/30/20 rule. |

### `accounts` (bills)
| Field | Type | Meaning |
|---|---|---|
| `id`, `name`, `category_id`, `sort`, `note` | | |
| `kind` | `"variable"` / `"fixed"` / `"automatic"` | `variable` suggests the previous amount. `fixed` suggests the last amount actually paid, even months back (a bank fee: the fee; no payments yet: `default_amount`), and in the current month that suggestion is written in by itself (unpaid, editable). Savings can be fixed too (a saving taken from the pay): they repeat the last amount saved. |
| `default_amount` | integer | Fixed amount, or the monthly goal for a savings account. |
| `start_ym`, `end_ym` | `YYYY-MM`, `YYYY-MM` or `null` | First and last month it applies. |
| `frequency` | `"monthly"` / `"yearly"` | |
| `yearly_month` | 1–12 or `null` | The month of a yearly bill. |
| `is_savings` | 0 / 1 | Savings are not counted as spending. |
| `bucket` | `"need"` / `"want"` / `null` | Its own part of the 50/30/20 rule. `null` or missing = its category's. Savings ignore it. |
| `goal_total`, `goal_ym`, `goal_base` | integer or `null`, `YYYY-MM` or `null`, integer | Savings goal: total, target month, amount already saved before. |
| `due_day` | 1–31 or `null` | Due day of the month. |
| `autopay` | 0 / 1 | Paid automatically: shows the date, never as overdue. |
| `for_next_month` | 0 / 1 | Bought now for next month (groceries at the end of the month): only a mark in the month, it doesn't move the amount. Missing = 0. |
| `bank_id` | integer or `null` | Bank it's paid from; `null` = the main bank. |
| `icon` | string | Key of a built-in icon: `house`, `building`, `light`, `water`, `gas`, `internet`, `tv`, `streaming`, `phone`, `groceries`, `cleaning`, `repairs`, `fuel`, `highway`, `bus`, `car`, `parking`, `bank`, `card`, `loan`, `insurance`, `taxes`, `savings`, `receipt`, `school`, `studies`, `health`, `medicine`, `gym`, `pet`, `baby`, `haircut`, `clothes`, `food`, `coffee`, `fun`, `travel`, `gift`, `donation`, `store`, `other`. An unknown key is read as `other`. |
| `one_off` | 0 / 1 | An "other expense" of a single month (`start_ym = end_ym`, amount in `payments.extra`). |

### `payments`
`{ account_id, ym, amount, paid, note, extra, extra_note }`: one row per bill and month. `paid` is 0 / 1;
`extra` is the part of the amount that won't repeat.

### `income`
`{ ym, amount, first }`: one row per month. A month without a row uses the previous month's amount. `amount` is
always the month's total; `first` (optional) is what came with the 1st payment when the income comes twice a
month (`halves = 1`), so the 2nd payment is `amount − first`.

### `purchases` and `repayments` (loans)
- `purchases`: `{ id, person, description, total, installments, first_month, note, created_at, account_id }`:
  something bought with your card for someone who pays you back in installments.
- `repayments`: `{ id, purchase_id, date, amount, note }`: each payment received.

### `banks` and `transfers`
- `banks`: `{ id, name, is_main, is_income, fee, fee_account_id, closed, note, sort }`. `fee` is the monthly fee,
  kept as the bill `fee_account_id`.
- `transfers`: `{ ym, bank_id, amount, done_on }`: a row means that month's transfer to that bank was made.

### `withdrawals`
- `{ id, account_id, date, amount, note }`: money taken out of a savings account on `date` (`YYYY-MM-DD`), `amount`
  positive, `note` why (may be empty). Added 2026-12-21 within format 2: a backup without the key has none.
  A withdrawal is not spending; what the money paid for is recorded as its own expense.

## Rules

### Months and bills
- A bill applies in month M when `start_ym <= M` and `end_ym` is empty or `>= M`; a yearly bill only in `yearly_month`.
- The records start at the earliest `start_ym`. Later months follow on their own; earlier months are added one at a time.
- Suggested amount: the goal's monthly need (savings with a goal), else for `fixed` the last amount paid in any earlier
  month (a bank fee: `default_amount`; with no payments, `default_amount`), else last month's
  amount (last year's for yearly bills). If last month was marked "doesn't apply" (amount 0), the last amount actually
  paid.

### Due dates
- With `due_day`, an unpaid bill is "due in N days" (N ≤ 5), "due tomorrow", "due today" or "overdue N days".
  Days past the end of the month fall on its last day.
- With `due_next = 1`, the due date of month M's bills falls in M + 1: M is never shown as overdue, and M + 1 lists
  what's still unpaid from M. Amounts are still recorded in M.

### Savings goals
- `saved` = `goal_base` + every payment to the account up to the month − its withdrawals dated up to the month.
- What's left at month M = `goal_total` − `goal_base` − payments before M + withdrawals dated up to M (M included:
  a withdrawal raises the need at once).
- Monthly need from month M = what's left ÷ months until `goal_ym` (M included), rounded up to the next 1,000.
  After `goal_ym`, the whole remainder.

### Month review
- In the current month, if the previous one has spending and `review_done` isn't the current month, a card compares
  spending and savings with the month before and offers a small raise of the monthly savings: 1% of the income, in round
  steps that depend on the currency (5,000 Chilean pesos, 5 euros).

### 50/30/20 rule
- Each category belongs to a part (`bucket`), and a bill may have its own, which wins; savings accounts always count as `save`. Shares are of the month's income;
  while bills are missing, suggested amounts are used (an estimate).

### Loans
- Installment k falls in `first_month + k − 1`; amount `total // installments`, the last one takes the rounding.
- Overdue = installments of earlier months − amount repaid.

### Banks
- The first bank is the main one. A bank's fee is kept as a bill named after the bank; changing the fee, renaming or
  closing the bank updates it.
- Monthly transfers go from the bank marked `is_income` (or the main one) to each other open bank: the sum of the bills
  paid from it that month (entered, or suggested with "~").

## Sample and expected results

`tests/sample-backup.json` is a complete backup with made-up data, and `tests/sample-expected.json` lists what an app
must compute from it for one month (worked out by hand, with the reasoning in `_why`). `tests/check-sample.mjs` runs
this app against them. Any other app that reads these backups should pass the same check.

`tests/example-two-years.json` is a bigger made-up backup (January 2025 to December 2026: 15 bills, one-off expenses, a
raise, a loan, months without savings, the current month half entered) for trying the app with plenty of data, such as
the Excel download. Open it with More → Open a backup, in a browser whose data you don't mind replacing.
`tests/make-example.py` builds it; its seed is fixed, so it always gives the same file. It is not part of the checks.

## Validation

A backup is a file anyone could edit, so opening one never trusts it: every field is converted to its type
(`normalizeData` in `app.js`). Wrong types, unknown values and malformed dates are dropped or replaced by a default,
and texts are cut to 500 characters. Payments, withdrawals, repayments and transfers whose bill, loan or bank isn't in the
file are left out, and a repeated `id` gets a new one. A file with a `format` newer than the app's isn't opened. Names are always shown escaped, so a backup can't inject markup into the page.

## Older formats

**Format 1** (until 2026-12-17) used Spanish names: `frecuencia: "mensual"/"anual"`, `mes_anual`, `ahorro`, `icono`
(keys such as `casa`), `unico`, `extra_nota`, `compras`, `abonos`, `formato`, `nombre`, `creado`, `modificado`,
`ultima_copia`, `exportado`, and in loans `descripcion`, `persona`, `cuotas`, `primer_mes`, `nota`, `compra_id`,
`fecha`, `monto`. The app converts them on its own (`migrateData`): stored data when it opens, and old backups
when they're restored. Backups with emoji icons are converted too (`migrateIcons`).
