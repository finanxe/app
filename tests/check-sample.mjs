// Opens tests/sample-backup.json with the app's own code and checks the numbers against tests/sample-expected.json.
// No browser and no dependencies: node tests/check-sample.mjs   (Node 18+)
import fs from "node:fs";
import vm from "node:vm";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url)), root = path.join(here, "..");
const sample = JSON.parse(fs.readFileSync(path.join(here, "sample-backup.json"), "utf8"));
const want = JSON.parse(fs.readFileSync(path.join(here, "sample-expected.json"), "utf8"));

// A page that accepts anything: the app draws its screens into it, the test never looks.
const any = () => new Proxy(function () {}, {
  get: (t, k) => k === Symbol.iterator ? function* () {} : k === Symbol.toPrimitive ? () => "" : k === "then" ? undefined : any(),
  set: () => true, apply: () => any(),
});
const page = { querySelector: () => any(), querySelectorAll: () => [], addEventListener() {}, createElement: () => any(),
  documentElement: any(), body: any() };
// "Today" is fixed in the middle of the sample's month, so the result never depends on when the test runs.
const FIXED = Date.parse(`${want.ym}-15T12:00:00`);
class FixedDate extends Date { constructor(...a) { super(...(a.length ? a : [FIXED])); } static now() { return FIXED; } }
const store = {};
const ctx = vm.createContext({
  document: page, window: {}, navigator: { language: "es-CL" }, location: { protocol: "file:" }, Date: FixedDate,
  localStorage: { getItem: k => store[k] ?? null, setItem: (k, v) => { store[k] = String(v); }, removeItem: k => { delete store[k]; } },
  setTimeout, clearTimeout, setInterval: () => 0, console, Intl, URL, Blob: class {}, File: class {},
  addEventListener() {}, matchMedia: () => ({ matches: false }),
});
for (const f of ["i18n.js", "app.js"]) vm.runInContext(fs.readFileSync(path.join(root, f), "utf8"), ctx, { filename: f });
await new Promise(r => setTimeout(r, 50));  // let the app's start-up finish (it finds no data)

vm.runInContext(`D = normalizeData(${JSON.stringify(sample)})`, ctx);
const ym = want.ym, run = x => vm.runInContext(x, ctx);
const got = {
  active_accounts: run(`activeAccounts("${ym}").map(a => a.id).sort((a, b) => a - b)`),
  parts: run(`Object.fromEntries(activeAccounts("${ym}").map(a => [a.id, bucketOf(a)]))`),
  suggested: run(`Object.fromEntries(activeAccounts("${ym}").map(a => [a.id, suggested(a, "${ym}") || 0]))`),
  income: run(`incomeFor("${ym}").amount`),
  goals: run(`Object.fromEntries(D.accounts.filter(a => a.goal_total).map(a => { const g = goalStatus(a, "${ym}");
    return [a.id, { saved: g.saved, need: g.need, done: g.done, late: g.late }]; }))`),
  loans: run(`Object.fromEntries(D.purchases.map(c => { const s = loanStatus(c, "${ym}");
    return [c.id, { paid: s.paid_sum, balance: s.balance, overdue: s.overdue, due_now: s.due_now,
      status: { this_month: "due", up_to_date: "current" }[s.status] || s.status,
      this_month: s.month_installment, next: s.next_installment }]; }))`),
  transfers: run(`(() => { const t = transfersFor("${ym}"); return { source_bank: t.source.id,
    to: Object.fromEntries(t.a.map(x => [x.b.id, x.tr ? { due: x.due, done: true, amount: x.tr.amount } : { due: x.due, done: false }])) }; })()`),
};

let failed = 0;
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
for (const k of Object.keys(got)) {
  const a = JSON.parse(JSON.stringify(got[k])), b = want[k];
  if (same(a, b)) console.log(`ok    ${k}`);
  else { failed++; console.log(`FAIL  ${k}\n      expected ${JSON.stringify(b)}\n      got      ${JSON.stringify(a)}`); }
}
console.log(failed ? `\n${failed} check(s) failed` : "\nall checks passed");
process.exit(failed ? 1 : 0);
