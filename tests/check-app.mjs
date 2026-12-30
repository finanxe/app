// Checks rules the sample doesn't cover, with the app's own code: a new day with the app open, the suggested savings in each
// currency, the Excel formulas, untrusted backups, translations and the first guess of language and country. No browser, no dependencies: node tests/check-app.mjs   (Node 18+)
import fs from "node:fs";
import vm from "node:vm";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url)), root = path.join(here, "..");
const any = () => new Proxy(function () {}, {
  get: (t, k) => k === Symbol.iterator ? function* () {} : k === Symbol.toPrimitive ? () => "" : k === "then" ? undefined : any(),
  set: () => true, apply: () => any(),
});
let clock = Date.parse("2026-12-31T23:50:00"), sheetOpen = false;
class TestDate extends Date { constructor(...a) { super(...(a.length ? a : [clock])); } static now() { return clock; } }
const heard = {}, fileInput = {}, local = { "fx-lang": "es" };
const page = { querySelector: s => s === "#filein" ? fileInput : s.startsWith("dialog") ? (sheetOpen ? any() : null) : any(), querySelectorAll: () => [],
  addEventListener: (k, f) => { heard[k] = f; }, createElement: () => any(), documentElement: any(), body: any(), hidden: false };
const ctx = vm.createContext({
  document: page, window: {}, navigator: { language: "es-CL" }, location: { protocol: "file:" }, Date: TestDate, confirm: () => true,
  localStorage: { getItem: k => local[k] ?? null, setItem: (k, v) => { local[k] = String(v); }, removeItem: k => { delete local[k]; } },
  indexedDB: { open() { throw new Error("not here"); } }, setTimeout, clearTimeout, setInterval: () => 0, console, Intl, URL, Blob: class {}, File: class {},
  addEventListener() {}, matchMedia: () => ({ matches: false }), scrollTo() {},
});
local.finanxe = "null";  // no IndexedDB here: the app keeps its data in localStorage
for (const f of ["i18n.js", "xlsx.js", "app.js"]) vm.runInContext(fs.readFileSync(path.join(root, f), "utf8"), ctx, { filename: f });
const run = x => vm.runInContext(x, ctx);
run("var said = []; toast = m => said.push(m)");
await new Promise(r => setTimeout(r, 50));

let failed = 0;
async function check(name, work) {
  try { await work(); console.log(`ok    ${name}`); }
  catch (e) { failed++; console.log(`FAIL  ${name}\n      ${e.message}`); }
}
const is = (got, want, what) => { if (JSON.stringify(got) !== JSON.stringify(want)) throw new Error(`${what}: expected ${JSON.stringify(want)}, got ${JSON.stringify(got)}`); };
const open = async data => { run("said.length = 0"); await fileInput.onchange({ target: { files: [{ text: async () => JSON.stringify(data) }] } }); return run("said.at(-1)"); };

await check("a new day with the app open: the current month moves on", () => {
  run(`D = emptyData(); state.ym = thisYm; render()`);
  is(run("[state.ym, todayISO]"), ["2026-12", "2026-12-31"], "before");
  clock = Date.parse("2027-01-01T08:00:00");
  sheetOpen = true; heard.visibilitychange();
  is(run("state.ym"), "2026-12", "with a window open, the month on screen");
  sheetOpen = false; heard.visibilitychange();
  is(run("[state.ym, todayISO]"), ["2027-01", "2027-01-01"], "after");
});
await check("a new month doesn't move someone looking at another month", () => {
  run(`state.ym = "2026-10"; render()`);
  clock = Date.parse("2027-02-03T08:00:00");
  heard.visibilitychange();
  is(run("[state.ym, thisYm]"), ["2026-10", "2027-02"], "months");
});
await check("suggested savings: Chilean pesos as always, and sensible in every currency", () => {
  const step = (c, dec, inc) => run(`D = emptyData(); D.country = "${c}"; D.decimals = ${dec}; savingsStep(${inc})`);
  is([0, 300000, 900000, 2000000].map(inc => step("CL", 0, inc)), [10000, 5000, 10000, 20000], "CLP");
  is([step("ES", 0, 2000), step("ES", 2, 200000), step("ES", 0, 0)], [20, 2000, 25], "EUR");
  for (const c of run(`[...Object.keys(COUNTRIES), "other"]`)) for (const dec of [0, 2]) {
    const ex = run(`CURRENCIES[(COUNTRIES.${c} || OTHER)[0]].ex`) * (dec ? 100 : 1), s = step(c, dec, ex);
    if (!(s > 0 && s <= ex * 0.02)) throw new Error(`${c} with ${dec} decimals: ${s} for an income of ${ex}`);
  }
});
await check("Excel: bills with the same name share a row, and its formula gives the value it carries", () => {
  run(`D = emptyData(); D.country = "ES"; D.decimals = 0;
    for (const [m, v, cat] of [["2026-01", 1000, "Otros gastos"], ["2026-03", 5000, "Otros gastos"], ["2026-03", 7000, "Otros gastos"], ["2026-03", 300, "Casa"]]) {
      const a = newAccount({ name: "Regalo", cat, from_ym: m }); a.end_ym = m; a.one_off = 1;
      D.payments.push({ account_id: a.id, ym: m, amount: v, paid: 1, note: "", extra: 0, extra_note: "" }); }
    var book; XlsxBook.prototype.blob = function () { book = this; }; buildExcel()`);
  const cell = (s, r, c) => run(`book.sheets.find(x => x.name === "${s}").cells.get("${r},${c}")?.value`);
  const rows = [5, 6].map(r => ({ name: cell("2026", r, 2), march: cell("2026", r, 5) }));
  is(rows.map(x => x.name), ["Regalo", "Regalo"], "rows");
  is(cell("2026", 7, 2), "Pagos", "next row");
  is(rows.map(x => x.march.v), [300, 12000], "March");
  is(rows.map(x => /Movements\[Categoría\],"(.*)"\)$/.exec(x.march.f)?.[1]), ["Casa", "Otros gastos"], "category asked for");
  is(run(`book.sheets[0].charts[0].valNum`), '#,##0 "€"', "chart axis");
  run(`D.country = "CL"; buildExcel()`);
  is(run(`book.sheets[0].charts[0].valNum`), '"$"#,##0', "chart axis in Chilean pesos");
});
const backup = { app: "finanxe", format: 2, accounts: [{ id: 1, name: "Luz", start_ym: "2026-01", bank_id: 9 }, { id: 1, name: "Agua", start_ym: "2026-01" }],
  payments: [{ account_id: 1, ym: "2026-12", amount: 100 }, { account_id: 77, ym: "2026-12", amount: 900 }],
  repayments: [{ id: 1, purchase_id: 5, date: "2026-12-01", amount: 10 }], transfers: [{ ym: "2026-12", bank_id: 9, amount: 1 }],
  withdrawals: [{ id: 1, account_id: 77, date: "2026-12-01", amount: 5 }] };
await check("a backup with loose records opens without them, says so, and every screen works", async () => {
  is(await open(backup), "Copia abierta. Registros dañados que no se cargaron: 4", "message");
  is(run("[D.accounts.map(a => [a.id, a.bank_id]), D.payments.length, D.repayments.length, D.transfers.length, D.withdrawals.length]"), [[[1, null], [2, null]], 1, 0, 0, 0], "data");
  run(`state.ym = "2026-12"; for (const v of ["month", "summary", "loans", "more"]) go(v)`);
});
await check("a backup from a newer version is refused and changes nothing", async () => {
  const before = run("JSON.stringify(D)");
  is((await open({ ...backup, format: 3 })).startsWith("Esta copia es de una versión más nueva"), true, "message");
  is(run("JSON.stringify(D)") === before, true, "same data");
});
await check("the sample opens whole", async () => is(await open(JSON.parse(fs.readFileSync(path.join(here, "sample-backup.json"), "utf8"))), "Copia abierta ✓", "message"));
await check("every field has a name for screen readers, and what can be pressed is a real button", () => {
  run(`var drawn = []; TT.createHTML = h => { drawn.push(h); return h; };
    D.banks = [{ id: 1, name: "Uno", is_main: 1, sort: 1 }, { id: 2, name: "Dos", sort: 2 }]; D.halves = 1; D.budget.on = true; state.installSeen = true;
    const saving_ = newAccount({ name: "Viaje", is_savings: true });
    for (const v of ["month", "summary", "loans", "more"]) go(v); state.sumView = "year"; go("summary"); state.sumView = "month";
    accountForm(); accountForm(D.accounts[0]); bankForm(); loanForm(); repaymentForm(D.purchases[0].id); oneOffForm(thisYm); withdrawalForm(saving_);
    sheetTemplate(); addPrevMonth(); saveBackup(); askPassword({});
    const kept = D; D = null; for (state.step = 1; state.step < 4; state.step++) render(); D = kept;`);
  const drawn = run("drawn"), bad = [];
  for (const h of drawn) {
    for (const [tag] of h.matchAll(/<(?:input|select)\b[^>]*>/g)) {
      const id = /\bid="([^"]+)"/.exec(tag)?.[1];
      if (!/aria-label="[^"]+"/.test(tag) && !(id && h.includes(`<label for="${id}">`))) bad.push(tag);
    }
    for (const [, ids] of h.matchAll(/aria-(?:labelledby|describedby)="([^"]+)"/g)) if (!h.includes(`id="${ids}"`)) bad.push(`missing #${ids}`);
    for (const [tag] of h.matchAll(/<(?!button)\w+[^>]*role="button"[^>]*>/g)) bad.push(tag);
  }
  if (drawn.length < 15) throw new Error(`only ${drawn.length} screens drawn`);
  is(bad, [], "without a name");
});
await check("what's left counts the bills still to enter, and says so", () => {
  run(`var html = {}, kept$ = setHtml; setHtml = (el, h) => { html.last = h; if (h.includes('class="summary"')) html.sum = h; if (h.includes("monthnav")) html.month = h; };
    D = { ...emptyData(), ...formatOf("CL") }; state.ym = thisYm; const last_ = ymAdd(thisYm, -1);
    for (const [n, v] of [["Luz", 30000], ["Agua", 20000]]) { const a = newAccount({ name: n, from_ym: last_ }); D.payments.push({ account_id: a.id, ym: last_, amount: v, paid: 1 }); }
    const s_ = newAccount({ name: "Viaje", is_savings: true, goal: 10000, from_ym: last_ });
    D.income = [{ ym: last_, amount: 100000 }]; go("month")`);
  const left = () => run(`html.sum.split('class="sbox"').at(-1).replace(/<[^>]+>/g, "|").match(/Te qued[^|]*|~?-?\\$[\\d.]+|(sin contar|contando|gast)[^|]*/g).slice(0, 3)`);
  is(left(), ["Te quedarían", "~$40.000", "contando lo que falta por anotar"], "nothing entered");
  run(`setPay(1, thisYm, { amount: 35000, paid: 1 }); setPay(2, thisYm, { amount: 0, paid: 0 }); setPay(3, thisYm, { amount: 10000, paid: 1 }); render()`);
  is(left().slice(0, 2), ["Te queda", "$55.000"], "all entered, one doesn't apply");
  run(`newAccount({ name: "Gas" }); render()`);
  is(left(), ["Te queda", "$55.000", "sin contar lo que falta por anotar"], "a bill with no suggestion");
});
await check("bills to pay go first, and one just paid doesn't move until the next visit", () => {
  const order = () => run(`[...html.month.matchAll(/<h3 class="group">([^<]+)|class="bill [^>]*data-a="(\\d+)"/g)].map(m => m[1] || +m[2]).join()`);
  run(`D.payments = D.payments.filter(p => p.ym !== thisYm); setPay(1, thisYm, { amount: 35000, paid: 1 }); go("month")`);
  is(order(), "Por pagar,2,4,Pagadas,1,3", "on arriving");
  run(`setPay(2, thisYm, { amount: 20000, paid: 1 }); render()`);
  is(order(), "Por pagar,2,4,Pagadas,1,3", "just paid");
  is(run(`[1, 2, 3].map(n => new RegExp('class="bill [^"]*row[^"]*" data-a="' + n + '"').test(html.month))`), [true, false, false], "in one row: only what was paid on arriving");
  run(`go("month")`);
  is(order(), "Por pagar,4,Pagadas,1,2,3", "next visit");
  run("setHtml = kept$");
});
await check("summary: no changes under 1%, red only when clearly over the rule", () => {
  run(`var kept$ = setHtml, got = {}; setHtml = (el, h) => { if (h.includes("class=\\"cmp")) got.sum = h; if (h.includes("bk-bar")) got.rule = h; };
    D = { ...emptyData(), ...formatOf("CL") }; state.ym = thisYm; var p_ = ymAdd(thisYm, -1);
    for (const [n, a, b] of [["Arriendo", 50000, 50100], ["Luz", 10000, 12000]]) { const c = newAccount({ name: n, from_ym: ymAdd(p_, -1) }); D.payments.push({ account_id: c.id, ym: p_, amount: a, paid: 1 }, { account_id: c.id, ym: thisYm, amount: b, paid: 1 }); }
    go("summary")`);
  is(run(`got.sum.includes("→ <b>$12.000</b>") + " " + got.sum.includes("→ <b>$50.100</b>")`), "true false", "changes shown");
  run(`D.budget = { on: 1, need: 50, want: 30, save: 20 }`);
  is(run(`[50, 51, 55, 56].map(p => budgetRow("need", p, 100).match(/span class="(\\w*)">/)[1])`), ["down", "", "", "up"], "colours");
  is(run(`[19, 20].map(p => budgetRow("save", p, 100).match(/span class="(\\w*)">/)[1])`), ["", "down"], "savings");
  run("setHtml = kept$");
});
await check("categories: general when none is chosen, never twice, and nobody's rule changes by itself", () => {
  run(`D = { ...emptyData(), ...formatOf("CL") }; const old_ = catId("Personal"); D.categories[0].bucket = "want"; D.budget = { on: 1, need: 50, want: 30, save: 20 };
    newAccount({ name: "Remedios", cat: "Personal" }); newAccount({ name: "Algo" }); newAccount({ name: "Isapre", cat: "Salud" }); newAccount({ name: "Jardín", cat: "Piano" });`);
  is(run(`D.accounts.map(a => catOfAccount(a).name + ":" + bucketOf(a))`), ["Personal:want", "General:none", "Salud:need", "Piano:none"], "category and part");
  // order in the month: by hand with a date, automatic by date, no date by category; paid ones by category
  is(run(`(() => { const keep = D, mk = (id, category_id, due_day, autopay) => ({ id, name: "b" + id, category_id, due_day, autopay, start_ym: thisYm, sort: id });
    D = normalizeData({ categories: [{ id: 1, name: "A", sort: 2 }, { id: 2, name: "B", sort: 1 }], accounts: [mk(1, 1), mk(2, 2), mk(3, 1), mk(4, 1, 28), mk(5, 2, 2), mk(6, 1, 20, 1), mk(7, 2, 10, 1), mk(8, 1, 3), mk(9, 2)] });
    const out = [billOrder(D.accounts, thisYm, new Set()), billOrder(D.accounts, thisYm, new Set(D.accounts.map(a => a.id)))].map(l => l.map(a => a.id).join()); D = keep; return out; })()`), ["5,8,4,7,6,2,9,1,3", "2,5,7,9,1,3,4,6,8"], "bills in order");
  is(run("catChoices()"), ["General", "Casa", "Comida", "Educación", "Mascotas", "Personal", "Piano", "Salud", "Seguros", "Servicios", "Suscripciones", "Tarjetas", "Transporte"], "offered");
  is(run(`D.accounts[0].bucket = "need"; const back_ = normalizeData(JSON.parse(JSON.stringify(D))); [bucketOf(D.accounts[0]), back_.accounts.map(a => a.bucket), normalizeData({ accounts: [{ id: 1, bucket: "<b>" }] }).accounts[0].bucket]`), ["need", ["need", null, null, null], null], "a bill's own part, kept in a copy");
  is(run(`(() => { const a = D.accounts[0], own = a.bucket, c = a.category_id, alone = D.accounts.filter(x => x.category_id === c).length === 1, html = budgetCard(); a.bucket = null; const plain = budgetCard(); a.bucket = own;
    return [alone, html.includes('data-ab="' + a.id + '"'), plain.includes('data-ab="' + a.id + '"')]; })()`), [true, true, false], "alone in its category with its own part: it can still be changed");
  is(run(`TEMPLATES.filter(t => catNames(t[2]).length === 1).map(t => t[2])`), [], "every template's category is a known one");
});
// The app opened on another device: its language and, on phones that don't say the country, its time zone.
function device(language, zone = "Etc/UTC", lang = null) {
  const kept = { finanxe: "null", ...(lang ? { "fx-lang": lang } : {}) };
  const Zoned = Object.create(Intl, { DateTimeFormat: { value: class extends Intl.DateTimeFormat { resolvedOptions() { return { ...super.resolvedOptions(), timeZone: zone }; } } } });
  const c = vm.createContext({ ...ctx, window: {}, navigator: { language }, Intl: Zoned, TextEncoder, prompt: () => null,
    localStorage: { getItem: k => kept[k] ?? null, setItem() {}, removeItem() {} } });
  for (const f of ["i18n.js", "xlsx.js", "demo.js", "app.js"]) vm.runInContext(fs.readFileSync(path.join(root, f), "utf8"), c, { filename: f });
  return x => vm.runInContext(x, c);
}
await check("English and Portuguese have the same texts, with the same values and tags", () => {
  const [en, pt] = run("[EN, PT]"), marks = s => (s.match(/\{\d+\}|<[^>]+>/g) || []).sort();
  is(Object.keys(pt).sort(), Object.keys(en).sort(), "texts");
  for (const [k, v] of [...Object.entries(en), ...Object.entries(pt)]) is([...new Set(marks(v))], [...new Set(marks(k))], k);
});
await check("no screen has a text without translation, in English and Portuguese", () => {
  for (const l of ["en", "pt"]) {
    const on = device("es-CL", undefined, l);
    on(`D = normalizeData(demoData(LANG, thisYm)); D.halves = 1; for (const v of ["month", "summary", "loans", "more"]) go(v); state.sumView = "year"; go("summary"); state.sumView = "month";
      categoryOrder(); accountForm(); accountForm(null, thisYm, true); accountForm(D.accounts[0]); accountForm(D.accounts[0], thisYm, true); accountForm(D.accounts[13]); bankForm(); loanForm(); repaymentForm(1); oneOffForm(thisYm); withdrawalForm(D.accounts[13]); sheetTemplate(); showNews();
      saveBackup(); askPassword({}); D.purchases.forEach(p => reminderText(loanStatus(p))); buildCsv(); buildExcel(); for (let i = 0; i < 4; i++) tour(i);
      D = null; for (state.step = 1; state.step < 4; state.step++) render();`);
    is(on("[LANG, [...T_MISSING]]"), [l, []], "missing");
  }
});
await check("the first guess of language and country, from the device", () => {
  const guess = (l, zone) => { const on = device(l, zone); return on("[LANG, guessCountry()]"); };
  is(["es-CL", "es-EC", "es-SV", "en-US", "en-GB", "en", "pt-BR", "pt-PT", "pt", "es-ES", "ca", "es", "fr-CA"].map(l => guess(l).join(" ")),
    ["es CL", "es EC", "es SV", "en US", "en other", "en US", "pt BR", "pt PT", "pt BR", "es ES", "en ES", "es CL", "en other"], "by language");
  is([["es-US", "America/Santiago"], ["es-419", "America/Guayaquil"], ["es-US", "America/New_York"], ["es-US", "America/Mexico_City"], ["es-CL", "America/Guayaquil"]].map(a => guess(...a)[1]),
    ["CL", "EC", "US", "MX", "CL"], "by time zone");
});
await check("each country writes amounts and dates its way, in any language, and what is written is read back", () => {
  const show = (l, c) => device("es-CL", undefined, l)(`D = { ...emptyData(), ...formatOf("${c}"), decimals: 2 }; [money(123450), csvAmt(1250), xlMoney().split(";")[0], dateIn("2026-12-05")]`);
  for (const l of ["es", "en", "pt"]) {
    is(show(l, "US"), ["$1,234.50", "12.50", '"$"#,##0.00', "12/05/2026"], "United States");
    is(show(l, "SV"), ["$1,234.50", "12.50", '"$"#,##0.00', "05/12/2026"], "El Salvador");
    is(show(l, "EC"), ["$1.234,50", "12,50", '"$"#,##0.00', "05/12/2026"], "Ecuador");
    is(show(l, "BR"), ["R$\u00a01.234,50", "12,50", '"R$" #,##0.00', "05/12/2026"], "Brazil");
    is(show(l, "CL"), ["$1.234,50", "12,50", '"$"#,##0.00', "05-12-2026"], "Chile");
  }
  for (const c of run(`[...Object.keys(COUNTRIES), "other"]`)) for (const dec of [0, 2]) for (const n of [5, 1200, 123450, 98765432]) {
    is(run(`D = { ...emptyData(), ...formatOf("${c}"), decimals: ${dec} }; parseAmt(money(${n}))`), n, `${c} ${run(`money(${n})`)}`);
  }
  is(run(`D = { ...emptyData(), ...formatOf("CL") }; [money(45000), money(-1250)]`), ["$45.000", "-$1.250"], "Chile as always");
});
await check("the person's own symbol, separators and decimals", () => {
  run(`D = { ...emptyData(), ...formatOf("PA") }; setFormat({ symbol: "$" })`);
  is(run("money(123450)"), "$\u00a01,234.50", "Panama with $");
  run(`setFormat(formatOf("other")); setFormat({ symbol: "Fr.", separators: " ," })`);
  is(run("[money(123450), parseAmt(money(1200)), D.currency]"), ["Fr.\u00a01\u00a0234,50", 1200, "XXX"], "another country");
  is(run(`["€", "kr", "<b>x", '"&;', "12", "B/.", "...", "R$ 5", "abcdefgh"].map(cleanSymbol)`), ["€", "kr", "bx", null, null, "B/.", null, "R$", "abcde"], "symbols");
  run(`setFormat({ symbol: "£", separators: ",." })`);
  is(run(`[money(123450), xlMoney().split(";")[0]]`), ["£1,234.50", '"£"#,##0.00'], "pounds");
  run(`D.income = [{ ym: "2026-01", amount: 123450 }]; setFormat({ decimals: 0 })`);
  is(run("D.income[0].amount"), 1235, "without decimals");
});
await check("the country of data from before there were countries, and of a damaged backup", () => {
  const read = (on, d) => on(`(x => [x.country, x.currency, x.decimals, x.symbol, x.separators])(normalizeData({ accounts: [], ...${JSON.stringify(d)} }))`);
  is([{}, { currency: "CLP" }, { currency: "PEN" }, { currency: "EUR", decimals: 0 }].map(d => read(run, d)),
    [["CL", "CLP", 0, null, null], ["CL", "CLP", 0, null, null], ["PE", "PEN", 2, null, null], ["ES", "EUR", 0, null, null]], "from the currency");
  is(read(device("pt-PT"), { currency: "EUR" })[0], "ES", "the euro, written as before on any device");
  const en = device("es-CL", undefined, "en");
  is(read(en, { currency: "CLP" }), ["CL", "CLP", 0, null, ",."], "Chilean pesos in English, as before");
  is(read(en, { country: "CL" }), ["CL", "CLP", 0, null, null], "Chile chosen in English");
  is(read(run, { country: "constructor", symbol: "<img>", separators: "xx" }), ["CL", "CLP", 0, "img", null], "damaged");
  is(read(run, { country: "other" }), ["other", "XXX", 2, "$", ",."], "another country");
});
await check("a spreadsheet filled in Portuguese comes back whole", () => {
  const on = device("pt-BR");
  is(on(`D = emptyData(); D.country = "BR"; D.decimals = 2; MONTHS.map((m, i) => parseYmHeader(m + " 2026")).join()`),
    Array.from({ length: 12 }, (_, i) => `2026-${String(i + 1).padStart(2, "0")}`).join(), "months");
  const plan = on(`planImport(parseCsv("Conta;Categoria;Março 2026\\nReceita do mês;(receita);5.000,00\\nReceita Federal;Casa;100,50\\nViagem;Poupança;200"))`);
  is(plan.income.map(i => i.amount), [500000], "income");
  is(plan.newAccounts.map(a => [a.name, a.cat, a.is_savings]), [["Receita Federal", "Casa", false], ["Viagem", "Poupança", true]], "bills");
});
await check("the default categories are the same in every language", () => {
  const on = device("pt-BR");
  is(on(`D = emptyData(); D.categories = [{ id: 1, name: "Savings", sort: 1 }]; [catId("Ahorro"), catId("Poupança"), catLocal("Tarjetas"), catLocal("Piano")]`), [1, 1, "Cartões", "Piano"], "names");
});
console.log(failed ? `\n${failed} check(s) failed` : "\nall checks passed");
process.exit(failed ? 1 : 0);
