// Checks rules the sample doesn't cover, with the app's own code: a new day with the app open, the suggested savings in each
// currency, the Excel formulas and untrusted backups. No browser, no dependencies: node tests/check-app.mjs   (Node 18+)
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
  const step = (c, dec, inc) => run(`D = emptyData(); D.currency = "${c}"; D.decimals = ${dec}; savingsStep(${inc})`);
  is([0, 300000, 900000, 2000000].map(inc => step("CLP", 0, inc)), [10000, 5000, 10000, 20000], "CLP");
  is([step("EUR", 0, 2000), step("EUR", 2, 200000), step("EUR", 0, 0)], [20, 2000, 25], "EUR");
  for (const c of run("Object.keys(CURRENCIES)")) for (const dec of [0, 2]) {
    const ex = run(`CURRENCIES.${c}.ex`) * (dec ? 100 : 1), s = step(c, dec, ex);
    if (!(s > 0 && s <= ex * 0.02)) throw new Error(`${c} with ${dec} decimals: ${s} for an income of ${ex}`);
  }
});
await check("Excel: bills with the same name share a row, and its formula gives the value it carries", () => {
  run(`D = emptyData(); D.currency = "EUR"; D.decimals = 0;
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
  run(`D.currency = "CLP"; buildExcel()`);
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
    for (const v of ["month", "summary", "loans", "more"]) go(v);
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
console.log(failed ? `\n${failed} check(s) failed` : "\nall checks passed");
process.exit(failed ? 1 : 0);
