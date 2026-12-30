// Finanxe · Copyright (C) 2026 Marcos Bucarey · SPDX-License-Identifier: AGPL-3.0-or-later (see LICENSE)
"use strict";
window.FX_STARTED = true;  // check.js: this file was understood by the browser
// Donations: a Mercado Pago payment link where the donor picks the amount. Empty = the card is not shown. Only a link:
// the app sends nothing to Mercado Pago.
const DONATE_URL = "https://link.mercadopago.cl/finanxe";
// The comments form, one per language, on its own site: only a link, so the app itself still talks to nobody else.
const FEEDBACK_URL = { es: "https://tally.so/r/yXxjLp", en: "https://tally.so/r/ArxAoo", pt: "https://tally.so/r/X5E8xe" };
const VERSION = "2026.12.30.5";  // written by .githooks/pre-commit: YEAR.MONTH.DAY.N (same as sw.js)
const MONTHS = MONTH_NAMES[LANG];  // i18n.js
const MONTHS3 = MONTHS.map(m => m.slice(0, 3));
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
// Trusted Types: the browser accepts HTML and script URLs only through this policy (CSP require-trusted-types-for).
// Screens are templates with every piece of data passed through esc(), so a "<" from data can never open a tag;
// the policy also refuses tags that can run code or load things, and the only script URL allowed is sw.js.
const TT = (() => {
  const rules = {
    createHTML: h => { if (/<\s*\/?\s*(script|iframe|frame|object|embed|base|meta|link)\b/i.test(h)) throw new TypeError("Finanxe: markup not allowed"); return h; },
    createScriptURL: u => { if (u !== "sw.js") throw new TypeError("Finanxe: script URL not allowed"); return u; },
  };
  return globalThis.trustedTypes?.createPolicy ? trustedTypes.createPolicy("finanxe", rules) : rules;
})();
// Drawing again removes the button that was just pressed. The focus goes to its replacement (or to the first button of the
// same row, if it's gone), so someone using the keyboard or a screen reader isn't sent back to the top of the page.
function setHtml(el, h) {
  const back = document.activeElement && el.contains(document.activeElement) ? focusPath(document.activeElement) : [];
  el.innerHTML = TT.createHTML(h);
  back.map(s => $(s, el)).find(Boolean)?.focus({ preventScroll: true });
}
function focusPath(el) {
  if (el.matches("input")) return [];  // it would bring back the on-screen keyboard
  if (el.id) return ["#" + el.id];
  const data = e => [...e.attributes].filter(a => a.name.startsWith("data-")).map(a => `[${a.name}="${CSS.escape(a.value)}"]`).join("");
  const kind = [...el.classList].find(c => c !== "on"), row = el.parentElement.closest("[data-a], [data-tb], [data-cb], .seg[id]");
  const own = el.localName + (kind ? "." + kind : "") + data(el), at = row ? (row.id ? "#" + row.id : data(row)) + " " : "";
  return row ? [at + own, at + "button"] : [own];
}
// Runs something that redraws the month without moving what the person is looking at: what's above may grow or shrink
// (the notice, the summary), so the page scrolls by the same amount. sel is found again after: it may be a new element.
function keepStill(sel, change) {
  const top = () => $(sel)?.getBoundingClientRect().top, before = top();
  change();
  const after = top();
  if (before != null && after != null && after !== before) scrollBy(0, after - before);
}
const press = (b, on) => { b.classList.toggle("on", on); b.setAttribute("aria-pressed", !!on); };  // a choice that stays marked
// ---- money and dates. Each amount is a whole number in the smallest unit in use: cents when the person uses decimals
// (D.decimals = 2), whole units otherwise (0). The person chooses a country (D.country), never a currency by name: the
// country gives the symbol, the separators, the usual decimals and how a date is written ($45.000 and 30-12-2026 in Chile,
// $1,234.50 in El Salvador, $1.234,50 in Ecuador), in any app language. D.symbol and D.separators are the person's own
// choice over it (null = the country's). "other" is any country not listed: there both are always set.
// The device's country, from its language (es-MX → MX). Many phones in Latin America are set to plain "es" or to the United
// States' Spanish, so then the time zone decides (its main city is enough for a first guess). It's read here, never sent.
const ZONE_REGION = { "America/Santiago": "CL", "America/Punta_Arenas": "CL", "America/Coyhaique": "CL", "Pacific/Easter": "CL",
  "America/Guayaquil": "EC", "Pacific/Galapagos": "EC", "America/El_Salvador": "SV", "America/Puerto_Rico": "PR", "America/Sao_Paulo": "BR",
  "America/Mexico_City": "MX", "America/Bogota": "CO", "America/Lima": "PE", "America/Argentina/Buenos_Aires": "AR", "America/Buenos_Aires": "AR",
  "America/Caracas": "VE", "America/La_Paz": "BO", "America/Asuncion": "PY", "America/Montevideo": "UY", "America/Guatemala": "GT",
  "America/Tegucigalpa": "HN", "America/Managua": "NI", "America/Costa_Rica": "CR", "America/Panama": "PA", "America/Santo_Domingo": "DO", "America/Havana": "CU" };
const REGION = (() => {
  const r = ((navigator.language || "").match(/-([a-z]{2})\b/i)?.[1] || "").toUpperCase();
  if (r && r !== "US") return r;
  try { return ZONE_REGION[new Intl.DateTimeFormat().resolvedOptions().timeZone] || r; } catch { return r; }
})();
// country: [currency, locale the browser knows its formats by]
const COUNTRIES = {
  AR: ["ARS", "es-AR"], BO: ["BOB", "es-BO"], BR: ["BRL", "pt-BR"], CL: ["CLP", "es-CL"], CO: ["COP", "es-CO"], CR: ["CRC", "es-CR"],
  CU: ["CUP", "es-CU"], DO: ["DOP", "es-DO"], EC: ["USD", "es-EC"], GT: ["GTQ", "es-GT"], HN: ["HNL", "es-HN"], MX: ["MXN", "es-MX"],
  NI: ["NIO", "es-NI"], PA: ["PAB", "es-PA"], PE: ["PEN", "es-PE"], PR: ["USD", "es-PR"], PY: ["PYG", "es-PY"], SV: ["USD", "es-SV"],
  US: ["USD", "en-US"], UY: ["UYU", "es-UY"], VE: ["VES", "es-VE"],
  AD: ["EUR", "ca-AD"], AT: ["EUR", "de-AT"], BE: ["EUR", "nl-BE"], BG: ["EUR", "bg-BG"], CY: ["EUR", "el-CY"], DE: ["EUR", "de-DE"],
  EE: ["EUR", "et-EE"], ES: ["EUR", "es-ES"], FI: ["EUR", "fi-FI"], FR: ["EUR", "fr-FR"], GR: ["EUR", "el-GR"], HR: ["EUR", "hr-HR"],
  IE: ["EUR", "en-IE"], IT: ["EUR", "it-IT"], LT: ["EUR", "lt-LT"], LU: ["EUR", "fr-LU"], LV: ["EUR", "lv-LV"], MT: ["EUR", "en-MT"],
  NL: ["EUR", "nl-NL"], PT: ["EUR", "pt-PT"], SI: ["EUR", "sl-SI"], SK: ["EUR", "sk-SK"],
};
const OTHER = ["XXX", "en-GB"];  // XXX is ISO's code for "no currency"; day/month/year, as in most of the world
const isCountry = c => Object.keys(COUNTRIES).includes(c);
// dec: the default (decimals used day to day there) · step: a monthly savings suggestion is rounded up to this many
// units · ex: a round example of a savings goal
const CURRENCIES = {
  ARS: { dec: 0, step: 100, ex: 1000000 }, BOB: { dec: 2, step: 1, ex: 5000 }, BRL: { dec: 2, step: 1, ex: 5000 },
  CLP: { dec: 0, step: 1000, ex: 600000 }, COP: { dec: 0, step: 1000, ex: 3000000 }, CRC: { dec: 0, step: 100, ex: 400000 },
  CUP: { dec: 2, step: 1, ex: 20000 }, DOP: { dec: 2, step: 1, ex: 40000 }, EUR: { dec: 2, step: 1, ex: 1500 },
  GTQ: { dec: 2, step: 1, ex: 6000 }, HNL: { dec: 2, step: 1, ex: 20000 }, MXN: { dec: 2, step: 1, ex: 15000 },
  NIO: { dec: 2, step: 1, ex: 25000 }, PAB: { dec: 2, step: 1, ex: 800 }, PEN: { dec: 2, step: 1, ex: 3000 },
  PYG: { dec: 0, step: 1000, ex: 5000000 }, USD: { dec: 2, step: 1, ex: 1000 }, UYU: { dec: 0, step: 10, ex: 30000 },
  VES: { dec: 2, step: 1, ex: 30000 }, XXX: { dec: 2, step: 1, ex: 1000 },
};
const SEPARATORS = [".,", ",.", " ,"];  // thousands, then decimals: 1.234,50 · 1,234.50 · 1 234,50
let pending = null;  // { country, decimals, symbol, separators } chosen in the welcome, before there is data
const prefs = () => D || pending || {};
const country = () => prefs().country === "other" || isCountry(prefs().country) ? prefs().country : "CL";
const place = () => COUNTRIES[country()] || OTHER;
const currency = () => place()[0];
const decimals = () => [0, 2].includes(prefs().decimals) ? prefs().decimals : CURRENCIES[currency()].dec;
const unit = () => 10 ** decimals();  // smallest units in one whole unit (1 or 100)
const fmtCache = {};
// "other" borrows the dollar's layout (£1,234.50): with XXX the browser would leave a space after the symbol
const formatter = shown => fmtCache[country() + shown] ||= new Intl.NumberFormat(place()[1], { style: "currency", currency: country() === "other" ? "USD" : currency(),
  currencyDisplay: "narrowSymbol", minimumFractionDigits: shown, maximumFractionDigits: shown });
const partOf = type => formatter(2).formatToParts(1234567.5).find(p => p.type === type).value;
const symbol = () => prefs().symbol || (country() === "other" ? "$" : partOf("currency"));
const separators = () => prefs().separators || (partOf("group") + partOf("decimal")).replace(/\s/g, " ");
// A symbol someone typed (or that came in a backup). It ends up on screen, in Excel and next to numbers that are read back,
// so: no digits, commas, signs or anything with a meaning in HTML, and at most 5 characters.
const cleanSymbol = s => { const t = [...toStr(s).replace(/[^\p{L}\p{Sc}./ ]/gu, "").trim()].slice(0, 5).join("").trim(); return /[^./ ]/.test(t) ? t : null; };
// the pieces of an amount in order, with the person's own symbol and separators in place of the country's
function amountParts(value, shown) {
  const parts = formatter(shown).formatToParts(value), own = prefs(), [group, decimal] = separators();
  const at = parts.findIndex(p => p.type === "currency"), glued = own.symbol && /[\p{L}.]$/u.test(own.symbol) && parts[at + 1]?.type === "integer";
  return parts.map(p => ({ type: p.type, value: p.type === "currency" ? symbol() + (glued ? "\u00a0" : "")
    : own.separators && p.type === "group" ? group.replace(" ", "\u00a0") : own.separators && p.type === "decimal" ? decimal : p.value }));
}
// value in whole units (12.5), shown with `shown` decimals; the minus always goes first (-$1.250)
function fmt(value, shown) {
  const own = prefs(), v = Math.abs(value);
  return (value < 0 ? "-" : "") + (own.symbol || own.separators || country() === "other" ? amountParts(v, shown).map(p => p.value).join("") : formatter(shown).format(v));
}
// an amount kept in the smallest unit, as text; whole: without decimals (round figures like "of every 100")
const money = (n, whole = false) => fmt(Math.round(n || 0) / unit(), whole ? 0 : decimals());
const countryName = c => { if (c === "other") return T`Otro país`; try { return new Intl.DisplayNames([LANG], { type: "region" }).of(c); } catch { return c; } };
// the keyboard to show: digits only, or digits and a decimal mark
const amtMode = () => decimals() ? "decimal" : "numeric";
// an amount in a CSV cell: plain digits; with decimals, the decimal mark in use ("12,50" or "12.50")
const decMark = () => separators()[1];
const csvAmt = v => v === "" || v == null ? "" : decimals() ? (v / 100).toFixed(2).replace(".", decMark()) : v;
// What was typed, in the smallest unit: "45.000" → 45000; "12,5", "12.50" or "12,50 €" → 1250 cents. A comma or point
// followed by one or two digits at the end is the decimal mark; any other one groups thousands ("45.000", "1,234").
// Without decimals, a decimal part is rounded ("63.47" → 63), never read as more digits (6347).
const parseAmt = s => {
  const t = String(s ?? "").replace(/[\p{L}/][.,]+/gu, "").replace(/[^\d.,]/g, "");  // first the symbols with a point: "B/. 12"
  if (!/\d/.test(t)) return null;
  const m = t.match(/^(.*?)[.,](\d{1,2})$/);
  const whole = parseInt((m ? m[1] : t).replace(/\D/g, "") || "0", 10), cents = m ? parseInt(m[2].padEnd(2, "0"), 10) : 0;
  return decimals() ? whole * 100 + cents : whole + (cents >= 50 ? 1 : 0);
};
const sum = a => a.reduce((s, v) => s + (v || 0), 0);
const pad2 = n => String(n).padStart(2, "0");
const ymAdd = (ym, n) => { let [y, m] = ym.split("-").map(Number); m += n; y += Math.floor((m - 1) / 12); m = ((m - 1) % 12 + 12) % 12 + 1; return `${y}-${pad2(m)}`; };
const ymLabel = ym => `${MONTHS[+ym.slice(5) - 1]} ${ym.slice(0, 4)}`;
// Today. An installed app can stay open for weeks, so it's read again on every render and when the day changes (freshDay).
let now, thisYm, todayISO;
function readToday() {
  now = new Date();
  thisYm = `${now.getFullYear()}-${pad2(now.getMonth() + 1)}`;
  todayISO = `${thisYm}-${pad2(now.getDate())}`;
}
readToday();
// a day (YYYY-MM-DD) as the country writes it: 30-12-2026 in Chile, 12/30/2026 in the United States.
// Panama: day first, as the app always wrote it there (the browser's data says month first).
const dateIn = f => new Intl.DateTimeFormat(country() === "PA" ? "es" : place()[1], { day: "2-digit", month: "2-digit", year: "numeric", timeZone: "UTC" }).format(Date.parse(f));
const pct = (a, b) => b ? (a - b) / b * 100 : null;
// a month name inside a sentence: lowercase in Spanish and Portuguese ("en marzo"), capitalized in English ("in March")
const monIn = i => LANG === "en" ? MONTHS[i] : MONTHS[i].toLowerCase();
const ymIn = ym => LANG === "en" ? ymLabel(ym) : ymLabel(ym).toLowerCase();

// An open <dialog> sits in the browser's top layer, above any z-index: the message goes inside it to stay visible.
function toast(msg) { const t = $("#toast"); ($("dialog.sheet[open]") || document.body).append(t); t.textContent = msg; t.classList.add("on"); clearTimeout(toast.h); toast.h = setTimeout(() => t.classList.remove("on"), Math.max(2600, msg.length * 55)); }  // longer messages stay longer

// ================================================================ storage (only on this device)
// Every write is checked against what's on the disk: modified_at changes with each save, so it says whether another
// window saved since this one last read. If it did, the write is refused (ConflictError) instead of erasing that change.
class ConflictError extends Error {}
const stampOf = v => v?.modified_at ?? v?.modificado ?? null;  // "modificado": format 1
const store = {
  base: null,  // the stamp of the data this window last read or wrote
  async open() {
    if (this.db !== undefined) return this.db;
    let db = null, failure = null;
    try {
      db = await new Promise((res, rej) => {
        const r = indexedDB.open("finanxe", 1);
        r.onupgradeneeded = () => r.result.createObjectStore("kv");
        r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
      });
      db.onclose = () => { this.db = undefined; };  // the browser closed it: the next use opens it again
      db.onversionchange = () => { db.close(); this.db = undefined; };
    } catch (e) { failure = e; }
    // Without IndexedDB, only data already kept in localStorage can be used. With none there, this is a failure and not
    // "no data yet": taking it for an empty app would let the welcome write over the person's data.
    if (!db && localStorage.getItem("finanxe") == null) throw failure || new Error("IndexedDB");
    return this.db = db;
  },
  // runs work(objectStore, finish) in one transaction: resolves with what was given to finish() once it's complete.
  // "abort" matters as much as "error": a full disk may only fire that one, and nobody would find out.
  async run(mode, work) {
    const start = db => new Promise((res, rej) => {
      const tx = db.transaction("kv", mode, mode === "readwrite" ? { durability: "strict" } : {});
      let result, reason = null;
      tx.oncomplete = () => res(result);
      tx.onabort = tx.onerror = () => rej(reason || tx.error || new Error(T`el navegador canceló el guardado`));
      work(tx.objectStore("kv"), v => { result = v; }, e => { reason = e; tx.abort(); });
    });
    const db = await this.open();
    try { return await start(db); }
    catch (e) {
      if (e.name !== "InvalidStateError") throw e;
      this.db = undefined;  // the connection was closed under the app (iOS does it in the background): open it once more
      return start(await this.open());
    }
  },
  async get() {
    if (DEMO) return demoData(LANG, thisYm);
    const v = await this.open()
      ? await this.run("readonly", (kv, finish) => { const q = kv.get("data"); q.onsuccess = () => finish(q.result || null); })
      : JSON.parse(localStorage.getItem("finanxe"));
    this.base = stampOf(v);
    return v;
  },
  // force: write even if another window saved in between (only to erase everything)
  async put(v, force = false) {
    if (DEMO) return;
    let stamp;
    if (await this.open()) {
      // "strict": written to disk before it counts as saved, so a power cut right after saving loses nothing
      await this.run("readwrite", (kv, finish, fail) => {
        const q = kv.get("data");  // read and write in the same transaction: no other window can get in between
        q.onsuccess = () => {
          if (!force && stampOf(q.result) !== this.base) return fail(new ConflictError());
          stamp = stampOf(v); kv.put(v, "data");
        };
      });
    } else {
      if (!force && stampOf(JSON.parse(localStorage.getItem("finanxe"))) !== this.base) throw new ConflictError();
      stamp = stampOf(v); localStorage.setItem("finanxe", JSON.stringify(v));
    }
    this.base = stamp;
    windows?.postMessage("saved");
  },
  // the folder chosen for backups: a handle that only means something on this device, so it's kept here, not in the data
  async getDir() {
    if (DEMO) return null;
    try { return await this.open() ? await this.run("readonly", (kv, finish) => { const q = kv.get("backup_dir"); q.onsuccess = () => finish(q.result || null); }) : null; }
    catch { return null; }
  },
  async putDir(h) {
    if (DEMO || !await this.open()) return;
    await this.run("readwrite", kv => { kv.put(h, "backup_dir"); });
  },
};
// Other open windows of the app hear about each save and load it, so they rarely get to a conflict.
const windows = !DEMO && typeof BroadcastChannel === "function" ? new BroadcastChannel("finanxe") : null;
if (windows) windows.onmessage = () => { saving = saving.then(async () => {
  if (state.readError) return;
  const sheet = $("dialog.sheet[open]");
  await reloadData();
  if (sheet) toast(T`Los datos cambiaron en otra ventana: se cargó lo último.`);
}).catch(() => {}); };  // couldn't read now: the check in put() still protects what the other window saved
async function loadData() {
  const d = await store.get();
  if (!d) return null;
  if (isNewer(d)) throw new Error(T`los datos son de una versión más nueva de Finanxe`);
  migrateData(d);
  return normalizeData(d);
}
async function reloadData() { D = await loadData(); closeSheet(); render(); }

// Same tables and columns as desktop Finanxe (categories, accounts, payments, income, purchases, repayments, banks, transfers).
let D = null;
const emptyData = () => ({
  app: "finanxe", format: DATA_FORMAT, created_at: new Date().toISOString(), modified_at: null, last_backup: null, owner_name: "",
  categories: [[T`Casa`, "need"], [T`Transporte`, "need"], [T`Personal`, "want"], [T`Tarjetas`, "want"], [T`Ahorro`, "save"], [T`Otros gastos`, "want"]]
    .map(([name, bucket], i) => ({ id: i + 1, name, sort: i + 1, bucket })),
  accounts: [], payments: [], income: [], purchases: [], repayments: [], banks: [], transfers: [], withdrawals: [],
  budget: { on: false, need: 50, want: 30, save: 20 },
  due_next: 0, halves: 0, review_done: null, lang: LANG, country: country(), currency: currency(), decimals: decimals(),
  symbol: prefs().symbol || null, separators: prefs().separators || null,
});
const nextId = arr => arr.reduce((m, x) => Math.max(m, x.id), 0) + 1;
// a category by name; the default ones match in any language ("Ahorro" finds "Savings"), so switching language
// doesn't duplicate them. A new one takes the name in the current language.
function catId(name) {
  const names = catNames(name);
  let c = D.categories.find(c => names.includes(c.name));
  if (!c) { c = { id: nextId(D.categories), name: catLocal(name), sort: nextSort(D.categories), bucket: D.budget?.on ? guessBucket(name) : null }; D.categories.push(c); }
  return c.id;
}
const nextSort = arr => arr.reduce((m, x) => Math.max(m, x.sort || 0), 0) + 1;
const catOfAccount = a => D.categories.find(c => c.id === a.category_id);
// what the account form offers: "General" (none chosen) first, then the usual ones and the ones in use, by name. Savings
// and the ones the app fills in itself (bank fees, one-off expenses) only if an account already has them
function catChoices() {
  const usual = ["Casa", "Servicios", "Comida", "Transporte", "Salud", "Educación", "Seguros", "Suscripciones", "Mascotas", "Tarjetas", "Personal"].map(catLocal), general = catLocal("General");
  const used = D.accounts.filter(a => !a.is_savings && !a.one_off).map(a => catOfAccount(a)?.name).filter(n => n && !catNames("Ahorro").includes(n));
  const seen = new Set(catNames(general)), out = [];
  for (const n of used.concat(usual)) if (!catNames(n).some(x => seen.has(x))) { out.push(n); catNames(n).forEach(x => seen.add(x)); }
  return [general, ...out.sort((x, y) => x.localeCompare(y, LOCALE))];
}
let saving = Promise.resolve();  // one write at a time, in order; it never rejects, so a failure can't stop the next ones
// resolves to true once it's on the disk; false if it couldn't be saved (the person has already been told)
function save() {
  if (DEMO) { demoUndo(); return Promise.resolve(true); }
  D.modified_at = new Date().toISOString();
  saving = saving.then(() => store.put(D)).then(() => true).catch(saveFailed);
  if (!save.persist && navigator.storage?.persist) { save.persist = true; navigator.storage.persist().catch(() => {}); }
  return saving;
}
async function saveFailed(e) {
  try {
    if (e instanceof ConflictError) { await reloadData(); toast(T`Los datos cambiaron en otra ventana: se cargó lo último. Repite tu último cambio.`); return false; }
  } catch (e2) { e = e2; }
  toast(T`No se pudo guardar: ${e?.message || e?.name || ""}`);
  return false;
}

// The demo lets people open every screen and form, but a change is undone right away: the data goes back to the demo's,
// once whatever was running finishes (so the code that saved never finds its data gone halfway through).
function demoUndo(msg = T`En la demostración los cambios no se guardan.`) {
  clearTimeout(demoUndo.h);
  demoUndo.h = setTimeout(() => {
    D = normalizeData(demoData(LANG, thisYm));
    if ($("dialog.sheet[open]")) closeSheet();
    render(); toast(msg);
  }, 0);
}

const demoNoBackups = () => T`En la demostración no se guardan ni se abren copias.`;

// ---------------------------------------------------------------- queries
const pay = (aid, ym) => D.payments.find(p => p.account_id === aid && p.ym === ym);
function setPay(aid, ym, patch) {
  let p = pay(aid, ym);
  if (!p) { p = { account_id: aid, ym, amount: 0, paid: 0, note: "", extra: 0, extra_note: "" }; D.payments.push(p); }
  Object.assign(p, patch);
  save();
  return p;
}
// first: what came in with the 1st payment, when the income comes twice a month (quincenas); null = not split
function incomeFor(ym) {
  const e = D.income.find(i => i.ym === ym);
  if (e) return { amount: e.amount, set: true, first: e.first ?? null };
  const prev = D.income.filter(i => i.ym < ym).sort((a, b) => b.ym.localeCompare(a.ym))[0];
  return { amount: prev ? prev.amount : 0, set: false, first: prev?.first ?? null };
}
// Changing the country or the format doesn't convert: each amount keeps its figure (45.000 stays 45.000) and is written the
// new way, so it moves to the new smallest unit (× 100 when decimals are added, ÷ 100 and rounded when they're removed).
function setFormat(change) {
  const f = 10 ** ((change.decimals ?? decimals()) - decimals()), k = v => v == null ? v : Math.round(v * f);
  if (f !== 1) {
    for (const p of D.payments) { p.amount = k(p.amount); p.extra = k(p.extra); }
    for (const a of D.accounts) { a.default_amount = k(a.default_amount); a.goal_total = k(a.goal_total); a.goal_base = k(a.goal_base); }
    for (const i of D.income) { i.amount = k(i.amount); if (i.first != null) i.first = k(i.first); }
    for (const p of D.purchases) p.total = k(p.total);
    for (const x of [...D.repayments, ...D.transfers, ...D.withdrawals]) x.amount = k(x.amount);
    for (const b of D.banks) b.fee = k(b.fee);
  }
  Object.assign(D, change);
  D.currency = currency();
}
// the format a country brings. "other" starts with the one in use, to change from there
const formatOf = c => c === "other" ? { country: c, symbol: symbol(), separators: SEPARATORS.includes(separators()) ? separators() : ",.", decimals: decimals() }
  : { country: c, symbol: null, separators: null, decimals: CURRENCIES[COUNTRIES[c][0]].dec };
// A first guess for the welcome: the device's country. If it says none, from its language: Chile in Spanish, Brazil in
// Portuguese, the United States in any other.
function guessCountry() {
  const l = navigator.language || "";
  if (/^(ca|eu|gl)\b/i.test(l) && !isCountry(REGION)) return "ES";
  return isCountry(REGION) ? REGION : REGION ? "other" : /^es\b/i.test(l) ? "CL" : /^pt\b/i.test(l) ? "BR" : "US";
}
// The format part of data that may come from outside. Data from before there were countries only has a currency: it gets the
// country that writes amounts exactly as the app did until then, so nobody finds their numbers changed after an update.
// Two currencies don't tell the whole story: the euro was always written as in Spain, and Chilean pesos without decimals
// followed the app's language ($45,000 in English).
function readFormat(d) {
  const known = d.country === "other" || isCountry(d.country);
  const c = known ? d.country : ["ES", "US", ...Object.keys(COUNTRIES)].find(k => COUNTRIES[k][0] === d.currency) || "CL";
  const [cur] = COUNTRIES[c] || OTHER, dec = [0, 2].includes(d.decimals) ? d.decimals : CURRENCIES[cur].dec;
  const seps = SEPARATORS.includes(d.separators) ? d.separators : c === "other" || !known && c === "CL" && !dec && LANG === "en" ? ",." : null;
  return { country: c, currency: cur, decimals: dec, symbol: cleanSymbol(d.symbol) || (c === "other" ? "$" : null), separators: seps };
}
const formatExample = () => T`Así se verán tus montos y fechas: <b>${fmt(1234.5, decimals())}</b> · ${dateIn(todayISO)}`;
// The country picker, how amounts and dates will look, and the format in detail for who needs something else. label: off
// where the card's title already says "País".
function formatFields(label = true) {
  const c = country(), dec = decimals(), seg = (id, name, now, options) => `<div class="field"><span id="${id}-l">${name}</span><div class="seg" id="${id}" role="group" aria-labelledby="${id}-l">${
    options.map(([v, text]) => `<button data-v="${v}" class="${v === now ? "on" : ""}" aria-pressed="${v === now}">${text}</button>`).join("")}</div></div>`;
  return `<div class="field">${label ? `<label for="country">${T`País`}</label>` : ""}<select id="country" autocomplete="country" aria-label="${T`País`}" aria-describedby="country-ex">${Object.keys(COUNTRIES)
    .map(k => [k, countryName(k)]).sort((a, b) => a[1].localeCompare(b[1], LANG)).concat([["other", countryName("other")]])
    .map(([k, n]) => `<option value="${k}" ${k === c ? "selected" : ""}>${esc(n)}</option>`).join("")}</select>
    <small id="country-ex">${formatExample()}</small></div>
  <details id="fmt" class="field" ${state.fmtOpen ?? c === "other" ? "open" : ""}><summary style="cursor:pointer;font-weight:700">${T`Ajustar formato`}</summary>
    <div class="field" style="margin-top:14px"><label for="sym">${T`Símbolo`}</label><input id="sym" type="text" maxlength="5" autocomplete="off" value="${esc(symbol())}"></div>
    ${seg("dec", T`¿Tus montos llevan decimales?`, dec, [[0, T`No`], [2, T`Sí`]])}
    ${seg("sep", T`Separadores`, separators(), SEPARATORS.map(x => [x, `1${x[0]}234${dec ? x[1] + "50" : ""}`]))}
  </details>`;
}
// change(patch, typed): what to do with a new choice (keep it for later in the welcome, or apply it to the data in More).
// typed: it comes from the symbol's box, when the person leaves it. Usually that's by tapping something else, so the screen
// isn't drawn again: the button being tapped would be gone before the tap ends.
function wireFormat(change) {
  $("#fmt").ontoggle = e => { state.fmtOpen = e.target.open; };
  $("#country").onchange = e => { const c = e.target.value; if (change(formatOf(c)) === false) e.target.value = country(); };
  $("#sym").onchange = e => {
    const own = cleanSymbol(e.target.value);
    if (own || country() !== "other") change({ symbol: own && (country() === "other" || own !== partOf("currency")) ? own : null }, true);
    e.target.value = symbol();
    setHtml($("#country-ex"), formatExample());
  };
  $$("#dec button").forEach(b => b.onclick = () => { if (+b.dataset.v !== decimals()) change({ decimals: +b.dataset.v }); });
  $$("#sep button").forEach(b => b.onclick = () => change({ separators: b.dataset.v }));
}
function setIncome(ym, amount, first) {
  let e = D.income.find(i => i.ym === ym);
  if (!e) { e = { ym, amount }; D.income.push(e); }
  e.amount = amount;
  if (first == null) delete e.first; else e.first = Math.min(first, amount);
  save();
}
const isActive = (a, ym) => a.start_ym <= ym && (!a.end_ym || a.end_ym >= ym) && (a.frequency !== "yearly" || a.yearly_month === +ym.slice(5));
const activeAccounts = ym => D.accounts.filter(a => isActive(a, ym)).sort((a, b) => (a.is_savings - b.is_savings) || (a.sort - b.sort));
const prevAmount = (a, ym) => pay(a.id, ymAdd(ym, a.frequency === "yearly" ? -12 : -1))?.amount ?? null;
// savings goal as of month `ym`: saved (before + everything recorded up to ym) and how much to set aside per month from ym
const withdrawalsOf = a => (D.withdrawals || []).filter(w => w.account_id === a.id).sort((x, y) => y.date.localeCompare(x.date) || y.id - x.id);
const withdrawnUpTo = (a, ym) => sum(withdrawalsOf(a).filter(w => w.date.slice(0, 7) <= ym).map(w => w.amount));
function goalStatus(a, ym) {
  if (!a.is_savings || !a.goal_total) return null;
  // withdrawals up to this month (this one included) come off what's saved and add to what's left, so the monthly need
  // goes up right away
  const mine = D.payments.filter(p => p.account_id === a.id), before = sum(mine.filter(p => p.ym < ym).map(p => p.amount)), out = withdrawnUpTo(a, ym);
  const saved = a.goal_base + before + sum(mine.filter(p => p.ym === ym).map(p => p.amount)) - out, left = Math.max(0, a.goal_total - a.goal_base - before + out);
  let need = null;
  if (a.goal_ym && left) {
    const months = Math.max(1, (+a.goal_ym.slice(0, 4) - +ym.slice(0, 4)) * 12 + +a.goal_ym.slice(5) - +ym.slice(5) + 1);
    const step = CURRENCIES[currency()].step * unit();  // e.g. up to the thousand Chilean pesos, or the whole euro
    need = a.goal_ym >= ym ? Math.ceil(left / months / step) * step : left;
  }
  return { total: a.goal_total, ym: a.goal_ym, saved, need, done: saved >= a.goal_total, late: !!(a.goal_ym && a.goal_ym < ym && saved < a.goal_total) };
}
function goalText(g) {
  const pc = Math.min(100, Math.round(g.saved / g.total * 100));
  return T`Llevas ${money(g.saved)} de ${money(g.total)} (${pc}%)` + " · " + (g.done ? T`meta cumplida ✓` : g.late ? T`la fecha pasó, faltan ${money(g.total - g.saved)}`
    : g.need && g.ym ? T`aparta ${money(g.need)} al mes hasta ${ymIn(g.ym)}` : T`faltan ${money(g.total - g.saved)}`);
}
// The savings card: a bar with what's saved written inside, and under it, small and to the right, the goal and its
// month. What's to set aside each month is the amount suggested in its box, so it isn't repeated here.
function goalBar(g, meta = true) {
  const pc = Math.max(0, Math.min(100, Math.round(g.saved / g.total * 100)));
  const end = g.done ? T`meta cumplida ✓` : g.late ? T`la fecha pasó` : g.ym ? ymIn(g.ym) : "";
  return `<div class="progress goalbar" role="img" aria-label="${T`Llevas ${money(g.saved)} de ${money(g.total)}`}"><i style="width:${pc}%"></i><span>${money(g.saved)}</span></div>
    ${meta ? `<div class="goalmeta">${T`Meta ${money(g.total)}`}${end ? ` · ${end}` : ""}</div>` : ""}`;
}
function suggested(a, ym) {
  const g = goalStatus(a, ym);
  if (g?.need) return g.need;
  // fixed: the last amount actually paid, even months back, so it never has to be typed again (same rule as Finanxe+);
  // a bank's fee is the bank's fee; with no history yet, the amount set on the bill
  const lastPaid = () => D.payments.filter(x => x.account_id === a.id && x.ym < ym && x.amount > 0).sort((x, y) => y.ym.localeCompare(x.ym))[0]?.amount;
  if (a.kind === "fixed") return (!D.banks.some(b => b.fee_account_id === a.id) && lastPaid()) || a.default_amount || null;
  const p = prevAmount(a, ym);
  if (p) return p;
  // last month was marked "doesn't apply" (0): suggest the last amount actually paid, as Finanxe+ does
  if (p === 0 && a.frequency !== "yearly") {
    const last = lastPaid();
    if (last) return last;
  }
  return a.default_amount || null;
}
const spentIn = ym => sum(D.payments.filter(p => p.ym === ym && !acc(p.account_id)?.is_savings).map(p => p.amount));
const acc = id => D.accounts.find(a => a.id === id);
// Accounts of the month with no amount yet (the month is "incomplete")
const unrecorded = ym => activeAccounts(ym).filter(a => !a.is_savings && !a.one_off && !pay(a.id, ym)?.amount).length;
const collectedIn = ym => sum(D.repayments.filter(b => b.date.slice(0, 7) === ym).map(b => b.amount));

// loans: installments and status (same rule as desktop)
function plan(c) {
  const n = Math.max(1, c.installments | 0), b = Math.floor(c.total / n);
  return Array.from({ length: n }, (_, k) => [ymAdd(c.first_month, k), b + (k === n - 1 ? c.total - b * n : 0)]);
}
function loanStatus(c, ref = thisYm) {
  const pl = plan(c), reps = D.repayments.filter(a => a.purchase_id === c.id).sort((a, b) => a.date.localeCompare(b.date));
  const paid_sum = sum(reps.filter(a => a.date.slice(0, 7) <= ref).map(a => a.amount));
  const expected = sum(pl.filter(([y]) => y <= ref).map(([, m]) => m));
  const before = sum(pl.filter(([y]) => y < ref).map(([, m]) => m));
  const i = pl.findIndex(([y]) => y === ref);
  const month_installment = i >= 0 ? { n: i + 1, amount: pl[i][1] } : null;
  let next_installment = null, cum = 0;
  for (let k = 0; k < pl.length; k++) { cum += pl[k][1]; if (cum > paid_sum) { next_installment = { n: k + 1, ym: pl[k][0], amount: Math.min(pl[k][1], cum - paid_sum) }; break; } }
  const balance = Math.max(0, c.total - paid_sum), overdue = Math.max(0, before - paid_sum), due_now = Math.max(0, expected - paid_sum);
  const est = balance <= 0 ? "paid" : overdue > 0 ? "overdue" : due_now > 0 ? "this_month" : "up_to_date";
  return { ...c, repayments: reps, plan: pl, paid_sum, balance, overdue, due_now, month_installment, next_installment, status: est };
}
const STATUS_LABEL = { paid: T`Pagado ✓`, overdue: T`Atrasado`, this_month: T`Cuota del mes`, up_to_date: T`Al día` };
// The message to send someone who owes you: one sentence with the amount and what it's for, then which installments (and which
// of them are late), or, for a loan paid back all at once, the month it was promised for (a past month says it's late, kindly).
function reminderText(c) {
  const n = c.installments, what = c.description;
  let cum = 0;
  const open = c.plan.map(([ym, m], k) => ({ k: k + 1, ym, open: (cum += m) > c.paid_sum })).filter(x => x.open);
  const late = open.filter(x => x.ym < thisYm).map(x => x.k), now = open.find(x => x.ym === thisYm)?.k;
  const list = ks => new Intl.ListFormat(LOCALE, { type: "conjunction" }).format(ks.map(String));
  let body = "";
  if (n === 1) {
    const ym = c.plan[0][0], amt = money(c.balance);
    body = ym === thisYm ? T`Te recuerdo el pago de ${amt} por "${what}", comprometido para este mes.`
      : T`Te recuerdo el pago de ${amt} por "${what}", comprometido para ${ymIn(ym)}.`;
  } else if (c.due_now > 0) {
    const amt = money(c.due_now);
    body = !late.length ? T`Te recuerdo el pago de ${amt} por "${what}", la cuota ${now} de ${n}.`
      : !now ? (late.length === 1 ? T`Te recuerdo el pago de ${amt} por "${what}": la cuota ${late[0]} de ${n}, que está atrasada.`
                                  : T`Te recuerdo el pago de ${amt} por "${what}": las cuotas ${list(late)} de ${n}, que están atrasadas.`)
      : late.length === 1 ? T`Te recuerdo el pago de ${amt} por "${what}": la cuota ${late[0]}, que está atrasada, y la cuota ${now} de ${n}, de este mes.`
      : T`Te recuerdo el pago de ${amt} por "${what}": las cuotas ${list(late)}, que están atrasadas, y la cuota ${now} de ${n}, de este mes.`;
  } else if (c.next_installment) {
    const x = c.next_installment;
    body = T`Te recuerdo el pago de ${money(x.amount)} por "${what}", la cuota ${x.n} de ${n}, comprometida para ${ymIn(x.ym)}.`;
  }
  return [T`Hola, ${c.person}.`, body, T`Gracias.`].filter(Boolean).join(" ");
}
async function shareText(text) {
  if (navigator.share) { try { await navigator.share({ text }); return; } catch (e) { if (e.name === "AbortError") return; } }
  try { await navigator.clipboard.writeText(text); toast(T`Mensaje copiado: pégalo en WhatsApp`); }
  catch { prompt(T`Copia este mensaje:`, text); }
}

// ================================================================ typical Chilean account templates
// ---------------------------------------------------------------- icons (own SVGs: black line on a colored square)
const ICON_PATHS = {
  house: '<path d="M3 11l9-7 9 7"/><path d="M5 10v10h14V10"/><path d="M10 20v-6h4v6"/>',
  bank: '<path d="M3 9l9-5 9 5"/><path d="M4 9h16"/><path d="M6 9v8M10 9v8M14 9v8M18 9v8"/><path d="M3 20h18"/>',
  building: '<rect x="5" y="3" width="14" height="18" rx="1"/><path d="M9 7h2M13 7h2M9 11h2M13 11h2M9 15h2M13 15h2"/><path d="M11 21v-3h2v3"/>',
  light: '<path d="M9 18h6M10 21h4"/><path d="M12 3a6 6 0 0 0-4 10.5c.8.8 1 1.5 1 2.5h6c0-1 .2-1.7 1-2.5A6 6 0 0 0 12 3z"/>',
  water: '<path d="M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z"/><path d="M9 14a3 3 0 0 0 3 3"/>',
  gas: '<path d="M12 3c1 3 5 5 5 10a5 5 0 0 1-10 0c0-2.5 1.5-4 2.5-5 .3 1.6 1 2.5 2 3 0-3 0-5.5.5-8z"/>',
  internet: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18"/><path d="M12 3c2.5 2.7 3.5 5.7 3.5 9s-1 6.3-3.5 9c-2.5-2.7-3.5-5.7-3.5-9s1-6.3 3.5-9z"/>',
  tv: '<rect x="3" y="7" width="18" height="12" rx="2"/><path d="M8 3l4 4 4-4M8 22h8"/>',
  phone: '<rect x="7" y="2.5" width="10" height="19" rx="2"/><path d="M11 18h2"/>',
  groceries: '<path d="M3 4h2l2.4 11h10.6l2-8H6.3"/><circle cx="9" cy="19.5" r="1.5"/><circle cx="17" cy="19.5" r="1.5"/>',
  fuel: '<path d="M5 21V5a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v16"/><path d="M3 21h14"/><path d="M8 7h4v4H8z"/><path d="M15 9l3 2v6a1.5 1.5 0 0 0 3 0V8l-3-3"/>',
  highway: '<path d="M8 3L4 21M16 3l4 18"/><path d="M12 4v3M12 11v3M12 18v2"/>',
  bus: '<rect x="4" y="3" width="16" height="15" rx="2"/><path d="M4 11h16M7 18v3M17 18v3"/><path d="M8 14.5h.01M16 14.5h.01"/>',
  car: '<path d="M5 17H3v-4l2-5.2A2 2 0 0 1 6.9 6.5h10.2A2 2 0 0 1 19 7.8L21 13v4h-2"/><path d="M3 13h18M9 17h6"/><circle cx="7" cy="17" r="2"/><circle cx="17" cy="17" r="2"/>',
  card: '<rect x="2.5" y="5" width="19" height="14" rx="2"/><path d="M2.5 10h19M6 15h4"/>',
  school: '<path d="M6 21V10a6 6 0 0 1 12 0v11z"/><path d="M9 4.5V3h6v1.5"/><path d="M9 14h6v4H9z"/>',
  health: '<rect x="3" y="3" width="18" height="18" rx="4"/><path d="M12 8v8M8 12h8"/>',
  medicine: '<rect x="2.5" y="8.5" width="19" height="7" rx="3.5" transform="rotate(-45 12 12)"/><path d="M8.5 8.5l7 7"/>',
  insurance: '<path d="M12 3l8 3v6c0 4.5-3.4 8-8 9-4.6-1-8-4.5-8-9V6z"/><path d="M9 12l2 2 4-4"/>',
  gym: '<path d="M6 7v10M18 7v10M3 10v4M21 10v4M6 12h12"/>',
  pet: '<circle cx="6.5" cy="10.5" r="1.8"/><circle cx="10" cy="6" r="1.8"/><circle cx="14" cy="6" r="1.8"/><circle cx="17.5" cy="10.5" r="1.8"/><path d="M12 11.5c-2.5 0-5 3.5-5 6a2.5 2.5 0 0 0 3 2.3c1.3-.3 2.7-.3 4 0a2.5 2.5 0 0 0 3-2.3c0-2.5-2.5-6-5-6z"/>',
  baby: '<circle cx="12" cy="13" r="8"/><path d="M9.5 12h.01M14.5 12h.01"/><path d="M9.5 16a3.5 3.5 0 0 0 5 0"/><path d="M12 5c-1-1.5 0-3 1.5-2.5"/>',
  gift: '<rect x="3" y="8" width="18" height="4" rx="1"/><path d="M5 12v9h14v-9M12 8v13"/><path d="M12 8C10.5 5 7 4 7 6.5S10 8 12 8zM12 8c1.5-3 5-4 5-1.5S14 8 12 8z"/>',
  haircut: '<circle cx="6" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path d="M8.5 7.5L20 18M8.5 16.5L20 6"/>',
  food: '<path d="M6 3v7a2 2 0 0 0 2 2v9M10 3v7a2 2 0 0 1-2 2M8 3v6"/><path d="M17 21V3c-2 1-3 3.5-3 7v3h3"/>',
  travel: '<path d="M21 15.5v-2L13.5 9V4.5a1.5 1.5 0 0 0-3 0V9L3 13.5v2l7.5-2.5V18l-2 1.5V21l3.5-1 3.5 1v-1.5l-2-1.5v-5z"/>',
  studies: '<path d="M2 9l10-5 10 5-10 5z"/><path d="M6 11v5c0 1.5 3 3 6 3s6-1.5 6-3v-5M22 9v6"/>',
  receipt: '<path d="M5 3h14v18l-2.5-1.5L14 21l-2-1.5L10 21l-2.5-1.5L5 21z"/><path d="M9 8h6M9 12h6M9 16h3"/>',
  savings: '<ellipse cx="12" cy="6" rx="7" ry="3"/><path d="M5 6v4c0 1.7 3.1 3 7 3s7-1.3 7-3V6"/><path d="M5 10v4c0 1.7 3.1 3 7 3s7-1.3 7-3v-4"/><path d="M5 14v4c0 1.7 3.1 3 7 3s7-1.3 7-3v-4"/>',
  other: '<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4M9 12h6M9 16h6"/>',
  store: '<path d="M5 8h14l-1.2 13H6.2z"/><path d="M9 11V6.5a3 3 0 0 1 6 0V11"/>',
  clothes: '<path d="M8.5 3.5L3 7l2.5 4 2-1.2V21h9V9.8l2 1.2L21 7l-5.5-3.5C15 5.2 13.7 6.5 12 6.5S9 5.2 8.5 3.5z"/>',
  streaming: '<rect x="3" y="5" width="18" height="14" rx="3"/><path d="M10 9.2v5.6l4.8-2.8z"/>',
  loan: '<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4"/><path d="M9.5 17.5l5-6"/><circle cx="10" cy="12" r="1.2"/><circle cx="14" cy="17" r="1.2"/>',
  taxes: '<path d="M3 21h18M4.5 18h15"/><path d="M6 18v-6M10 18v-6M14 18v-6M18 18v-6"/><path d="M4 12h16"/><path d="M7 12a5 5 0 0 1 10 0"/><path d="M12 7V3.5h3"/>',
  donation: '<path d="M12 11.5c-2.6-1.7-4.3-3.2-4.3-5A2.2 2.2 0 0 1 12 5.6a2.2 2.2 0 0 1 4.3.9c0 1.8-1.7 3.3-4.3 5z"/><path d="M3 15.5h3.5l3.5 1.2h3.3a1.4 1.4 0 0 1 0 2.8H10"/><path d="M3 20.5h3l4 .8 5-1 5.3-3.6a1.4 1.4 0 0 0-1.7-2.2L15 16.8"/>',
  fun: '<path d="M3 7h18v3a2 2 0 0 0 0 4v3H3v-3a2 2 0 0 0 0-4z"/><path d="M15 7.5v1.5M15 11.2v1.6M15 15v1.5"/>',
  coffee: '<path d="M4 9h12v4.5A5.5 5.5 0 0 1 10.5 19h-1A5.5 5.5 0 0 1 4 13.5z"/><path d="M16 10.5h1.5a2.5 2.5 0 0 1 0 5H15.5"/><path d="M8 3.5c-.7 1 .7 1.6 0 2.8M12 3.5c-.7 1 .7 1.6 0 2.8"/><path d="M3 21.5h14"/>',
  parking: '<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M10 17V7.5h3.2a2.8 2.8 0 0 1 0 5.6H10"/>',
  repairs: '<path d="M14.8 3.5a4.7 4.7 0 0 0-4.4 6.3L3.8 16.4a1.9 1.9 0 0 0 2.7 2.7l6.6-6.6a4.7 4.7 0 0 0 6.3-4.4l-2.6 2.6-2.6-.5-.5-2.6 2.6-2.6c-.5-.3-1-.5-1.5-.5z"/>',
  cleaning: '<path d="M5 9h14l-1.6 11.5H6.6z"/><path d="M6 9a6 5 0 0 1 12 0"/><path d="M8 13h8"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  chart: '<path d="M4 4v16h16"/><path d="M8 16v-4M12 16V8M16 16v-6"/>',
  people: '<circle cx="9" cy="8" r="3.5"/><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6"/><circle cx="17.5" cy="9" r="2.5"/><path d="M16 14.2c2.8-.4 5 1.8 5 4.8"/>',
  settings: '<path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12"/><circle cx="16" cy="6" r="2"/><circle cx="10" cy="12" r="2"/><circle cx="18" cy="18" r="2"/>',
  pencil: '<path d="M4 20l4-1L19 8l-3-3L5 16z"/><path d="M14 7l3 3"/>',
  save: '<path d="M12 3v12M7 10l5 5 5-5"/><path d="M4 17v3h16v-3"/>',
  install: '<rect x="6" y="2.5" width="12" height="19" rx="2"/><path d="M12 7v7M9 11l3 3 3-3"/>',
  share: '<circle cx="18" cy="5" r="2.5"/><circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="19" r="2.5"/><path d="M8.2 10.8l7.6-4.5M8.2 13.2l7.6 4.5"/>',
  // not in the picker: the support card
  // bill marks and the withdraw button
  fixed: '<circle cx="12" cy="12" r="9.5"/><path d="M8 10h8M8 14h8"/>',
  bell: '<path d="M6 9.5a6 6 0 0 1 12 0c0 5.5 2.5 7 2.5 7h-17s2.5-1.5 2.5-7"/><path d="M10 20.5a2.2 2.2 0 0 0 4 0"/>',
  withdraw: '<path d="M4 4h16"/><path d="M12 8v12"/><path d="m7 15 5 5 5-5"/>',
  comment: '<path d="M4 5h16v11H11l-5 4v-4H4z"/><path d="M8 9h8M8 12h5"/>',
  heart: '<path d="M12 20.5s-8.5-5.2-8.5-11A4.6 4.6 0 0 1 12 6.6a4.6 4.6 0 0 1 8.5 2.9c0 5.8-8.5 11-8.5 11z"/>',
  "share-apple": '<path d="M12 15V3M8 7l4-4 4 4"/><path d="M8 10H6a1 1 0 0 0-1 1v9a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-9a1 1 0 0 0-1-1h-2"/>',
  lock: '<rect x="4.5" y="10.5" width="15" height="10.5" rx="2"/><path d="M8 10.5V7a4 4 0 0 1 8 0v3.5"/>',
};
// background color of each account icon, in picker order: home, transport, money, personal, going out, other
// Icon colors identify the kind of bill at a glance (the light bill and the internet never share a color). Five hues
// validated for color blindness (see .c-blue in app.css), plus black for the big commitments (home, building, bank,
// card, loans, insurance) and paper for "other".
const ICON_COLOR = {
  house: "black", building: "black", light: "amber", water: "blue", gas: "orange", internet: "teal", tv: "blue", streaming: "pink", phone: "pink", groceries: "teal", cleaning: "blue", repairs: "amber",
  fuel: "orange", highway: "amber", bus: "teal", car: "blue", parking: "teal",
  bank: "black", card: "black", loan: "black", insurance: "black", taxes: "amber", savings: "teal", receipt: "amber",
  school: "amber", studies: "blue", health: "pink", medicine: "teal", gym: "orange", pet: "orange", baby: "pink", haircut: "pink", clothes: "pink",
  food: "orange", coffee: "orange", fun: "amber", travel: "blue", gift: "pink", donation: "pink", store: "orange",
  other: "white" };
const ICONS = Object.keys(ICON_COLOR);
// what each icon stands for: shown when it's picked and read by screen readers
const ICON_LABEL = {
  house: T`Casa`, building: T`Edificio`, light: T`Luz`, water: T`Agua`, gas: T`Gas`, internet: T`Internet`, tv: T`TV`, streaming: T`Suscripciones`, phone: T`Teléfono`, groceries: T`Supermercado`, cleaning: T`Limpieza`, repairs: T`Reparaciones`,
  fuel: T`Combustible`, highway: T`Autopista`, bus: T`Transporte público`, car: T`Vehículo`, parking: T`Estacionamiento`,
  bank: T`Banco`, card: T`Tarjeta`, loan: T`Créditos`, insurance: T`Seguros`, taxes: T`Impuestos y contribuciones`, savings: T`Ahorro`, receipt: T`Recibos`,
  school: T`Colegio`, studies: T`Estudios`, health: T`Salud`, medicine: T`Medicamentos`, gym: T`Gimnasio`, pet: T`Mascotas`, baby: T`Bebé`, haircut: T`Peluquería`, clothes: T`Ropa`,
  food: T`Comida`, coffee: T`Café`, fun: T`Salidas y entretenimiento`, travel: T`Viajes`, gift: T`Regalos`, donation: T`Donaciones`, store: T`Tiendas y casas comerciales`,
  other: T`Otro` };
// older data and backups stored emojis (format 1) or Spanish keys
const EMOJI_ICON = { "🏠": "house", "🏦": "bank", "🏢": "building", "💡": "light", "💧": "water", "🔥": "gas", "🌐": "internet", "📺": "tv",
  "📱": "phone", "🛒": "groceries", "⛽": "fuel", "🛣": "highway", "🚌": "bus", "🚗": "car", "💳": "card", "🎒": "school",
  "🏥": "health", "💊": "medicine", "🛡": "insurance", "💪": "gym", "🐶": "pet", "👶": "baby", "🎁": "gift", "✂": "haircut",
  "🍽": "food", "✈": "travel", "🎓": "studies", "🧾": "receipt", "🐷": "savings", "📄": "other" };
// format 1 (until 2026-12-17) stored Spanish icon keys
const OLD_ICON = { casa: "house", banco: "bank", edificio: "building", luz: "light", agua: "water", celular: "phone", super: "groceries", bencina: "fuel", autopista: "highway", auto: "car", tarjeta: "card", colegio: "school", salud: "health", remedio: "medicine", seguro: "insurance", gimnasio: "gym", mascota: "pet", guagua: "baby", regalo: "gift", peluqueria: "haircut", comida: "food", viaje: "travel", estudios: "studies", boleta: "receipt", ahorro: "savings", otro: "other" };
const iconKey = v => ICON_COLOR[v] ? v : OLD_ICON[v] || EMOJI_ICON[String(v || "").replace(/\uFE0F/g, "")] || "other";
const svg = k => `<svg class="si" viewBox="0 0 24 24" aria-hidden="true">${ICON_PATHS[k] || ICON_PATHS.other}</svg>`;
const accIcon = (v, size = "") => { const k = iconKey(v); return `<span class="ic ${size} c-${ICON_COLOR[k]}">${svg(k)}</span>`; };
// Format 1 (until 2026-12-17) used Spanish field names and values. Convert in place, like the desktop
// migration (TECHNICAL.md 3.9). Idempotent: data already in format 2 is left alone.
const DATA_FORMAT = 2;
function migrateData(d) {
  if (!d || d.format >= DATA_FORMAT) return false;
  const ren = (o, map) => { for (const [from, to] of Object.entries(map)) if (from in o) { if (!(to in o)) o[to] = o[from]; delete o[from]; } };
  ren(d, { formato: "format", creado: "created_at", modificado: "modified_at", ultima_copia: "last_backup", nombre: "owner_name",
    exportado: "exported_at", compras: "purchases", abonos: "repayments" });
  for (const a of d.accounts || []) {
    ren(a, { frecuencia: "frequency", mes_anual: "yearly_month", ahorro: "is_savings", icono: "icon", unico: "one_off" });
    a.frequency = a.frequency === "anual" || a.frequency === "yearly" ? "yearly" : "monthly";
    a.kind = { fijo: "fixed", automatico: "automatic" }[a.kind] || a.kind || "variable";
  }
  for (const p of d.payments || []) ren(p, { extra_nota: "extra_note" });
  for (const c of d.purchases || []) ren(c, { descripcion: "description", persona: "person", cuotas: "installments", primer_mes: "first_month", nota: "note", creado: "created_at" });
  for (const r of d.repayments || []) ren(r, { compra_id: "purchase_id", fecha: "date", monto: "amount", nota: "note" });
  for (const k of ["income", "purchases", "repayments", "categories", "banks", "transfers", "withdrawals"]) d[k] ||= [];
  d.format = DATA_FORMAT;
  return true;
}
// Every value that ends up in the page has the type and shape the app expects. A backup file is untrusted input:
// without this, a crafted .json (a number field holding HTML, an odd id) could inject markup into the page.
const YM_RE = /^\d{4}-(0[1-9]|1[0-2])$/, DAY_RE = /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;
const toInt = (v, def = 0) => { const n = Math.round(Number(v)); return Number.isFinite(n) ? n : def; };
const toStr = v => v == null ? "" : String(v).slice(0, 500);
const idOrNull = v => v == null || v === "" ? null : toInt(v, null);
const flag = v => v ? 1 : 0;
const isoOrNull = v => typeof v === "string" && /^\d{4}-\d{2}-\d{2}(T[\d:.]+(Z|[+-]\d{2}:?\d{2})?)?$/.test(v) && !Number.isNaN(Date.parse(v)) ? v : null;
// Data written by a newer Finanxe may hold things this one doesn't know and would lose on the next save
const isNewer = d => Number(d?.format) > DATA_FORMAT;
// Things that point at each other (a payment at its bill) must find each other: a payment with no bill can't be shown,
// and used to break the summary. What points at nothing is left out, and a repeated id gets a new one.
function linkData(d) {
  const ids = list => {
    const seen = new Set();
    let last = Math.max(0, ...list.map(x => x.id));
    for (const x of list) { if (seen.has(x.id)) x.id = ++last; seen.add(x.id); }
    return seen;
  };
  const accounts = ids(d.accounts), purchases = ids(d.purchases), banks = ids(d.banks);
  for (const list of [d.categories, d.repayments, d.withdrawals]) ids(list);
  d.payments = d.payments.filter(p => accounts.has(p.account_id));
  d.withdrawals = d.withdrawals.filter(w => accounts.has(w.account_id));
  d.repayments = d.repayments.filter(r => purchases.has(r.purchase_id));
  d.transfers = d.transfers.filter(t => banks.has(t.bank_id));
  for (const a of d.accounts) if (!banks.has(a.bank_id)) a.bank_id = null;  // paid from the main bank
  for (const b of d.banks) if (!accounts.has(b.fee_account_id)) b.fee_account_id = null;
  return d;
}
const recordCount = d => sum(["payments", "repayments", "transfers", "withdrawals"].map(k => Array.isArray(d[k]) ? d[k].length : 0));
function normalizeData(d) {
  const arr = v => Array.isArray(v) ? v.filter(x => x && typeof x === "object" && !Array.isArray(x)) : [];
  const b = d.budget || {}, parts = ["need", "want", "save"].map(k => Math.min(100, Math.max(0, toInt(b[k], -1))));
  return linkData({
    app: "finanxe", format: DATA_FORMAT, owner_name: toStr(d.owner_name),
    created_at: isoOrNull(d.created_at), modified_at: isoOrNull(d.modified_at), last_backup: isoOrNull(d.last_backup),
    ...(isoOrNull(d.exported_at) ? { exported_at: d.exported_at } : {}),
    categories: arr(d.categories).map(c => ({ id: toInt(c.id), name: toStr(c.name), sort: toInt(c.sort),
      bucket: ["need", "want", "save"].includes(c.bucket) ? c.bucket : null })),
    accounts: arr(d.accounts).map(a => ({ id: toInt(a.id), name: toStr(a.name), category_id: toInt(a.category_id),
      kind: ["fixed", "variable", "automatic"].includes(a.kind) ? a.kind : "variable", default_amount: toInt(a.default_amount),
      start_ym: YM_RE.test(a.start_ym) ? a.start_ym : thisYm, end_ym: YM_RE.test(a.end_ym) ? a.end_ym : null,
      sort: toInt(a.sort), note: toStr(a.note), frequency: a.frequency === "yearly" ? "yearly" : "monthly",
      yearly_month: a.yearly_month == null ? null : Math.min(12, Math.max(1, toInt(a.yearly_month, 1))),
      is_savings: flag(a.is_savings), bucket: ["need", "want"].includes(a.bucket) ? a.bucket : null, icon: iconKey(a.icon), one_off: flag(a.one_off), bank_id: idOrNull(a.bank_id),
      due_day: (n => n >= 1 && n <= 31 ? n : null)(toInt(a.due_day, null)), autopay: flag(a.autopay), for_next_month: flag(a.for_next_month),
      goal_total: Math.max(0, toInt(a.goal_total)) || null, goal_ym: YM_RE.test(a.goal_ym) ? a.goal_ym : null, goal_base: Math.max(0, toInt(a.goal_base)) })),
    payments: arr(d.payments).filter(p => YM_RE.test(p.ym)).map(p => ({ account_id: toInt(p.account_id), ym: p.ym, amount: toInt(p.amount),
      paid: flag(p.paid), note: toStr(p.note), extra: toInt(p.extra), extra_note: toStr(p.extra_note) })),
    income: arr(d.income).filter(i => YM_RE.test(i.ym)).map(i => ({ ym: i.ym, amount: toInt(i.amount),
      ...(i.first != null ? { first: Math.min(Math.max(0, toInt(i.first)), Math.max(0, toInt(i.amount))) } : {}) })),
    purchases: arr(d.purchases).map(c => ({ id: toInt(c.id), account_id: idOrNull(c.account_id), person: toStr(c.person),
      description: toStr(c.description), total: toInt(c.total), installments: Math.min(120, Math.max(1, toInt(c.installments, 1))),
      first_month: YM_RE.test(c.first_month) ? c.first_month : thisYm, note: toStr(c.note), created_at: toStr(c.created_at) })),
    repayments: arr(d.repayments).filter(r => DAY_RE.test(r.date)).map(r => ({ id: toInt(r.id), purchase_id: toInt(r.purchase_id),
      date: r.date, amount: toInt(r.amount), note: toStr(r.note) })),
    banks: arr(d.banks).map(x => ({ id: toInt(x.id), name: toStr(x.name), is_main: flag(x.is_main), is_income: flag(x.is_income),
      fee: toInt(x.fee), fee_account_id: idOrNull(x.fee_account_id), closed: flag(x.closed), note: toStr(x.note), sort: toInt(x.sort) })),
    transfers: arr(d.transfers).filter(r => YM_RE.test(r.ym)).map(r => ({ ym: r.ym, bank_id: toInt(r.bank_id), amount: toInt(r.amount),
      done_on: DAY_RE.test(r.done_on) ? r.done_on : todayISO })),
    withdrawals: arr(d.withdrawals).filter(w => DAY_RE.test(w.date) && toInt(w.amount) > 0).map(w => ({ id: toInt(w.id), account_id: toInt(w.account_id),
      date: w.date, amount: toInt(w.amount), note: toStr(w.note) })),
    budget: { on: !!b.on, ...(parts.every(v => v >= 0) && parts[0] + parts[1] + parts[2] === 100
      ? { need: parts[0], want: parts[1], save: parts[2] } : { need: 50, want: 30, save: 20 }) },
    due_next: flag(d.due_next), halves: flag(d.halves), ...readFormat(d), review_done: YM_RE.test(d.review_done) ? d.review_done : null,
    lang: LANGS[d.lang] ? d.lang : null,
  });
}
function migrateIcons(data) {
  let changed = false;
  for (const a of data?.accounts || []) { const k = iconKey(a.icon); if (a.icon !== k) { a.icon = k; changed = true; } }
  return changed;
}

// [name, icon, category, yearly month, is savings], in the current language
const TEMPLATES = [
  [T`Arriendo`, "house", T`Casa`], [T`Dividendo`, "bank", T`Casa`], [T`Gastos comunes`, "building", T`Casa`], [T`Luz`, "light", T`Casa`], [T`Agua`, "water", T`Casa`],
  [T`Gas`, "gas", T`Casa`], [T`Internet`, "internet", T`Casa`], [T`TV / streaming`, "tv", T`Suscripciones`], [T`Celular`, "phone", T`Personal`], [T`Supermercado`, "groceries", T`Casa`],
  [T`Bencina`, "fuel", T`Transporte`], [T`TAG / autopista`, "highway", T`Transporte`], [T`Transporte público`, "bus", T`Transporte`],
  [T`Tarjeta de crédito`, "card", T`Tarjetas`], [T`Colegio / jardín`, "school", T`Educación`], [T`Salud / Isapre`, "health", T`Salud`],
  [T`Seguro`, "insurance", T`Seguros`], [T`Gimnasio`, "gym", T`Personal`], [T`Mascota`, "pet", T`Mascotas`],
  [T`Permiso de circulación`, "car", T`Transporte`, 3], [T`Ahorro`, "savings", T`Ahorro`, 0, true],
];
function newAccount({ name, icon = "other", cat = "General", yearly_month = 0, is_savings = false, goal = 0, from_ym = thisYm, kind = "variable" }) {
  const a = {
    id: nextId(D.accounts), name: name.trim(), category_id: catId(is_savings ? "Ahorro" : cat), kind,
    default_amount: is_savings ? goal : 0, start_ym: from_ym, end_ym: null, sort: nextId(D.accounts), note: "",
    frequency: yearly_month ? "yearly" : "monthly", yearly_month: yearly_month || null, is_savings: is_savings ? 1 : 0, icon,
  };
  D.accounts.push(a);
  return a;
}

// ================================================================ sheets (bottom panels)
// Windows are native modal <dialog>s: the browser makes the rest of the page inert, moves the focus inside and
// closes them with Esc (or the back gesture). Tapping outside closes them too (closedby="any"; where that attribute
// isn't supported yet, a tap on the backdrop reaches the <dialog> itself, never its inner box).
function openSheet(title, html, mount) {
  closeSheet();
  const dlg = document.createElement("dialog");
  dlg.className = "sheet";
  dlg.setAttribute("aria-label", title);
  dlg.setAttribute("closedby", "any");
  setHtml(dlg, `<div class="sheet-in"><button class="x" aria-label="${T`Cerrar`}">✕</button><h2>${esc(title)}</h2>${html}</div>`);
  document.body.append(dlg);
  dlg.addEventListener("click", e => { if (e.target === dlg || e.target.closest(".x")) dlg.close(); });
  dlg.addEventListener("close", () => { if ($("#toast").parentNode === dlg) document.body.append($("#toast")); dlg.remove(); document.body.style.overflow = ""; });
  document.body.style.overflow = "hidden";
  dlg.showModal();
  mount?.(dlg);
  return dlg;
}
function closeSheet() { $("dialog.sheet[open]")?.close(); }
// Format amounts while typing: 45000 → $45.000. With cents, only when leaving the box: reformatting mid-typing would
// swallow the decimal mark ("12," → "12,00 €").
const formatAmountBox = e => {
  if (!e.target.matches("input.money")) return;
  const v = parseAmt(e.target.value);
  e.target.value = v == null ? "" : money(v);
};
// without decimals every keystroke counts as a digit, as always: "45.0" on the way to "45.000" is 450, not 45
document.addEventListener("input", e => {
  if (decimals() || !e.target.matches("input.money")) return;
  const d = e.target.value.replace(/\D/g, "");
  e.target.value = d === "" ? "" : money(+d);
});
document.addEventListener("focusout", e => { if (decimals()) formatAmountBox(e); });
const monthOptions = (sel, from = -12, to = 14) => [...new Set([...Array.from({ length: to - from + 1 }, (_, i) => ymAdd(thisYm, from + i)), sel].filter(Boolean))].sort()
  .map(ym => `<option value="${ym}" ${ym === sel ? "selected" : ""}>${ymLabel(ym)}</option>`).join("");

// ================================================================ UI state
const state = { view: "month", ym: thisYm, day: todayISO, step: 1, picked: new Set([T`Luz`, T`Agua`, T`Internet`, T`Celular`, T`Supermercado`]) };
let installEvt = null;
const UA = navigator.userAgent;
// iPadOS reports itself as a Mac: a Mac with a touch screen is an iPad
const isIPad = /iPad/.test(UA) || (/Macintosh/.test(UA) && navigator.maxTouchPoints > 1);
const isIOS = isIPad || /iPhone|iPod/.test(UA);
// the share icon each system uses: Apple's box with an arrow (iPhone, iPad, Mac), the three joined dots elsewhere
const SHARE_ICON = isIOS || /Macintosh/.test(UA) ? "share-apple" : "share";
const isMacSafari = !isIOS && /Macintosh/.test(UA) && /Safari\//.test(UA) && !/Chrome|Chromium|Edg|Firefox|OPR/.test(UA);
const standalone = () => matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
// Firefox on a computer can't install web apps; everywhere else there is a way (a prompt, or a menu)
const canInstall = () => !standalone() && !(/Firefox\//.test(UA) && !/Android/.test(UA));
addEventListener("beforeinstallprompt", e => { e.preventDefault(); installEvt = e; if (state.view === "more" || !D) render(); });
addEventListener("appinstalled", () => { installEvt = null; });
// iPhone/iPad keep each browser's data and the installed app's apart: what was entered in the browser moves with a backup
const iosMove = () => isIOS && !standalone() && !!D?.accounts?.length;

function go(view) { state.view = view; state.settled = null; closeSheet(); render(); scrollTo(0, 0); }
$$("#tabs button").forEach(b => b.onclick = () => go(b.dataset.v));

function render() {
  if (window.FX_UNSUPPORTED) return;  // check.js's message stays (an install prompt event must not draw over it)
  readToday();
  if (state.ym === state.day.slice(0, 7)) state.ym = thisYm;  // it was showing the current month: it still does
  state.day = todayISO;
  if (state.readError) return viewReadError();  // never the welcome: there may be data that couldn't be read
  const onboarding = !D || state.view === "welcome";
  document.body.classList.toggle("no-nav", onboarding);
  $("#tabs").hidden = onboarding;
  $$("#tabs button").forEach(b => { const on = b.dataset.v === state.view; b.classList.toggle("on", on); if (on) b.setAttribute("aria-current", "page"); else b.removeAttribute("aria-current"); });
  $("#who").textContent = D?.owner_name ? T`Cuentas de ${D.owner_name}` : "";
  if (D) {
    const overdueCount = D.purchases.filter(c => c.person).map(c => loanStatus(c)).filter(c => c.overdue > 0).length;
    setHtml($("#dot"), overdueCount ? ` <span class="dot">${overdueCount}</span>` : "");
    setHtml($("#newsdot"), newsSeen() < NEWS_ID ? ` <span class="dot new" role="img" aria-label="${T`Novedades`}"></span>` : "");
  }
  ({ welcome: viewWelcome, month: viewMonth, summary: viewSummary, loans: viewLoans, more: viewMore })[onboarding ? "welcome" : state.view]();
}

// A new day with the app open: draw again, unless something is being typed or a window is open (then, a minute later).
function freshDay() {
  readToday();
  if (!D || state.readError || state.day === todayISO || $("dialog.sheet[open]") || document.activeElement?.matches("input, select")) return;
  render();
}
document.addEventListener("visibilitychange", () => { if (!document.hidden) freshDay(); });
setInterval(freshDay, 60000);  // left open and in view, nothing else tells

// The data couldn't be read. It's still there, so nothing can be entered (it would be saved over it) until it can.
function viewReadError() {
  document.body.classList.add("no-nav");
  $("#tabs").hidden = true;
  setHtml($("#app"), `<div class="welcome"><div class="card" role="alert"><h1>${T`No se pudieron leer tus datos`}</h1>
    <p>${T`No se borró nada. Suele arreglarse al intentar otra vez, o al cerrar Finanxe y volver a abrirla.`}</p>
    <button class="btn primary big" id="retry">${T`Intentar otra vez`}</button></div></div>`);
  $("#retry").onclick = () => location.reload();
}

// ================================================================ WHAT'S NEW
// Never in the way: a dot on "Más" says there's something new, and it goes away on opening the list (the first row of
// "Más"), which keeps the last three sets, newest first. A new set, with the next id, only for what people will notice,
// not for every version. A device that starts with no data (a new install) takes the current id at once: no dot, though
// the list is there. The demo never shows the dot.
const NEWS = [
  { id: 2, date: "2026-12-30", items: [
    ["savings", T`<b>Te quedarían</b>: mientras falte algo por anotar, lo que te queda ya lo descuenta. Por eso puede verse más bajo que antes.`],
    ["receipt", T`<b>Por pagar</b>: primero lo que vence antes; lo que no tiene fecha, por categoría. Las pagadas, abajo. Ordena tus categorías en <b>Más</b>.`],
    ["house", T`<b>Categorías</b>: elige la de cada cuenta o crea la tuya. En la regla 50/30/20, cada cuenta puede ser necesidad o gusto.`],
    ["savings", T`<b>Ahorro</b> aparte: se agrega con <b>+ Ahorro</b>, no como una cuenta más.`],
    ["taxes", T`<b>Resumen</b> ahora tiene dos vistas, el mes y el año, y cambias de mes o de año con las flechas.`],
    ["travel", T`<b>País e idioma</b>: elige tu país en <b>Más</b> y tus montos y fechas se escriben como ahí. La app también está en portugués.`],
    ["phone", T`<b>Tu opinión</b>: cuéntanos qué mejorarías, desde <b>Más</b>.`],
  ] },
  { id: 1, date: "2026-12-28", items: [
    ["store", T`<b>Más íconos</b> para tus cuentas: tiendas, seguros, créditos, impuestos, suscripciones y más. Al elegir uno, ves su nombre.`],
    ["insurance", T`<b>Montos fijos</b>: marca una cuenta o un ahorro como fijo y cada mes viene anotado con el último monto. Si cambia, solo corriges el monto.`],
    ["groceries", T`<b>Para el mes siguiente</b>: marca lo que compras a fin de mes para el mes que viene, como el supermercado.`],
    ["bank", T`<b>Quincenas</b>: si tus ingresos llegan dos veces al mes, actívalo en <b>Más</b> y anota cuánto llega en cada pago.`],
    ["savings", T`<b>Monedas</b>: además del peso chileno, puedes usar la moneda de cualquier país de habla hispana o el euro, con o sin decimales. Cámbiala en <b>Más</b>.`],
  ] },
];
const NEWS_ID = NEWS[0].id;
const newsSeen = () => { if (DEMO) return NEWS_ID; try { return +localStorage.getItem("fx-news") || 0; } catch { return NEWS_ID; } };
const markNewsSeen = () => { if (!DEMO) try { localStorage.setItem("fx-news", String(NEWS_ID)); } catch {} };
const newsDate = n => new Date(`${n.date}T12:00`).toLocaleDateString(LOCALE, { day: "numeric", month: "long", year: "numeric" });
const newTag = () => `<span class="tag new">${T`Nuevo`}</span>`;
function showNews() {
  const seen = newsSeen();
  openSheet(T`Novedades`, NEWS.slice(0, 3).map((n, i) => `<details class="newsset" ${i ? "" : "open"}><summary>${newsDate(n)} ${n.id > seen ? newTag() : ""}</summary>
      <ul class="news">${n.items.map(([ic, text]) => `<li>${accIcon(ic)}<p>${text}</p></li>`).join("")}</ul></details>`).join("")
    + `<button class="btn primary big" id="newsok">${T`Entendido`}</button>`, sh => {
    $("#newsok", sh).onclick = closeSheet;
    // one open at a time, so the list stays short
    const sets = $$(".newsset", sh);
    sets.forEach(d => d.ontoggle = () => {
      if (!d.open) return;
      sets.forEach(x => { if (x !== d) x.open = false; });
      $("summary", d).scrollIntoView({ block: "nearest" });
    });
  });
  markNewsSeen();
  setHtml($("#newsdot"), "");
  $("#news .tag")?.remove();
}

// ================================================================ WELCOME
// ---- tour: four cards on how to use it (after the welcome, and from More → Help)
function tour(i = 0) {
  const steps = [
    ["calendar", T`Anota lo que pagas`, T`En <b>Mes</b> está cada cuenta. Escribe cuánto pagaste y toca <b>Pagado</b>. El número en gris es lo del mes pasado: si es igual, solo toca <b>Pagado</b>.`],
    ["chart", T`Mira cómo vas`, T`Arriba ves tu <b>ingreso</b>, lo que <b>gastaste</b> y lo que <b>te queda</b>. En <b>Resumen</b> comparas con otros meses y ves en qué se te va más.`],
    ["people", T`Lo que prestas`, T`En <b>Préstamos</b> anota lo que prestas, en cuotas o para pagar en una fecha, y cada pago que recibes. Así sabes quién está al día.`],
    ["save", T`Guarda una copia`, T`Lo que anotas vive <b>solo en este dispositivo</b>. Si se pierde, se rompe o se borra, solo una copia te lo devuelve.`, [
      T`<b>Más → Guardar copia</b> crea un archivo con todo.`,
      T`Guárdalo <b>fuera de este dispositivo</b>: Drive, iCloud, WhatsApp o correo.`,
      T`Si quieres, ponle <b>contraseña</b>: nadie más podrá abrirlo. Si la olvidas, tú tampoco.`]],
  ];
  const [ic, title, text, list] = steps[i], last = i === steps.length - 1;
  openSheet(T`Cómo se usa`, `<div class="tour"><div class="hero">${svg(ic)}</div><h3>${title}</h3><p>${text}</p>
    ${list ? `<ol class="tour-list">${list.map(x => `<li>${x}</li>`).join("")}</ol>` : ""}
    <div class="steps">${steps.map((_, k) => `<i class="${k <= i ? "on" : ""}"></i>`).join("")}</div>
    <div class="row-btns">${i ? `<button class="btn" id="tback">${T`Atrás`}</button>` : `<button class="btn" id="tskip">${T`Saltar`}</button>`}
      <button class="btn primary" style="flex:1" id="tnext">${last ? T`Entendido` : T`Siguiente`}</button></div></div>`, sh => {
    $("#tnext", sh).onclick = () => last ? closeSheet() : tour(i + 1);
    if ($("#tback", sh)) $("#tback", sh).onclick = () => tour(i - 1);
    if ($("#tskip", sh)) $("#tskip", sh).onclick = closeSheet;
    $("#tnext", sh).focus();
  });
}
// language: chosen once (first screen) and kept on the device and in the data; switch any time in More
async function chooseLang(l) {
  if (!LANGS[l]) return;
  if (DEMO) { if (l !== LANG) location.search = "?demo=" + l; return; }
  rememberLang(l); state.langPicked = true;
  if (D && D.lang !== l) { D.lang = l; await save(); }
  if (l !== LANG) location.reload();
  else render();
}
function wireLang() { $$("#lang button, [data-lang]").forEach(b => b.onclick = () => chooseLang(b.dataset.v || b.dataset.lang)); }
function viewLangPick() {
  // shown in every language: nothing is chosen yet
  setHtml($("#app"), `<div class="welcome"><div class="card"><div class="hero"><img src="icon.svg" alt="" width="84" height="84"></div>
    <h1 style="text-align:center">Idioma · Language</h1>
    <div class="row-btns" style="flex-direction:column;gap:14px;margin-top:10px">
      ${Object.entries(LANGS).map(([k, n]) => `<button class="btn primary big" data-lang="${k}" lang="${k}">${n}</button>`).join("")}</div>
    <p class="muted" style="text-align:center;margin:16px 0 0"><span lang="es">Puedes cambiarlo después en Más.</span><br><span lang="en">You can change it later in More.</span><br><span lang="pt">Você pode mudar depois em Mais.</span></p></div></div>`);
  wireLang();
}
function viewWelcome() {
  if (!LANG_CHOSEN && !state.langPicked) return viewLangPick();
  if (!state.installSeen && canInstall()) return viewInstallFirst();
  const p = state.step, steps = `<div class="steps">${[1, 2, 3].map(i => `<i class="${i <= p ? "on" : ""}"></i>`).join("")}</div>`;
  let h = `<div class="welcome">${steps}`;
  if (p === 1) {
    h += `<div class="card"><div style="display:flex;justify-content:flex-end">${langSwitch()}</div><div class="hero"><img src="icon.svg" alt="" width="84" height="84"></div><h1 style="text-align:center">${T`¡Hola!`}</h1>
      <p style="font-size:20px;text-align:center">${T`Finanxe te ayuda a anotar <b>las cuentas que pagas cada mes</b> y ver en qué se te va el dinero.`}</p>
      <p style="text-align:center" class="muted">${T`Todo queda guardado <b>solo en este dispositivo</b>. Nada se envía a internet.`}</p>
      <div class="field"><label for="name">${T`¿Cómo te llamas? (opcional)`}</label><input id="name" type="text" autocomplete="given-name" placeholder="${T`Ej.: Carmen`}" value="${esc(state.owner_name || "")}"></div>
      <button class="btn primary big" id="next">${T`Empezar`}</button>
      <p style="text-align:center;margin:18px 0 0"><button class="btn small" id="open">${T`Ya tengo una copia guardada`}</button></p>
      ${isIOS && standalone() ? `<p class="sub" style="text-align:center;margin:8px 0 0">${T`¿Ya usabas Finanxe en el navegador? Abre aquí la copia que guardaste.`}</p>` : ""}</div>`;
  } else if (p === 2) {
    const chip = ([n, ic]) => `<button class="chip ${state.picked.has(n) ? "on" : ""}" aria-pressed="${state.picked.has(n)}" data-n="${esc(n)}">${accIcon(ic)}${esc(n)}</button>`;
    h += `<div class="card"><h1>${T`¿Qué cuentas pagas?`}</h1><p class="sub">${T`Toca las que pagas. Después puedes agregar o quitar las que quieras.`}</p>
      <div class="chips">${TEMPLATES.filter(t => !t[4]).map(chip).join("")}</div>
      <div class="field" style="margin-top:16px"><label for="other">${T`¿Otra? Escríbela y toca Agregar`}</label><div style="display:flex;gap:10px"><input id="other" type="text" placeholder="${T`Ej.: Clases de piano`}"><button class="btn add" id="addother">${T`Agregar`}</button></div></div>
      ${[...state.picked].filter(n => !TEMPLATES.some(t => t[0] === n)).map(n => `<span class="tag" style="margin:0 6px 6px 0;display:inline-block;font-size:14px">${esc(n)}</span>`).join("")}
      <div class="field" style="margin-top:16px"><span>${T`¿Y ahorras algo cada mes?`}</span><div class="chips">${TEMPLATES.filter(t => t[4]).map(chip).join("")}</div></div>
      <div class="row-btns" style="margin-top:12px"><button class="btn" id="back">${T`Atrás`}</button><button class="btn primary" style="flex:1" id="next">${T`Siguiente (${state.picked.size})`}</button></div></div>`;
  } else {
    if (!pending) pending = formatOf(guessCountry());
    h += `<div class="card"><h1>${T`¿Cuál es tu ingreso mensual?`}</h1><p class="sub">${T`Tu sueldo u otros ingresos. Sirve para saber cuánto te queda. Puedes dejarlo en blanco.`}</p>
      ${formatFields()}
      <div class="field"><input id="income" class="money" aria-label="${T`¿Cuál es tu ingreso mensual?`}" inputmode="${amtMode()}" placeholder="${money(0)}" value="${state.income_amt ? money(state.income_amt) : ""}"></div>
      <div class="row-btns"><button class="btn" id="back">${T`Atrás`}</button><button class="btn primary" style="flex:1" id="next">${T`Empezar`}</button></div></div>`;
  }
  setHtml($("#app"), h + "</div>");
  if ($("#back")) $("#back").onclick = () => { state.step--; render(); };
  wireLang();
  if (p === 1) {
    $("#next").onclick = () => { state.owner_name = $("#name").value.trim(); state.step = 2; render(); };
    $("#open").onclick = () => $("#filein").click();
  }
  if (p === 2) {
    $$(".chip").forEach(c => c.onclick = () => { const n = c.dataset.n; state.picked.has(n) ? state.picked.delete(n) : state.picked.add(n); render(); });
    const add = () => { const v = $("#other").value.trim(); if (v) { state.picked.add(v); render(); } };
    $("#addother").onclick = add;
    $("#other").onkeydown = e => { if (e.key === "Enter") add(); };
    $("#next").onclick = () => { if (!state.picked.size) return toast(T`Elige al menos una cuenta`); state.step = 3; render(); };
  }
  if (p === 3) {
    wireFormat((patch, typed) => {
      const box = $("#income"), amount = parseAmt(box.value), before = unit();
      if (patch.country) state.fmtOpen = undefined;
      pending = { ...pending, ...patch };
      state.income_amt = amount == null ? null : Math.round(amount * unit() / before);  // the same figure, in the new unit
      if (!typed) return render();
      box.placeholder = money(0); box.value = amount == null ? "" : money(amount);
    });
  }
  if (p === 3) $("#next").onclick = async () => {
    D = emptyData(); D.owner_name = state.owner_name || "";
    for (const n of state.picked) {
      const t = TEMPLATES.find(x => x[0] === n);
      newAccount(t ? { name: n, icon: t[1], cat: t[2], yearly_month: t[3] || 0, is_savings: !!t[4] } : { name: n });
    }
    const inc = parseAmt($("#income").value);
    if (inc) D.income.push({ ym: thisYm, amount: inc });
    await save();
    state.view = "month"; render();
    tour();
  };
}

// ================================================================ MONTH
// First month with records: the tablet starts in the month it's first used. Going forward is automatic (accounts
// carry on); going back is explicit, one month at a time (addPrevMonth).
const firstMonth = () => D.accounts.reduce((m, a) => a.start_ym < m ? a.start_ym : m, thisYm);
function viewBeforeStart(ym) {
  const first = firstMonth(), prev = ymAdd(first, -1);
  let h = `<div class="monthnav"><button class="btn" id="prev" aria-label="${T`Mes anterior`}" ${ym === prev ? "disabled" : ""}>‹</button><h1>${ymLabel(ym)}</h1><button class="btn" id="next" aria-label="${T`Mes siguiente`}">›</button></div>
    <div class="card empty"><div class="e">${svg("calendar")}</div>
      <p>${T`Tu registro empieza en <b>${ymLabel(first)}</b>.`}</p>`;
  h += ym === prev
    ? `<p class="sub">${T`Si quieres anotar también ${monIn(+prev.slice(5) - 1)}, agrégalo: empieza con las mismas cuentas de ${monIn(+first.slice(5) - 1)} y quitas o sumas las que quieras.`}</p>
       <button class="btn primary big" id="addprev">${T`Agregar ${ymLabel(prev)}`}</button>`
    : `<p class="sub">${T`Los meses anteriores se agregan uno por uno, empezando por ${ymIn(prev)}.`}</p>
       <button class="btn primary big" id="goprev">${T`Ir a ${ymLabel(prev)}`}</button>`;
  setHtml($("#app"), h + `<p style="text-align:center;margin-top:16px"><button class="btn" id="today">${T`Volver a ${MONTHS[now.getMonth()]}`}</button></p></div>`);
  const goYm = m => { state.ym = m; render(); };
  $("#prev").onclick = () => goYm(ymAdd(ym, -1));
  $("#next").onclick = () => goYm(ymAdd(ym, 1));
  $("#today").onclick = () => goYm(thisYm);
  if ($("#goprev")) $("#goprev").onclick = () => goYm(prev);
  if ($("#addprev")) $("#addprev").onclick = () => addPrevMonth();
}
function addPrevMonth() {
  const first = firstMonth(), prev = ymAdd(first, -1);
  const base = D.accounts.filter(a => a.start_ym === first && !a.one_off).sort((a, b) => (a.is_savings - b.is_savings) || a.sort - b.sort);
  const picked = new Set(base.map(a => a.id)), extra = [];
  openSheet(T`Agregar ${ymLabel(prev)}`, `<p class="sub">${T`Estas son las cuentas de ${ymIn(first)}. Quita las que no pagabas en ${monIn(+prev.slice(5) - 1)} y suma las que falten.`}</p>
    <div class="chips" id="pk"></div>
    <div class="field" style="margin-top:16px"><label for="other">${T`¿Otra? Escríbela y toca Agregar`}</label><div style="display:flex;gap:10px"><input id="other" type="text" placeholder="${T`Ej.: Clases de piano`}"><button class="btn add" id="addother">${T`Agregar`}</button></div></div>
    <button class="btn primary big" id="ok">${T`Agregar ${ymLabel(prev)}`}</button>`, sh => {
    const paint = () => {
      setHtml($("#pk", sh), base.map(a => `<button class="chip ${picked.has(a.id) ? "on" : ""}" aria-pressed="${picked.has(a.id)}" data-id="${a.id}">${accIcon(a.icon)}${esc(a.name)}</button>`).join("") +
        extra.map((n, i) => `<button class="chip on" aria-pressed="true" data-x="${i}">${accIcon(TEMPLATES.find(t => t[0].toLowerCase() === n.toLowerCase())?.[1] || "other")}${esc(n)}</button>`).join(""));
      $$("[data-id]", sh).forEach(c => c.onclick = () => { const id = +c.dataset.id; picked.has(id) ? picked.delete(id) : picked.add(id); paint(); });
      $$("[data-x]", sh).forEach(c => c.onclick = () => { extra.splice(+c.dataset.x, 1); paint(); });
    };
    paint();
    const add = () => { const v = $("#other", sh).value.trim(); if (v && !extra.includes(v)) extra.push(v); $("#other", sh).value = ""; paint(); };
    $("#addother", sh).onclick = add;
    $("#other", sh).onkeydown = e => { if (e.key === "Enter") add(); };
    $("#ok", sh).onclick = () => {
      if (!picked.size && !extra.length) return toast(T`Elige al menos una cuenta`);
      for (const a of base) if (picked.has(a.id)) a.start_ym = prev;
      for (const n of extra) {
        const tpl = TEMPLATES.find(t => t[0].toLowerCase() === n.toLowerCase());
        newAccount(tpl ? { name: n, icon: tpl[1], cat: tpl[2], yearly_month: tpl[3] || 0, is_savings: !!tpl[4], from_ym: prev } : { name: n, from_ym: prev });
      }
      save(); closeSheet(); state.ym = prev; render(); toast(T`${ymLabel(prev)} agregado: anota lo que pagaste`);
    };
  });
}
// ---- due dates: label for a bill of month `ym` (null if it has no due day, or it's paid)
function dueInfo(a, ym) {
  if (!a.due_day || a.is_savings || a.one_off) return null;
  const dym = D.due_next ? ymAdd(ym, 1) : ym, y = +dym.slice(0, 4), m = +dym.slice(5), day = Math.min(a.due_day, new Date(y, m, 0).getDate());
  const other = dym !== ym, mon = monIn(m - 1);
  const diff = Math.round((new Date(y, m - 1, day) - new Date(now.getFullYear(), now.getMonth(), now.getDate())) / 864e5);
  if (a.autopay) return { diff, cls: "auto", label: other ? T`automático el ${day} de ${mon}` : T`automático el ${day}` };
  if (pay(a.id, ym)?.paid) return null;
  if (diff < 0) return { diff, cls: "late", label: diff === -1 ? T`venció ayer` : T`venció hace ${-diff} días` };
  if (diff === 0) return { diff, cls: "late", label: T`vence hoy` };
  if (diff === 1) return { diff, cls: "soon", label: T`vence mañana` };
  if (diff <= 5) return { diff, cls: "soon", label: T`vence en ${diff} días` };
  return { diff, cls: "later", label: other ? T`vence el ${day} de ${mon}` : T`vence el ${day}` };
}
// The month's bills in order. Still to pay: the ones paid by hand with a date, the most urgent first; then the automatic ones,
// by date; then the ones without a date, by category. Already paid: by category, to find the one to correct.
function billOrder(bills, ym, done) {
  const cat = a => catOfAccount(a)?.sort ?? Infinity;
  return bills.map((a, i) => { const d = done.has(a.id) ? null : dueInfo(a, ym); return { a, i, group: !d ? 2 : d.cls === "auto" ? 1 : 0, diff: d ? d.diff : 0, cat: cat(a) }; })
    .sort((x, y) => x.group - y.group || x.diff - y.diff || (x.cat < y.cat ? -1 : x.cat > y.cat ? 1 : x.i - y.i)).map(x => x.a);
}
const dueTag = di => di ? `<span class="due due-${di.cls}">${di.label}</span>` : "";
// How much more to save each month, as a first offer: 1% of the income in round steps for the currency (5.000 Chilean
// pesos, 5 euros); without an income, a small part of the currency's example goal (10.000 Chilean pesos, 25 euros).
function savingsStep(inc) {
  const c = CURRENCIES[currency()], round = 5 * c.step * unit();
  return Math.max(round, Math.round((inc ? inc * 0.01 : c.ex * unit() / 60) / round) * round);
}
// ---- the monthly review: once, when the current month starts, how last month went and a small step up in savings
function reviewCard(ym) {
  const prev = ymAdd(ym, -1);
  if (ym !== thisYm || D.review_done === ym || prev < firstMonth()) return "";
  const spent = spentIn(prev);
  if (!spent) return "";
  const before = spentIn(ymAdd(prev, -1)), inc = incomeFor(prev).amount;
  const saved = sum(D.payments.filter(p => p.ym === prev && acc(p.account_id)?.is_savings).map(p => p.amount));
  const dp = before ? Math.round((spent - before) / before * 100) : 0, sp = inc ? Math.round(saved / inc * 100) : null;
  const savs = activeAccounts(ym).filter(a => a.is_savings), step = savingsStep(inc);
  const m = monIn(+prev.slice(5) - 1), now_ = monIn(+ym.slice(5) - 1);
  const vs = dp ? ` (${dp > 0 ? "▲" : "▼"} ${T`${Math.abs(dp)}% vs ${monIn(+ymAdd(prev, -1).slice(5) - 1)}`})` : "";
  const savedTxt = !saved ? T`no ahorraste` : sp != null ? T`guardaste <b>${money(saved)}</b>, el ${sp}% de tu ingreso` : T`guardaste <b>${money(saved)}</b>`;
  // closed until it's asked for: open, it would push the bills off the first screen of a phone
  return `<details class="card review" id="review" ${state.reviewOpen ? "open" : ""}><summary><h2>${T`Cómo te fue en ${m}`}</h2></summary>
    <p>${T`Gastaste <b>${money(spent)}</b>${vs} y ${savedTxt}.`}</p>
    ${savs.map(a => ({ a, g: goalStatus(a, ym) })).filter(x => x.g).map(x => `<p><b>${esc(x.a.name)}:</b> ${goalText(x.g)}${goalBar(x.g, false)}</p>`).join("")}
    <p><b>${savs.length ? T`¿Subes tu ahorro desde ${now_}?` : T`¿Empiezas a ahorrar desde ${now_}?`}</b> ${T`Subir poco a poco casi no se nota en el mes, y en un año suma.`}</p>
    <div class="ask"><input id="rvamt" class="money" inputmode="${amtMode()}" value="${money(step)}" aria-label="${T`Cuánto más al mes`}">
      <span>${savs.length ? T`más al mes en ${savs.length > 1 ? `<select id="rvacc" aria-label="${T`¿En qué ahorro?`}">${savs.map(a => `<option value="${a.id}">${esc(a.name)}</option>`).join("")}</select>` : `<b>${esc(savs[0].name)}</b>`}` : T`al mes`}</span>
      <button class="btn primary" id="rvyes">${savs.length ? T`Sí, subir` : T`Sí, empezar`}</button><button class="btn" id="rvno">${T`Ahora no`}</button></div></details>`;
}
// Fixed bills (insurance, a plan, the bank fee) come already written in the current month: their suggestion (what was
// really paid last time) becomes the amount, unpaid. It stays editable; 0 means "doesn't apply" and emptying it brings
// the suggestion back. Only the current month: past months keep what was written, later ones aren't open yet.
function fillFixed(ym) {
  if (ym !== thisYm) return;
  let n = 0;
  for (const a of activeAccounts(ym)) {
    if (a.kind !== "fixed" || a.one_off || pay(a.id, ym)) continue;
    // the last amount entered, even if a month or more was skipped (the app not opened), so it never has to be typed
    // again; a bank fee keeps its fee. A fixed saving (taken from the pay) repeats what was last saved, its monthly goal
    // only when there's nothing yet.
    const last = D.payments.filter(x => x.account_id === a.id && x.ym < ym && x.amount > 0).sort((x, y) => y.ym.localeCompare(x.ym))[0]?.amount;
    const v = a.is_savings ? last || suggested(a, ym) : suggested(a, ym) || last;
    if (v > 0) { D.payments.push({ account_id: a.id, ym, amount: v, paid: 0, note: "", extra: 0, extra_note: "" }); n++; }
  }
  if (n && !DEMO) save();  // the demo keeps them in memory: saving there would undo
}
function viewMonth() {
  if (state.ym < firstMonth()) return viewBeforeStart(state.ym);
  fillFixed(state.ym);
  const ym = state.ym, accs = activeAccounts(ym);
  const bills = accs.filter(a => !a.is_savings && !a.one_off), savings = accs.filter(a => a.is_savings), oneOffs = accs.filter(a => a.one_off);
  const loans = D.purchases.filter(c => c.person).map(c => loanStatus(c, ym)).filter(c => c.balance > 0 && c.due_now > 0);
  let h = `<div class="monthnav"><button class="btn" id="prev" aria-label="${T`Mes anterior`}">‹</button><h1>${ymLabel(ym)}</h1><button class="btn" id="next" aria-label="${T`Mes siguiente`}">›</button></div>`;
  if (ym !== thisYm) h += `<p style="text-align:center;margin:-6px 0 16px"><button class="btn small" id="today">${T`Volver a ${MONTHS[now.getMonth()]}`}</button></p>`;
  // One notice at a time, the most pressing first, so the bills stay near the top.
  const notes = {};
  const daysSinceBackup = D.last_backup ? Math.floor((Date.now() - Date.parse(D.last_backup)) / 864e5) : null;
  // backup and install reminders are about the device, not the month: only in the current month
  if (ym === thisYm && D.payments.length >= 5 && (daysSinceBackup == null || daysSinceBackup >= 30) && !(iosMove() && !localStorage.getItem("fx-no-install")))
    notes.backup = `<div class="banner"><span class="ic c-white">${svg("save")}</span><span class="t">${daysSinceBackup == null ? T`Aún no guardas una copia de tus datos.` : T`Hace ${daysSinceBackup} días que no guardas una copia.`} ${T`Si pierdes o cambias tu dispositivo, la copia te salva.`}</span><button class="btn small dark" id="backup">${T`Guardar copia`}</button></div>`;
  if (ym === thisYm && !DEMO && !standalone() && !localStorage.getItem("fx-no-install"))
    notes.install = `<div class="banner" style="background:var(--paper)"><span class="ic c-white">${svg("install")}</span><span class="t">${iosMove() ? T`En iPhone y iPad, la app instalada empieza vacía: no ve lo que anotaste aquí en el navegador. Guarda una copia, instala Finanxe y abre la copia en la app.` : T`Instala Finanxe en tu pantalla de inicio para abrirla como una app y que tus datos queden seguros.`}</span>${iosMove() ? `<button class="btn small" id="backup2">${T`Guardar copia`}</button>` : ""}<button class="btn small primary" id="install">${T`Cómo instalar`}</button><button class="btn small" id="noinstall">${T`Ahora no`}</button></div>`;
  const pym = ymAdd(ym, -1), skipped = (a, m) => { const p = pay(a.id, m); return p && !p.paid && p.amount === 0; };
  const prevLeft = D.due_next && pym >= firstMonth() ? activeAccounts(pym).filter(a => !a.is_savings && !a.one_off && !skipped(a, pym)).map(a => ({ a, di: dueInfo(a, pym), prev: true })).filter(x => x.di && x.di.cls !== "auto") : [];
  const urgent = prevLeft.concat(bills.filter(a => !skipped(a, ym)).map(a => ({ a, di: dueInfo(a, ym) })).filter(x => x.di && x.di.cls !== "auto" && x.di.diff <= 7)).sort((x, y) => x.di.diff - y.di.diff);
  if (urgent.length) {
    const late = urgent.filter(x => x.di.diff < 0).length;
    notes.urgent = `<div class="banner" style="background:${late ? "var(--alarm)" : "var(--yellow)"}"><span class="ic c-white">${svg("receipt")}</span><span class="t"><b>${prevLeft.length && !late ? (prevLeft.length === 1 ? T`De ${monIn(+pym.slice(5) - 1)} te falta 1 cuenta` : T`De ${monIn(+pym.slice(5) - 1)} te faltan ${prevLeft.length} cuentas`) : late ? `${late === 1 ? T`Tienes 1 cuenta vencida` : T`Tienes ${late} cuentas vencidas`}${urgent.length > late ? T` y ${urgent.length - late} por vencer` : ""}` : urgent.length === 1 ? T`Te toca 1 cuenta esta semana` : T`Te tocan ${urgent.length} cuentas esta semana`}:</b> ${urgent.map(x => `${x.prev && urgent.some(y => !y.prev) ? T`${esc(x.a.name)} de ${monIn(+pym.slice(5) - 1)}` : esc(x.a.name)} (${x.di.label})`).join(", ")}</span>${prevLeft.length ? `<button class="btn small" id="goprevm">${T`Ir a ${monIn(+pym.slice(5) - 1)}`}</button>` : ""}</div>`;
  }
  h += notes.urgent || notes.backup || notes.install || reviewCard(ym);
  h += `<div id="summary"></div>`;

  h += `<div class="section-title"><h2>${T`Cuentas del mes`}</h2><span class="spacer"></span><button class="btn small add" id="addacc">${T`+ Cuenta`}</button></div>`;
  const done = new Set(bills.filter(a => pay(a.id, ym)?.paid || skipped(a, ym)).map(a => a.id)), byDue = billOrder(bills, ym, done);
  // what's still to pay goes first. The order and who is in each group are decided on arriving at the month, not on each tap: a bill just
  // marked paid stays where it is until the next visit, so nothing moves under the finger
  if (state.settled?.data !== D || state.settled.key !== ym + todayISO)
    state.settled = { data: D, key: ym + todayISO, ids: done,
      rows: new Set(bills.filter(a => pay(a.id, ym)?.paid).map(a => a.id)), order: byDue.map(a => a.id) };
  const place = a => { const i = state.settled.order.indexOf(a.id); return i < 0 ? Infinity : i; };  // one just added, last
  byDue.sort((x, y) => place(x) < place(y) ? -1 : place(x) > place(y) ? 1 : 0);
  const groups = [[T`Por pagar`, byDue.filter(a => !state.settled.ids.has(a.id))], [T`Pagadas`, byDue.filter(a => state.settled.ids.has(a.id))]].filter(([, list]) => list.length);
  // on a phone, what was already paid on arriving takes one row: nothing left to do there, only to correct it. All the
  // boxes are as wide as the longest amount, so they line up
  const chars = Math.max(8, ...bills.filter(a => state.settled.rows.has(a.id)).map(a => money(pay(a.id, ym)?.amount || 0).length));
  h += bills.length ? groups.map(([name, list]) => `${groups.length > 1 ? `<h3 class="group">${name}</h3>` : ""}<div class="bills" style="--chars:${chars}">${list.map(a => billCard(a, ym, state.settled.rows.has(a.id))).join("")}</div>`).join("")
    : `<div class="card empty"><div class="e">${svg("receipt")}</div><p>${T`No hay cuentas este mes.`}</p><button class="btn primary" id="addacc2">${T`Agregar una cuenta`}</button></div>`;

  // saving isn't a bill: it's added from its own section, with its own form
  h += `<div class="section-title"><h2>${svg("savings")} ${T`Ahorro`}</h2><span class="spacer"></span><button class="btn small add" id="addsav">${T`+ Ahorro`}</button></div>
    ${savings.length ? `<div class="bills">${savings.map(a => billCard(a, ym)).join("")}</div>` : `<p class="sub">${T`Guarda algo cada mes, para una meta o para emergencias.`}</p>`}`;
  h += `<div class="section-title"><h2>${svg("receipt")} ${T`Otros gastos de este mes`}</h2><span class="spacer"></span><button class="btn small add" id="oneoff">${T`+ Agregar gasto`}</button></div>
    ${oneOffs.length ? "" : `<p class="sub">${T`Algo que no se repite: un regalo, un arreglo, un viaje. Se muestra aparte para que no confunda tus meses normales.`}</p>`}
    <div class="list">${oneOffs.map(a => { const p = pay(a.id, ym); return `<div class="item">${accIcon(a.icon || "receipt")}<span class="nm">${esc(a.name)}</span><span class="v">${money(p?.amount)}</span><button class="btn small" data-deloneoff="${a.id}" aria-label="${T`Borrar ${esc(a.name)}`}">${T`Borrar`}</button></div>`; }).join("")}</div>`;

  if (loans.length) {
    h += `<div class="section-title"><h2>${svg("people")} ${T`Te tienen que pagar`}</h2></div><div class="list">` +
      loans.map(c => `<div class="item"><span class="ic c-pink">${svg("people")}</span><span class="nm">${esc(c.person)} · ${money(c.due_now)}<small>${esc(c.description)}${c.overdue ? ` · <b class="neg">${T`atrasado ${money(c.overdue)}`}</b>` : c.month_installment ? ` · ${T`cuota ${c.month_installment.n} de ${c.installments}`}` : ""}</small></span>
        <span class="acts"><button class="btn small in" data-repay="${c.id}">${T`Registrar pago`}</button><button class="btn small" data-remind="${c.id}">${svg(SHARE_ICON)} ${T`Compartir`}</button></span></div>`).join("") + `</div>`;
  }
  h += `<div id="transfers"></div>`;
  setHtml($("#app"), h);
  paintSummary();

  const goYm = ym => { state.ym = ym; render(); };
  $("#prev").onclick = () => goYm(ymAdd(ym, -1));
  $("#next").onclick = () => goYm(ymAdd(ym, 1));
  if ($("#today")) $("#today").onclick = () => goYm(thisYm);
  if ($("#goprevm")) $("#goprevm").onclick = () => goYm(ymAdd(ym, -1));
  if ($("#review")) {
    $("#review").ontoggle = e => { state.reviewOpen = e.target.open; };
    $("#rvno").onclick = () => { D.review_done = ym; save(); render(); toast(T`Hasta el próximo mes`); };
    $("#rvyes").onclick = () => {
      const v = parseAmt($("#rvamt").value);
      if (!v) return $("#rvamt").focus();
      const savs = activeAccounts(ym).filter(a => a.is_savings), a = $("#rvacc") ? acc(+$("#rvacc").value) : savs[0];
      if (a) a.default_amount = (a.default_amount || 0) + v;
      else newAccount({ name: T`Ahorro`, icon: "savings", cat: "Ahorro", is_savings: true, goal: v, from_ym: ym });
      D.review_done = ym; save(); render(); toast(T`Listo: ${money(v)} más al mes`);
    };
  }
  for (const id of ["#backup", "#backup2"]) if ($(id)) $(id).onclick = saveBackup;
  if ($("#install")) $("#install").onclick = howToInstall;
  if ($("#noinstall")) $("#noinstall").onclick = () => { localStorage.setItem("fx-no-install", "1"); render(); };
  for (const id of ["#addacc", "#addacc2"]) if ($(id)) $(id).onclick = () => accountForm(null, ym);
  $("#addsav").onclick = () => accountForm(null, ym, true);
  $("#oneoff").onclick = () => oneOffForm(ym);
  $$("[data-deloneoff]").forEach(b => b.onclick = () => {
    const a = acc(+b.dataset.deloneoff);
    if (!confirm(T`¿Borrar "${a.name}"?`)) return;
    D.payments = D.payments.filter(p => p.account_id !== a.id); D.accounts = D.accounts.filter(x => x !== a); save(); render();
  });
  $$("[data-repay]").forEach(b => b.onclick = () => repaymentForm(+b.dataset.repay));
  $$("[data-wd]").forEach(b => b.onclick = () => withdrawalForm(acc(+b.dataset.wd)));
  $$("[data-remind]").forEach(b => b.onclick = () => shareText(reminderText(loanStatus(D.purchases.find(c => c.id === +b.dataset.remind)))));

  $$("[data-tip]").forEach(b => b.onclick = () => toast(b.dataset.tip));
  for (const card of $$(".bill")) {
    const a = acc(+card.dataset.a), inp = $("input", card), here = `.bill[data-a="${a.id}"] `;
    const redraw = () => keepStill(here + ".paybtn", render);
    inp.onchange = () => {
      const v = parseAmt(inp.value);
      if (v == null) {  // emptied: back to "not filled in yet", with the suggestion (0 is what means "doesn't apply")
        if (!pay(a.id, ym)) return;
        D.payments = D.payments.filter(p => !(p.account_id === a.id && p.ym === ym)); save();
        return redraw();
      }
      setPay(a.id, ym, { amount: v, paid: v ? (pay(a.id, ym)?.paid || 0) : 0 });
      // no full re-render: focus stays where the user tapped
      keepStill(here + "input", () => { setHtml($(".hint", card), hintFor(a, ym)); paintSummary(); });
    };
    inp.onkeydown = e => { if (e.key === "Enter") inp.blur(); };
    $(".paybtn", card).onclick = () => {
      const p = pay(a.id, ym);
      if (p?.paid) { setPay(a.id, ym, { paid: 0 }); return redraw(); }
      const v = parseAmt(inp.value) ?? suggested(a, ym);
      if (!v) { inp.focus(); return toast(a.is_savings ? T`Escribe primero cuánto guardaste` : T`Escribe primero cuánto pagaste`); }
      setPay(a.id, ym, { amount: v, paid: 1 });
      redraw();
    };
  }
}
// Taking money out of a savings account: amount, day and why. It comes off what's saved (and the goal's monthly need
// goes up); it isn't spending: if the money paid for something, that is recorded as its own expense.
function withdrawalForm(a) {
  const list = withdrawalsOf(a);
  openSheet(T`Retirar de ${a.name}`, `<p class="sub">${T`Anota lo que sacaste de este ahorro, para que lo que llevas sea real. Si lo usaste en algo, anota ese gasto aparte.`}</p>
    <div class="field"><label for="v">${T`¿Cuánto retiraste?`}</label><input id="v" class="money" inputmode="${amtMode()}" placeholder="${money(0)}"></div>
    <div class="field"><label for="d">${T`¿Cuándo?`}</label><input id="d" type="date" value="${todayISO}" max="${todayISO}"></div>
    <div class="field"><label for="n">${T`¿Para qué? (opcional)`}</label><input id="n" type="text" maxlength="80" placeholder="${T`Ej.: Dentista, arreglo del auto`}"></div>
    <button class="btn primary big" id="ok">${T`Guardar retiro`}</button>
    ${list.length ? `<h3 style="margin:22px 0 8px">${T`Retiros anteriores`}</h3><div class="list">${list.map(w => `<div class="item"><span class="nm">${money(w.amount)} · ${dateIn(w.date)}${w.note ? `<small>${esc(w.note)}</small>` : ""}</span>
      <button class="btn small" data-delwd="${w.id}" aria-label="${T`Borrar retiro`}">${T`Borrar`}</button></div>`).join("")}</div>` : ""}`, sh => {
    $("#v", sh).focus();
    $("#ok", sh).onclick = () => {
      const v = parseAmt($("#v", sh).value), d = $("#d", sh).value;
      if (!v) return $("#v", sh).focus();
      if (!DAY_RE.test(d)) return toast(T`Elige la fecha`);
      D.withdrawals.push({ id: Math.max(0, ...D.withdrawals.map(w => w.id)) + 1, account_id: a.id, date: d, amount: v, note: $("#n", sh).value.trim().slice(0, 80) });
      save(); closeSheet(); render(); toast(T`Retiro anotado`);
    };
    $$("[data-delwd]", sh).forEach(b => b.onclick = () => {
      if (!confirm(T`¿Borrar este retiro?`)) return;
      D.withdrawals = D.withdrawals.filter(w => w.id !== +b.dataset.delwd); save(); closeSheet(); render();
    });
  });
}
function hintFor(a, ym) {
  const prev = prevAmount(a, ym), p = pay(a.id, ym);
  if (a.is_savings) {
    const g = goalStatus(a, ym), w = withdrawalsOf(a).find(x => x.date.slice(0, 7) <= ym);
    const last = w ? `<span class="wdline">${T`Retiraste ${money(w.amount)} el ${dateIn(w.date)}`}${w.note ? ` (${esc(w.note)})` : ""}</span>` : "";
    return (g ? "" : a.default_amount ? T`Meta: ${money(a.default_amount)} al mes` : "") + last;  // no goal: the box and "Ahorrar" say it
  }
  const yearly = a.frequency === "yearly", last = () => yearly ? T`El año pasado: ${money(prev)}` : T`El mes pasado: ${money(prev)}`;
  if (p?.amount && prev) {
    const d = pct(p.amount, prev), arrow = `<span class="${d > 0 ? "up" : "down"}">${d > 0 ? T`▲ subió ${Math.abs(d).toFixed(0)}%` : T`▼ bajó ${Math.abs(d).toFixed(0)}%`}</span>`;
    return Math.abs(d) >= 15 ? (yearly ? T`${arrow} vs el año pasado (${money(prev)})` : T`${arrow} vs el mes pasado (${money(prev)})`) : last();
  }
  if (prev) return last();
  return "";  // nothing yet: the amount box already shows what to write
}
function billCard(a, ym, row = false) {
  const p = pay(a.id, ym), sug = suggested(a, ym), paid = !!p?.paid, g = a.is_savings && goalStatus(a, ym);
  // a fixed amount in a month still to come shows its amount as written, though nothing is saved until "Pagado" or an
  // edit (saving it now would keep an old amount if it changes before then); the current month is filled in for real
  const ahead = !p && a.kind === "fixed" && ym > thisYm && sug > 0;
  // a savings goal's bar has its own row: under the name on wide screens, across the card on phones (lined up with the amount)
  return `<div class="bill ${paid ? "paid" : ""} ${row ? "row" : ""} ${g ? "has-goal" : ""}" data-a="${a.id}">
    ${accIcon(a.icon)}<div class="who"><span class="title">${titleWithBadges(a, ym)}${dueTag(dueInfo(a, ym))}</span>${billMarks(a)}<div class="hint">${hintFor(a, ym)}</div></div>${g ? `<div class="goal">${goalBar(g)}</div>` : ""}
    <input class="money" inputmode="${amtMode()}" aria-label="${T`Monto de ${esc(a.name)}`}" placeholder="${money(sug || 0)}" value="${p && p.amount ? money(p.amount) : ahead ? money(sug) : ""}">
      <button class="paybtn ${paid ? "on" : a.is_savings ? "save" : ""}" aria-pressed="${paid}">${row ? `${paid ? `<span aria-hidden="true">✓</span>` : `<span class="tick" aria-hidden="true"></span>`}<span class="word">${T`Pagado`}</span>` : paid ? (a.is_savings ? T`✓ Ahorrado` : T`✓ Pagado`) : a.is_savings ? T`Ahorrar` : `<span class="tick" aria-hidden="true"></span>${T`Pagado`}`}</button></div>`;
}
function paintSummary() {
  const ym = state.ym, accs = activeAccounts(ym);
  const expenses = accs.filter(a => !a.is_savings), savings = accs.filter(a => a.is_savings);
  const amt = a => pay(a.id, ym)?.amount || 0;
  const total = sum(expenses.map(amt)), saved = sum(savings.map(amt));
  const expected = sum(expenses.map(a => pay(a.id, ym)?.amount || suggested(a, ym) || 0));
  const paid_sum = sum(expenses.filter(a => pay(a.id, ym)?.paid).map(amt));
  const left = expenses.filter(a => !a.one_off && !pay(a.id, ym)?.paid).length;
  const inc = incomeFor(ym), collected = collectedIn(ym);
  // while something is still to be entered, what's left counts it with its suggested amount (the same estimate as the
  // 50/30/20 rule): otherwise it would show as free money what the missing bills are about to take
  const missing = accs.filter(a => !a.one_off && !pay(a.id, ym)), toCome = inc.amount ? sum(missing.map(a => suggested(a, ym) || 0)) : 0;
  const leftOver = inc.amount + collected - total - saved - toCome;
  const leftNote = toCome ? (leftOver < 0 ? T`gastarías más que tu ingreso, contando lo que falta por anotar` : T`contando lo que falta por anotar`)
    : leftOver < 0 ? T`gastaste más que tu ingreso` : inc.amount && missing.length ? T`sin contar lo que falta por anotar` : "";
  const prevTot = spentIn(ymAdd(ym, -1)), d = pct(total, prevTot), unrecordedN = unrecorded(ym);
  setHtml($("#summary"), `<div class="summary">
      <button class="sbox" id="inc"><div class="k">${T`Ingreso`} ${svg("pencil")}</div><div class="v">${money(inc.amount)}</div><div class="d">${inc.set ? "" : inc.amount ? T`igual que el mes pasado` : T`toca para anotarlo`}${D.halves && inc.amount ? `${inc.set ? "" : "<br>"}${T`1º ${money(inc.first ?? inc.amount)}`}<br>${T`2º ${money(inc.amount - (inc.first ?? inc.amount))}`}` : ""}${collected ? `<br>${T`+ ${money(collected)} que te pagaron`}` : ""}</div></button>
      <div class="sbox"><div class="k">${T`Gastaste`}</div><div class="v">${money(total)}</div><div class="d">${unrecordedN ? T`faltan ${unrecordedN} por anotar` : d != null && total && prevTot ? Math.abs(d) < 1 ? T`casi igual que el mes pasado` : T`${`<span class="${d > 0 ? "up" : "down"}">${d > 0 ? "▲" : "▼"} ${Math.abs(d).toFixed(0)}%</span>`} vs mes pasado` : T`este mes`}${saved ? `<br>${svg("savings")} ${T`guardaste ${money(saved)}`}` : ""}</div></div>
      <div class="sbox"><div class="k">${toCome ? T`Te quedarían` : T`Te queda`}</div><div class="v ${leftOver < 0 ? "neg" : ""}">${toCome ? "~" : ""}${money(leftOver)}</div><div class="d">${leftNote}</div></div>
      ${expected ? `<div class="paidbar"><div class="progress"><i style="width:${expected ? Math.min(100, paid_sum / expected * 100) : 0}%"></i></div>
      <div class="progress-label"><span>${T`Pagado ${money(paid_sum)} de ~${money(expected)}`}</span><span>${left ? (left > 1 ? T`faltan ${left} cuentas` : T`falta 1 cuenta`) : T`todo pagado ✓`}</span></div></div>` : ""}
    </div>`);
  paintBudget();
  paintTransfers();
  const first = inc.first ?? inc.amount, second = inc.amount - first;
  $("#inc").onclick = () => openSheet(T`¿Cuál fue tu ingreso este mes?`, `<p class="sub">${T`Tu sueldo u otros ingresos de ${ymIn(ym)}.`}${D.halves ? ` ${T`Como tus ingresos llegan dos veces al mes, anotas cada uno por separado (se cambia en <b>Más → Cuándo pagas</b>).`}` : ""}</p>
      ${D.halves ? `<div class="field"><label for="v">${T`1º ingreso`}</label><input id="v" class="money" inputmode="${amtMode()}" placeholder="${money(0)}" value="${first ? money(first) : ""}"></div>
      <div class="field"><label for="v2">${T`2º ingreso`}</label><input id="v2" class="money" inputmode="${amtMode()}" placeholder="${money(0)}" value="${second ? money(second) : ""}"></div>`
      : `<div class="field"><input id="v" class="money" aria-label="${T`¿Cuál fue tu ingreso este mes?`}" inputmode="${amtMode()}" placeholder="${money(0)}" value="${inc.amount ? money(inc.amount) : ""}"></div>`}
      <button class="btn primary big" id="ok">${T`Guardar`}</button>`, sh => {
    $("#v", sh).focus();
    $("#ok", sh).onclick = () => {
      const a = parseAmt($("#v", sh).value) || 0, b = D.halves ? parseAmt($("#v2", sh).value) || 0 : 0;
      setIncome(ym, a + b, D.halves ? a : null); closeSheet(); paintSummary(); toast(T`Ingreso guardado`);
    };
  });
}
function oneOffForm(ym) {
  openSheet(T`Agregar gasto`, `<p class="sub">${T`Algo puntual de ${ymIn(ym)} que no es una cuenta de todos los meses.`}</p>
    <div class="field"><label for="n">${T`¿En qué?`}</label><input id="n" type="text" placeholder="${T`Ej.: Regalo cumpleaños, arreglo del auto`}"></div>
    <div class="field"><label for="v">${T`¿Cuánto?`}</label><input id="v" class="money" inputmode="${amtMode()}" placeholder="${money(0)}"></div>
    <button class="btn primary big" id="ok">${T`Guardar`}</button>`, sh => {
    $("#n", sh).focus();
    $("#ok", sh).onclick = () => {
      const n = $("#n", sh).value.trim(), v = parseAmt($("#v", sh).value);
      if (!n || !v) return toast(T`Escribe en qué y cuánto`);
      const a = newAccount({ name: n, icon: "receipt", cat: "Otros gastos", from_ym: ym });
      a.end_ym = ym; a.one_off = 1;
      setPay(a.id, ym, { amount: v, paid: 1, extra: v, extra_note: n });
      closeSheet(); render(); toast(T`Gasto anotado`);
    };
  });
}

// ================================================================ SUMMARY
function viewSummary() {
  const ym = state.ym, Y = ym.slice(0, 4);
  // Two views, the month and the year, each with its own arrows: they are read apart, and on one page the month's arrows
  // seemed to move the year too. Moving to another year lands on its last month (December, or the current one).
  const thisY = thisYm.slice(0, 4), first = firstMonth(), year = state.sumView === "year", has = D.payments.some(p => p.amount);
  const later = m => D.payments.some(p => p.ym > m && p.amount), goYm = m => { state.ym = m; render(); };
  const goYear = y => goYm(y === thisY ? thisYm : `${y}-12` < first ? first : `${y}-12`);
  const nav = year ? { label: Y, prev: T`Año anterior`, next: T`Año siguiente`, first: Y <= first.slice(0, 4), last: Y >= thisY && !later(`${Y}-12`), back: Y !== thisY && thisY,
    go: n => goYear(String(+Y + n)) }
    : { label: ymLabel(ym), prev: T`Mes anterior`, next: T`Mes siguiente`, first: ym <= first, last: ym >= thisYm && !later(ym), back: ym !== thisYm && MONTHS[now.getMonth()], go: n => goYm(ymAdd(ym, n)) };
  const wireNav = () => {
    $("#prev").onclick = () => nav.go(-1); $("#next").onclick = () => nav.go(1);
    if ($("#today")) $("#today").onclick = () => goYm(thisYm);
    $$("#sumview button").forEach(b => b.onclick = () => { state.sumView = b.dataset.v; render(); });
  };
  let h = `<h1 style="margin-bottom:12px">${T`Resumen`}</h1>
    ${has ? `<div class="seg" id="sumview" role="group" aria-label="${T`Resumen`}" style="margin-bottom:16px">${[["month", T`El mes`], ["year", T`El año`]].map(([v, t]) => `<button data-v="${v}" class="${year === (v === "year") ? "on" : ""}" aria-pressed="${year === (v === "year")}">${t}</button>`).join("")}</div>` : ""}
    <div class="monthnav"><button class="btn" id="prev" aria-label="${nav.prev}" ${nav.first ? "disabled" : ""}>‹</button><h2>${nav.label}</h2><button class="btn" id="next" aria-label="${nav.next}" ${nav.last ? "disabled" : ""}>›</button></div>`;
  if (nav.back) h += `<p style="text-align:center;margin:-6px 0 16px"><button class="btn small" id="today">${T`Volver a ${nav.back}`}</button></p>`;
  if (!has) {
    setHtml($("#app"), h + `<div class="card empty"><div class="e">${svg("chart")}</div><p>${T`Cuando anotes tus primeros pagos, aquí verás cuánto gastas, cómo cambia mes a mes y en qué se te va más.`}</p></div>`);
    return wireNav();
  }
  setHtml($("#app"), h + (year ? summaryYear(ym) : `${summaryMonth(ym)}<div id="budget"></div>`));
  wireNav();
  paintBudget(year);
  // black, the current month: the one still moving
  if (year) bars($("#bars"), ...yearTotals(Y).slice(0, 2), Y === thisY ? +thisYm.slice(5) - 1 : -1);
}
// how the month compares with the previous one
function summaryMonth(ym) {
  const prev = ymAdd(ym, -1);
  const tM = spentIn(ym), tP = spentIn(prev), d = pct(tM, tP), left = unrecorded(ym);
  const byAcc = m => { const o = {}; D.payments.filter(p => p.ym === m && p.amount && !acc(p.account_id)?.is_savings && !acc(p.account_id)?.one_off).forEach(p => o[p.account_id] = p.amount); return o; };
  const a1 = byAcc(ym), a0 = byAcc(prev);
  const changes = [...new Set([...Object.keys(a1), ...Object.keys(a0)])].map(id => ({ a: acc(+id), c: a1[id] || 0, p: a0[id] || 0 }))
    .filter(x => x.c && x.p && Math.abs(pct(x.c, x.p)) >= 1)  // under 1% says nothing
    .sort((x, y) => Math.abs(y.c - y.p) - Math.abs(x.c - x.p)).slice(0, 4);
  const oneOffTotal = sum(D.payments.filter(p => p.ym === ym && acc(p.account_id)?.one_off).map(p => p.amount));
  const mNow = monIn(+ym.slice(5) - 1), mPrev = monIn(+prev.slice(5) - 1);
  return `<div class="card"><h2>${T`Este mes vs el anterior`}</h2>
    <div class="big-number">${money(tM)}</div>
    <p style="margin:2px 0 0;font-size:18px">${left ? (left > 1 ? T`Aún faltan <b>${left} cuentas</b> por anotar en ${mNow}. Cuando las anotes verás si gastaste más o menos que ${mPrev} (${money(tP)}).` : T`Aún falta <b>1 cuenta</b> por anotar en ${mNow}. Cuando la anotes verás si gastaste más o menos que ${mPrev} (${money(tP)}).`)
      : tP ? (d > 0 ? T`<span class="up">▲ ${money(tM - tP)} más</span> que ${mPrev} (${money(tP)})` : d < 0 ? T`<span class="down">▼ ${money(tP - tM)} menos</span> que ${mPrev} (${money(tP)})` : T`Igual que ${mPrev} (${money(tP)})`)
      : T`Sin datos de ${mPrev} para comparar.`}${oneOffTotal ? `<br>${T`Incluye ${money(oneOffTotal)} en otros gastos puntuales.`}` : ""}</p>
    ${changes.length ? `<div class="cmp">${changes.map(x => `<div><span class="wi">${accIcon(x.a.icon, "sm")} ${esc(x.a.name)}</span><span>${money(x.p)} → <b>${money(x.c)}</b> <span class="${x.c > x.p ? "up" : "down"}">${x.c > x.p ? "▲" : "▼"}${Math.abs(pct(x.c, x.p)).toFixed(0)}%</span></span></div>`).join("")}</div>` : ""}</div>`;
}
// what was spent each month of the year and its average
function yearTotals(Y) {
  const months = Array.from({ length: 12 }, (_, i) => `${Y}-${pad2(i + 1)}`), tot = months.map(spentIn);
  // a month in progress with unrecorded accounts is left out of the average (it would lower it)
  const inProgress = months.map(m => m >= thisYm && unrecorded(m) > 0), withData = months.filter((m, i) => tot[i] > 0 && !inProgress[i]);
  return [tot, withData.length ? sum(tot.filter((v, i) => !inProgress[i])) / withData.length : 0, inProgress];
}
function summaryYear(ym) {
  const Y = ym.slice(0, 4), [tot, avg, inProgress] = yearTotals(Y);
  // 1) month by month
  const closedTot = tot.map((v, i) => inProgress[i] ? 0 : v), maxI = closedTot.indexOf(Math.max(...closedTot));
  let h = `<div class="card"><h2>${!avg ? T`Tu ${Y}` : Y === thisYm.slice(0, 4) ? T`Gastas ${money(avg)} al mes en promedio` : T`En ${Y} gastaste ${money(avg)} al mes en promedio`}</h2><p class="sub">${inProgress.some(Boolean) ? T`Lo que gastaste cada mes de ${Y}. La línea punteada es tu promedio, sin el mes en curso. Toca una barra para ver el monto.` : T`Lo que gastaste cada mes de ${Y}. La línea punteada es tu promedio. Toca una barra para ver el monto.`}</p>
    <div class="chart" id="bars"></div><p id="barinfo" aria-hidden="true" style="font-weight:800;min-height:1.4em;margin:8px 0 0"></p>
    <div class="cmp"><div><span>${T`Mes más caro`}</span><b>${closedTot[maxI] ? `${MONTHS[maxI]} (${money(closedTot[maxI])})` : "—"}</b></div>
    <div><span>${T`Total del año`}</span><b>${money(sum(tot))}</b></div></div></div>`;
  // 2) where the money goes
  const rk = {};
  D.payments.filter(p => p.ym.startsWith(Y + "-") && p.amount && !acc(p.account_id)?.is_savings).forEach(p => {
    const a = acc(p.account_id), k = a.one_off ? "__oneoff" : a.id; rk[k] = (rk[k] || 0) + p.amount; });
  const rank = Object.entries(rk).map(([k, v]) => ({ name: k === "__oneoff" ? T`Otros gastos` : acc(+k).name, ic: k === "__oneoff" ? "receipt" : acc(+k).icon, v }))
    .sort((a, b) => b.v - a.v).slice(0, 10);
  const yTot = sum(Object.values(rk));
  h += `<div class="card"><h2>${rank.length ? T`En qué se va más: ${esc(rank[0].name)} (${Math.round(rank[0].v / yTot * 100)}%)` : T`¿En qué se va más?`}</h2><p class="sub">${T`Lo que más pesó en ${Y}.`}</p><div class="rank">` +
    rank.map(r => `<div class="wi">${accIcon(r.ic, "sm")} ${esc(r.name)}</div><div><div class="b" style="width:${r.v / rank[0].v * 100}%"></div></div><div class="v">${money(r.v)} <span class="muted">${Math.round(r.v / yTot * 100)}%</span></div>`).join("") + `</div></div>`;
  h += `<div id="budget"></div>`;
  // savings and yearly payments
  const savingsAccs = D.accounts.filter(a => a.is_savings);
  if (savingsAccs.length) {
    const saved = sum(D.payments.filter(p => p.ym.startsWith(Y + "-") && acc(p.account_id)?.is_savings).map(p => p.amount));
    const monthlyGoal = sum(savingsAccs.filter(a => !a.end_ym).map(a => a.default_amount || 0));
    const monthsSoFar = Y === thisYm.slice(0, 4) ? +thisYm.slice(5) : Y < thisYm ? 12 : +ym.slice(5);
    // what went in is the big number (it's what the monthly goal measures); withdrawals of the year are said apart
    const out = sum((D.withdrawals || []).filter(w => w.date.startsWith(Y + "-") && acc(w.account_id)?.is_savings).map(w => w.amount));
    h += `<div class="card"><h2>${svg("savings")} ${T`Tu ahorro ${Y}`}</h2><div class="big-number">${money(saved)}</div>
      ${out ? `<p style="margin:4px 0 0">${T`Retiraste ${money(out)} en ${Y}: el ahorro neto del año es ${money(saved - out)}.`}</p>` : ""}
      ${monthlyGoal ? `<p style="margin:4px 0 10px">${T`Meta a ${monIn(monthsSoFar - 1)}: ${money(monthlyGoal * monthsSoFar)} (${money(monthlyGoal)} al mes)`}</p><div class="progress save"><i style="width:${Math.min(100, saved / (monthlyGoal * monthsSoFar) * 100)}%"></i></div>` : ""}</div>`;
  }
  const yearlyAccs = D.accounts.filter(a => a.frequency === "yearly" && !a.end_ym);
  if (yearlyAccs.length) {
    const est = a => { const ps = D.payments.filter(p => p.account_id === a.id && p.amount).sort((x, y) => y.ym.localeCompare(x.ym)); return ps[0]?.amount || 0; };
    const yearlyTotal = sum(yearlyAccs.map(est));
    h += `<div class="card"><h2>${svg("calendar")} ${T`Pagos de una vez al año`}</h2><div class="cmp">${yearlyAccs.sort((a, b) => a.yearly_month - b.yearly_month).map(a => `<div><span class="wi">${accIcon(a.icon, "sm")} ${esc(a.name)} · ${MONTHS[a.yearly_month - 1]}</span><b>${est(a) ? money(est(a)) : "—"}</b></div>`).join("")}</div>
      ${yearlyTotal ? `<div class="banner" style="margin:14px 0 0;background:var(--paper)"><span class="ic c-white">${svg("light")}</span><span class="t">${T`Si apartas <b>${money(yearlyTotal / 12)}</b> cada mes, cuando lleguen no te van a desordenar.`}</span></div>` : ""}</div>`;
  }
  return h;
}
function bars(el, vals, avg, curI) {
  bars.last = [vals, avg, curI];
  // drawn at the size it's shown, so the month names are never shrunk; with no room for three letters, just the first
  const W = +el.clientWidth || 720, H = Math.round(Math.min(320, Math.max(200, W * .36))), m = { t: 14, r: 10, b: 28, l: 10 }, iw = W - m.l - m.r, ih = H - m.t - m.b;
  const max = Math.max(...vals, avg, 1), bw = iw / 12, y = v => m.t + ih - v / max * ih;
  let s = `<svg viewBox="0 0 ${W} ${H}" role="group" aria-label="${T`Gasto por mes`}">`;
  const info = i => vals[i] ? `${MONTHS[i]}: ${money(vals[i])}${avg ? ` (${vals[i] > avg ? T`sobre el promedio` : T`bajo el promedio`})` : ""}` : T`${MONTHS[i]}: sin datos`;
  s += `<line x1="${m.l}" x2="${W - m.r}" y1="${y(0)}" y2="${y(0)}" stroke="#000" stroke-width="3"/>`;
  vals.forEach((v, i) => {
    const x = m.l + bw * i + bw * .18, w = bw * .64;
    if (v) s += `<rect x="${x}" y="${y(v)}" width="${w}" height="${y(0) - y(v)}" fill="${i === curI ? "#000" : "var(--c-out)"}" stroke="#000" stroke-width="2.5"/>`;
    s += `<text x="${m.l + bw * i + bw / 2}" y="${H - 7}" text-anchor="middle" aria-hidden="true">${bw < 25 ? MONTHS[i][0] : MONTHS3[i]}</text>`;
    s += `<rect class="hit" data-i="${i}" tabindex="0" role="img" aria-label="${info(i)}" x="${m.l + bw * i}" y="0" width="${bw}" height="${H}" fill="transparent"/>`;
  });
  if (avg) s += `<line x1="${m.l}" x2="${W - m.r}" y1="${y(avg)}" y2="${y(avg)}" stroke="#000" stroke-width="2.5" stroke-dasharray="8 6"/>`;
  setHtml(el, s + "</svg>");
  $$(".hit", el).forEach(r => r.onclick = r.onfocus = () => { $("#barinfo").textContent = info(+r.dataset.i); });
}

addEventListener("resize", () => { const el = $("#bars"); if (el && bars.last && state.view === "summary") bars(el, ...bars.last); });

// ================================================================ LOANS
function viewLoans() {
  const all = D.purchases.filter(c => c.person).map(c => loanStatus(c));
  const active = all.filter(c => c.balance > 0), paidOff = all.filter(c => c.balance <= 0);
  const byPerson = {}; active.forEach(c => (byPerson[c.person] ||= []).push(c));
  let h = `<h1>${T`Préstamos`}</h1><p class="sub">${T`Anota lo que prestas, en cuotas o para pagar en una fecha, y cada pago que recibes. Así sabes quién está al día.`}</p>
    <button class="btn primary big" id="newloan">${T`+ Nuevo préstamo`}</button><div style="height:22px"></div>`;
  if (!active.length) h += `<div class="card empty"><div class="e">${svg("people")}</div><p>${T`No tienes préstamos por cobrar.`}</p></div>`;
  h += Object.keys(byPerson).sort().map(p => {
    const cs = byPerson[p], owed = sum(cs.map(c => c.balance)), overdueSum = sum(cs.map(c => c.overdue)), month = sum(cs.map(c => c.due_now));
    return `<div class="person"><div class="ph"><span class="pn">${esc(p)}</span><span>${T`te debe <b>${money(owed)}</b>`}</span>
      ${overdueSum ? `<span class="status overdue">${T`atrasado ${money(overdueSum)}`}</span>` : month ? `<span class="status this_month">${T`este mes ${money(month)}`}</span>` : `<span class="status up_to_date">${T`al día`}</span>`}</div>
      ${cs.map(loanHtml).join("")}</div>`;
  }).join("");
  if (paidOff.length) h += `<details class="card"><summary style="font-weight:800;cursor:pointer">${T`Ya pagados (${paidOff.length})`}</summary><div style="margin-top:12px">${paidOff.map(c => loanHtml({ ...c, description: `${c.person}: ${c.description}` })).join("")}</div></details>`;
  setHtml($("#app"), h);
  $("#newloan").onclick = () => loanForm();
  $$("[data-repay]").forEach(b => b.onclick = () => repaymentForm(+b.dataset.repay));
  $$("[data-remind]").forEach(b => b.onclick = () => shareText(reminderText(loanStatus(D.purchases.find(c => c.id === +b.dataset.remind)))));
  $$("[data-edit]").forEach(b => b.onclick = () => loanForm(D.purchases.find(c => c.id === +b.dataset.edit)));
  $$("[data-delrep]").forEach(b => b.onclick = () => {
    if (!confirm(T`¿Borrar este pago anotado?`)) return;
    D.repayments = D.repayments.filter(a => a.id !== +b.dataset.delrep); save(); render();
  });
}
function loanHtml(c) {
  const line = c.balance <= 0 ? T`Pagado ✓` : c.overdue ? `<b class="neg">${T`Atrasado ${money(c.overdue)}`}</b>${c.month_installment && c.installments > 1 ? ` · ${T`cuota ${c.month_installment.n} de ${c.installments} este mes`}` : ""}`
    : c.due_now && c.installments === 1 ? T`El pago es este mes: ${money(c.due_now)}`
    : c.due_now ? T`Este mes le toca la cuota ${c.month_installment?.n} de ${c.installments}: ${money(c.due_now)}` : c.next_installment && c.installments > 1 ? T`Próxima cuota: ${ymLabel(c.next_installment.ym)} (${money(c.next_installment.amount)})` : "";
  return `<div class="loan"><div class="lt"><span>${esc(c.description)}</span><span class="status ${c.status}">${STATUS_LABEL[c.status]}</span></div>
    <div class="lm">${c.installments > 1 ? T`${c.installments} cuotas de ${money(c.plan[0][1])} desde ${ymIn(c.first_month)}` : T`Un solo pago de ${money(c.plan[0][1])} en ${ymIn(c.first_month)}`}</div>
    <div class="progress in"><i style="width:${Math.min(100, c.paid_sum / c.total * 100)}%"></i></div>
    <div class="lm" style="margin-top:6px">${T`Pagó <b>${money(c.paid_sum)}</b> de ${money(c.total)}`}${c.balance > 0 ? ` · ${T`faltan <b>${money(c.balance)}</b>`}` : ""}<br>${line}</div>
    <div class="row-btns">${c.balance > 0 ? `<button class="btn small in" data-repay="${c.id}">${T`Registrar pago`}</button><button class="btn small" data-remind="${c.id}">${svg(SHARE_ICON)} ${T`Compartir`}</button>` : ""}<button class="btn small" data-edit="${c.id}">${T`Editar`}</button></div>
    ${c.repayments.length ? `<details style="margin-top:10px"><summary style="cursor:pointer;font-weight:700">${T`Pagos anotados (${c.repayments.length})`}</summary><div class="repayments">${c.repayments.map(a => `<div><span>${dateIn(a.date)}${a.note ? " · " + esc(a.note) : ""}</span><b>${money(a.amount)}</b><button class="btn small" data-delrep="${a.id}">${T`Borrar`}</button></div>`).join("")}</div></details>` : ""}
  </div>`;
}
function loanForm(c) {
  const people = [...new Set(D.purchases.filter(x => x.person).map(x => x.person))].sort();
  const f = c || { person: "", description: "", total: 0, installments: 1, first_month: ymAdd(thisYm, 1), note: "" };
  openSheet(c ? T`Editar préstamo` : T`Nuevo préstamo`, `
    <div class="field"><label for="p">${T`¿A quién?`}</label><input id="p" type="text" placeholder="${T`Ej.: Ana`}" value="${esc(f.person)}">
      ${people.length ? `<div class="row-btns">${people.map(p => `<button class="btn small" data-p="${esc(p)}">${esc(p)}</button>`).join("")}</div>` : ""}</div>
    <div class="field"><label for="d">${T`¿Para qué fue?`}</label><input id="d" type="text" placeholder="${T`Ej.: Refrigerador`}" value="${esc(f.description)}"></div>
    <div class="field"><label for="t">${T`¿Cuánto fue en total?`}</label><input id="t" class="money" inputmode="${amtMode()}" placeholder="${money(0)}" value="${f.total ? money(f.total) : ""}"></div>
    <div class="field"><label for="n">${T`¿En cuántas cuotas?`}</label><input id="n" aria-describedby="n-h" type="number" inputmode="numeric" min="1" max="48" value="${f.installments}"><small id="n-h">${T`Pon 1 si es un solo pago.`}</small></div>
    <div class="field"><label for="m">${T`¿En qué mes es el primer pago?`}</label><select id="m" aria-describedby="m-h">${monthOptions(f.first_month)}</select><small id="m-h">${T`Si fue con tu tarjeta, el mes en que aparece en el estado de cuenta.`}</small></div>
    <p id="prev" style="font-weight:800"></p>
    <button class="btn primary big" id="ok">${T`Guardar`}</button>
    ${c ? `<p style="margin:16px 0 0"><button class="btn small danger" id="del">${T`Borrar este préstamo`}</button></p>` : ""}`, sh => {
    const preview = () => { const t = parseAmt($("#t", sh).value) || 0, n = Math.max(1, +$("#n", sh).value || 1), m = $("#m", sh).value;
      $("#prev", sh).textContent = !t ? "" : n > 1 ? T`${n} cuotas de ${money(Math.floor(t / n))}, de ${ymIn(m)} a ${ymIn(ymAdd(m, n - 1))}.` : T`Un solo pago de ${money(t)} en ${ymIn(m)}.`; };
    sh.oninput = preview; $("#m", sh).onchange = preview; preview();
    $$("[data-p]", sh).forEach(b => b.onclick = () => { $("#p", sh).value = b.dataset.p; });
    $("#ok", sh).onclick = () => {
      const v = { person: $("#p", sh).value.trim(), description: $("#d", sh).value.trim(), total: parseAmt($("#t", sh).value) || 0,
        installments: Math.max(1, +$("#n", sh).value || 1), first_month: $("#m", sh).value };
      if (!v.person || !v.description || !v.total) return toast(T`Falta a quién, para qué o el monto`);
      if (c) Object.assign(c, v);
      else D.purchases.push({ id: nextId(D.purchases), account_id: null, note: "", created_at: new Date().toISOString(), ...v });
      save(); closeSheet(); render(); toast(T`Préstamo guardado`);
    };
    if ($("#del", sh)) $("#del", sh).onclick = () => {
      if (!confirm(T`¿Borrar "${c.description}" y sus pagos anotados?`)) return;
      D.repayments = D.repayments.filter(a => a.purchase_id !== c.id); D.purchases = D.purchases.filter(x => x !== c); save(); closeSheet(); render();
    };
  });
}
function repaymentForm(id) {
  const c = loanStatus(D.purchases.find(x => x.id === id));
  const def = c.due_now || c.next_installment?.amount || c.balance;
  openSheet(T`${c.person} te pagó`, `<p class="sub">${esc(c.description)} · ${T`le faltan ${money(c.balance)}`}</p>
    <div class="field"><label for="v">${T`¿Cuánto te pagó?`}</label><input id="v" class="money" inputmode="${amtMode()}" value="${money(def)}"></div>
    <div class="field"><label for="f">${T`¿Cuándo?`}</label><input id="f" type="date" value="${todayISO}"></div>
    <div class="field"><label for="n">${T`Nota (opcional)`}</label><input id="n" type="text" placeholder="${T`Ej.: transferencia`}"></div>
    <button class="btn primary big" id="ok">${T`Guardar pago`}</button>`, sh => {
    $("#ok", sh).onclick = () => {
      const v = parseAmt($("#v", sh).value), f = $("#f", sh).value;
      if (!v || !f) return toast(T`Escribe el monto y la fecha`);
      D.repayments.push({ id: nextId(D.repayments), purchase_id: c.id, date: f, amount: v, note: $("#n", sh).value.trim() });
      save(); closeSheet(); render(); toast(T`Pago de ${c.person} anotado`);
    };
  });
}

// ================================================================ budget rule (50/30/20, same as desktop)
// categories[].bucket: need | want | save (null = not assigned) · D.budget: {on, need, want, save} (percentages)
const BUCKETS = ["need", "want", "save"];
const BUCKET_NAME = { need: T`Necesidades`, want: T`Gustos`, save: T`Ahorro` };
const BUCKET_ONE = { need: T`Necesidad`, want: T`Gusto`, save: T`Ahorro` };
const BUDGET_PRESETS = [[50, 30, 20], [60, 20, 20], [70, 20, 10]];
// first guess when the rule is turned on; the user can change any
const BUCKET_GUESS = { need: ["casa", "hogar", "transporte", "salud", "colegio", "educación", "seguros", "comida", "banco", "bancos", "servicios", "dividendo", "arriendo",
    "home", "housing", "transport", "health", "school", "education", "insurance", "food", "bank", "banks", "utilities", "mortgage", "rent",
    "moradia", "saúde", "escola", "educação", "serviços", "aluguel", "condomínio", "prestação da casa"],
  want: ["personal", "suscripciones", "mascotas", "subscriptions", "pets", "assinaturas", "animais de estimação", "tarjetas", "otros gastos", "gustos", "entretención", "cards", "other expenses", "wants", "entertainment", "pessoal", "cartões", "outros gastos", "desejos", "lazer"],
  save: ["ahorro", "ahorros", "inversión", "savings", "investment", "investments", "poupança", "investimento", "investimentos"] };
const guessBucket = name => { const n = name.trim().toLowerCase(); return Object.keys(BUCKET_GUESS).find(k => BUCKET_GUESS[k].includes(n)) || null; };
// a bill goes with its category unless it has its own part: a category orders bills, and the same one may hold both kinds
const bucketOf = a => a.is_savings ? "save" : a.bucket || catOfAccount(a)?.bucket || "none";
function bucketTotals(ym, estimate) {
  const tot = { need: 0, want: 0, save: 0, none: 0 };
  // what was recorded (any account, even one that ended), plus the suggestion for empty ones while estimating
  for (const p of D.payments) if (p.ym === ym && p.amount) { const a = acc(p.account_id); if (a) tot[bucketOf(a)] += p.amount; }
  if (estimate) for (const a of activeAccounts(ym)) if (!pay(a.id, ym)) tot[bucketOf(a)] += suggested(a, ym) || 0;
  return tot;
}
// the rule over the year: months with income, without the month in progress
function yearBudget(Y) {
  const ms = Array.from({ length: 12 }, (_, i) => `${Y}-${pad2(i + 1)}`).filter(m => m < thisYm && incomeFor(m).amount && spentIn(m) > 0);
  const tot = { need: 0, want: 0, save: 0, none: 0 }; let inc = 0;
  for (const m of ms) { inc += incomeFor(m).amount; const b = bucketTotals(m, false); for (const k in tot) tot[k] += b[k]; }
  return { ms, tot, inc };
}
// red only when it's clearly over (more than 5 points): the rule is a guide, and 51% of 50% is no alarm
function budgetRow(k, amount, base) {
  const target = D.budget[k], p = base ? Math.round(amount / base * 100) : 0;  // rounded, so the color goes with the number shown
  const cls = k === "save" ? (p >= target ? "down" : "") : p > target + 5 ? "up" : p > target ? "" : "down";
  return `<div class="bk"><div class="bk-head"><span>${BUCKET_NAME[k]}</span><span><span class="${cls}">${p}%</span> <small>${T`meta ${target}% · ${money(amount)}`}</small></span></div>
    <div class="bk-bar"><span class="bk-${k}" style="width:${Math.min(100, p)}%"></span><i style="left:${target}%"></i></div></div>`;
}
// the 50/30/20 rule is analysis, not a task: it lives in the summary, the month's in one view and the year's in the other
function paintBudget(year) {
  const el = $("#budget");
  if (!el) return;
  if (!D.budget?.on) { setHtml(el, ""); return; }
  const ym = state.ym, inc = incomeFor(ym).amount, b = D.budget;
  if (year) {
    const Y = ym.slice(0, 4), y = yearBudget(Y);
    return setHtml(el, !y.ms.length ? "" : `<div class="card"><h2>${T`Regla ${b.need}/${b.want}/${b.save}`}</h2><p class="sub">${y.ms.length > 1 ? T`${Y}: de todo tu ingreso en ${y.ms.length} meses.` : T`${Y}: de tu ingreso de 1 mes.`}</p>${BUCKETS.map(k => budgetRow(k, y.tot[k], y.inc)).join("")}</div>`);
  }
  const tot = bucketTotals(ym, true), est = unrecorded(ym) > 0;
  setHtml(el, `<div class="card" style="padding:16px 18px"><h2 style="margin:0 0 4px">${T`Regla ${b.need}/${b.want}/${b.save}`}</h2>
    ${inc ? `<p class="sub" style="margin:0">${est ? T`Estimado con lo que falta por anotar.` : T`Cómo se repartió tu ingreso.`} ${T`De cada ${money(100 * unit(), true)}: <b>${money(Math.round(tot.need / inc * 100) * unit(), true)}</b> en necesidades, <b>${money(Math.round(tot.want / inc * 100) * unit(), true)}</b> en gustos y <b>${money(Math.round(tot.save / inc * 100) * unit(), true)}</b> ahorrados.`}</p>
      ${BUCKETS.map(k => budgetRow(k, tot[k], inc)).join("")}
      ${tot.none ? `<p class="sub" style="margin:12px 0 0">${T`${money(tot.none)} en categorías sin parte: elígela en <b>Más</b>.`}</p>` : ""}`
      : `<p class="sub" style="margin:0">${T`Anota tu ingreso del mes (en la pestaña <b>Mes</b>, en "Ingreso") para ver cómo se reparte.`}</p>`}</div>`);
}
function budgetCard() {
  const b = D.budget, used = new Set(D.accounts.filter(a => !a.is_savings && (!a.end_ym || a.end_ym >= thisYm)).map(a => a.category_id));
  const cats = D.categories.filter(c => used.has(c.id)).sort((x, y) => x.sort - y.sort);
  const pick = (label, now) => `<div class="seg" role="group" aria-labelledby="${label}">${["need", "want"].map(k => `<button data-v="${k}" class="${now === k ? "on" : ""}" aria-pressed="${now === k}">${BUCKET_ONE[k]}</button>`).join("")}</div>`;
  return `<div class="card"><h2>${T`Regla ${b.need}/${b.want}/${b.save}`}</h2>
    <p class="sub">${T`Una guía para repartir tu ingreso del mes: una parte para lo <b>necesario</b> (casa, cuentas, transporte, salud), otra para los <b>gustos</b> y otra para <b>ahorrar</b>. Opcional.`}</p>
    <div class="field"><span id="bon-l">${T`¿Usar la regla?`}</span><div class="seg" id="bon" role="group" aria-labelledby="bon-l"><button data-v="0">${T`No`}</button><button data-v="1">${T`Sí`}</button></div></div>
    ${b.on ? `<div class="field"><span id="bpre-l">${T`Porcentajes (necesario / gustos / ahorro)`}</span><div class="seg" id="bpre" aria-describedby="bpre-h" role="group" aria-labelledby="bpre-l">${BUDGET_PRESETS.map(p => `<button data-v="${p}">${p.join("/")}</button>`).join("")}</div>
      <small id="bpre-h">${T`50/30/20 es la más usada. Si la casa pesa mucho, 60/20/20 o 70/20/10.`}</small></div>
    <div class="field"><span>${T`¿A qué grupo va cada categoría?`}</span><small style="margin:0 0 8px">${T`Abre una categoría para cambiar una sola cuenta.`}</small><div class="list bucketpick">${cats.map(c => {
      const list = D.accounts.filter(a => a.category_id === c.id && !a.is_savings && !a.one_off && (!a.end_ym || a.end_ym >= thisYm)), names = list.map(a => esc(a.name)).join(", ");
      const open = list.length > 1 || list.some(a => a.bucket);  // alone in its category, but with its own part: it must be seen and changed too
      return `<div class="item" data-cb="${c.id}"><span class="nm" id="cb${c.id}-l">${esc(c.name)}${open ? "" : `<small>${names}</small>`}</span>
      ${pick(`cb${c.id}-l`, c.bucket)}${open ? `<details><summary>${names}</summary>${list.map(a => `<div class="one" data-ab="${a.id}"><span id="ab${a.id}-l">${esc(a.name)}</span>${pick(`ab${a.id}-l`, bucketOf(a))}</div>`).join("")}</details>` : ""}</div>`; }).join("")}</div>
      <small>${T`Lo que ahorras va siempre en la parte de ahorro.`}</small></div>` : ""}
  </div>`;
}
function wireBudget() {
  const b = D.budget;
  $$("#bon button").forEach(x => { press(x, x.dataset.v === (b.on ? "1" : "0")); x.onclick = () => {
    b.on = x.dataset.v === "1";
    if (b.on) for (const c of D.categories) if (!c.bucket) c.bucket = guessBucket(c.name);
    save(); render();
  }; });
  $$("#bpre button").forEach(x => { press(x, x.dataset.v === `${b.need},${b.want},${b.save}`); x.onclick = () => {
    [b.need, b.want, b.save] = x.dataset.v.split(",").map(Number); save(); render(); }; });
  $$("[data-cb]").forEach(it => {
    const c = D.categories.find(y => y.id === +it.dataset.cb), ones = $$("[data-ab]", it).map(el => [el, acc(+el.dataset.ab)]);
    const show = (el, v) => $$(".seg button", el).forEach(y => press(y, y.dataset.v === v));
    const sync = () => { show(it, c.bucket); ones.forEach(([el, a]) => show(el, bucketOf(a))); };  // the bills after: they're inside the category
    $$(".seg button", it).forEach(x => x.onclick = () => {
      const a = ones.find(([el]) => el.contains(x))?.[1], v = x.dataset.v;
      if (a) a.bucket = v === c.bucket ? null : v;  // the same as its category: it goes with it again
      else c.bucket = v;
      save(); sync();
    });
  });
}

// ================================================================ banks (same rules as desktop, TECHNICAL.md 4.4)
// banks: [{id, name, is_main, is_income, fee, fee_account_id, closed, note, sort}] · accounts[].bank_id (null = main bank)
// transfers: [{ym, bank_id, amount, done_on}] (row exists = done)
const openBanks = () => (D.banks || []).filter(b => !b.closed).sort((a, b) => (b.is_main - a.is_main) || a.sort - b.sort);
const mainBank = () => openBanks().find(b => b.is_main) || null;
const bankOf = a => a.bank_id ? D.banks.find(b => b.id === a.bank_id) : mainBank();
const feeBankOf = a => D.banks.find(b => b.fee_account_id === a.id) || null;
// What a bill is. Fixed amount (a coin with "=": the same money) and for next month (a calendar page with that month's
// name) are icons only, right after the name like a badge, to keep the card short. Tapping one says what it means; the
// account form shows the same icon on that choice, so it's learned where it's set, and screen readers get its name. Yearly and the bank need their words, and go to the right with "Retirar", the only button there.
const badge = (icon, label, tip) => `<button type="button" class="badge" aria-label="${label}" title="${label}" data-tip="${tip}">${icon}</button>`;
const monthPage = ym => `<svg class="si page" viewBox="0 0 34 22" aria-hidden="true"><rect x="1.5" y="3.5" width="31" height="17" rx="2"/><path d="M9.5 1v4M24.5 1v4"/><text x="17" y="16.6" text-anchor="middle">${MONTHS3[+ym.slice(5) - 1].toUpperCase()}</text></svg>`;
function billBadges(a, ym) {
  return (a.kind === "fixed" ? badge(svg("fixed"), T`monto fijo`, T`Monto fijo: viene anotado cada mes`) : "")
    + (a.for_next_month && !a.is_savings ? badge(monthPage(ymAdd(ym, 1)), T`para ${monIn(+ymAdd(ym, 1).slice(5) - 1)}`, T`Se paga este mes, es para ${monIn(+ymAdd(ym, 1).slice(5) - 1)}`) : "");
}
// the badges are glued to the name's last word, so when the name wraps they go down with it, never alone on a line
function titleWithBadges(a, ym) {
  const b = billBadges(a, ym), name = a.name.trim();
  if (!b) return `<span class="nm">${esc(name)}</span>`;
  const cut = name.lastIndexOf(" ");
  return `<span class="nm">${esc(name.slice(0, cut + 1))}<span class="glue">${esc(name.slice(cut + 1))}${b}</span></span>`;
}
const mark = (icon, text) => `<span class="mark">${svg(icon)}${text}</span>`;
function billMarks(a) {
  const m = [];
  if (a.frequency === "yearly") m.push(mark("calendar", T`1 vez al año`));
  if (openBanks().length > 1) {
    const f = feeBankOf(a), b = f || (a.bank_id && bankOf(a));
    if (b) m.push(mark("bank", f ? T`comisión ${esc(b.name)}` : T`desde ${esc(b.name)}`));
  }
  if (a.is_savings) m.push(`<button class="btn small wd" data-wd="${a.id}">${svg("withdraw")}${T`Retirar`}</button>`);
  return m.length ? `<span class="marks">${m.join("")}</span>` : "";
}
function retireFee(id) {
  const a = acc(id);
  if (!a) return;
  const usedYms = D.payments.filter(p => p.account_id === id && p.amount).map(p => p.ym).sort();
  D.banks.forEach(b => { if (b.fee_account_id === id && !usedYms.length) b.fee_account_id = null; });
  if (!usedYms.length) { D.payments = D.payments.filter(p => p.account_id !== id); D.accounts = D.accounts.filter(x => x !== a); }
  else if (!a.end_ym) { const lastYm = ymAdd(thisYm, -1); a.end_ym = usedYms.at(-1) > lastYm ? usedYms.at(-1) : lastYm; }
}
// The fee is bank data, but it is paid like any other account of the month
function syncFee(b, oldName) {
  const a = b.fee_account_id && acc(b.fee_account_id);
  if (!b.fee || b.closed) { if (a) retireFee(a.id); return; }
  const ownBank = b.is_main ? null : b.id;
  if (a) {
    if (oldName && [T`Comisión ${oldName}`, `Comisión ${oldName}`, `Mantención ${oldName}`].includes(a.name)) a.name = T`Comisión ${b.name}`;
    Object.assign(a, { default_amount: b.fee, bank_id: ownBank, frequency: "monthly", yearly_month: null, is_savings: 0 });
    if (a.end_ym && a.end_ym < thisYm) a.end_ym = null;
  } else {
    const n = newAccount({ name: T`Comisión ${b.name}`, icon: "bank", cat: "Bancos" });
    Object.assign(n, { kind: "fixed", default_amount: b.fee, bank_id: ownBank });
    b.fee_account_id = n.id;
  }
}
function transfersFor(ym) {
  const openList = openBanks(), main = mainBank();
  if (openList.length < 2) return null;
  const source = openList.find(b => b.is_income) || main;
  const amount = a => { const p = pay(a.id, ym); return p ? p.amount : (suggested(a, ym) || 0); };
  const accs = activeAccounts(ym);
  const a = openList.filter(b => b !== source).map(b => {
    const lines = accs.filter(x => (x.bank_id || main?.id) === b.id).map(x => ({ name: x.name, amount: amount(x), est: !pay(x.id, ym) })).filter(l => l.amount);
    const due = sum(lines.map(l => l.amount)), tr = D.transfers.find(t => t.ym === ym && t.bank_id === b.id);
    return { b, lines, due, tr };
  }).filter(x => x.due || x.tr);
  return a.length ? { source, a } : null;
}
function paintTransfers() {
  const ym = state.ym, el = $("#transfers"), t = el && transfersFor(ym);
  if (!el) return;
  if (!t) { setHtml(el, ""); return; }
  setHtml(el, `<div class="section-title"><h2>${svg("bank")} ${T`Transferencias`}</h2></div>
    ${t.a.every(x => x.tr) ? "" : `<p class="sub">${T`Desde ${esc(t.source.name)}, lo que necesita cada banco para pagar sus cuentas de ${monIn(+ym.slice(5) - 1)}.`}</p>`}
    <div class="list">${t.a.map(x => x.tr
      // done: one line (the amount changed since? say so, it's the only thing left to act on)
      ? `<div class="item transfer done" data-tb="${x.b.id}"><span class="nm">✓ ${T`A ${esc(x.b.name)}`} · ${money(x.tr.amount)} · ${dateIn(x.tr.done_on)}${x.tr.amount !== x.due ? ` · <b class="neg">${T`ahora suma ${money(x.due)}`}</b>` : ""}</span>
        <button class="btn small" data-tundo>${T`Deshacer`}</button></div>`
      : `<div class="item transfer" data-tb="${x.b.id}">
      <span class="ic c-black">${svg("bank")}</span>
      <span class="nm">${T`A ${esc(x.b.name)}`} · ${x.lines.some(l => l.est) ? "~" : ""}${money(x.due)}
        <small>${x.lines.map(l => esc(l.name)).join(", ")}</small></span>
      <button class="btn small add" data-tdo>${T`Transferido`}</button></div>`).join("")}</div>`);
  $$("[data-tb]", el).forEach(it => {
    const id = +it.dataset.tb, x = t.a.find(y => y.b.id === id);
    if ($("[data-tundo]", it)) $("[data-tundo]", it).onclick = () => { D.transfers = D.transfers.filter(r => !(r.ym === ym && r.bank_id === id)); save(); paintTransfers(); };
    if ($("[data-tdo]", it)) $("[data-tdo]", it).onclick = () => openSheet(T`¿Cuánto transferiste a ${x.b.name}?`, `
        <p class="sub">${x.lines.map(l => `${esc(l.name)}: ${money(l.amount)}`).join(" · ")}</p>
        <div class="field"><input id="v" class="money" aria-label="${T`¿Cuánto transferiste a ${esc(x.b.name)}?`}" inputmode="${amtMode()}" value="${money(x.due)}"></div>
        <button class="btn primary big" id="ok">${T`Confirmar transferencia`}</button>`, sh => {
      $("#ok", sh).onclick = () => {
        D.transfers = D.transfers.filter(r => !(r.ym === ym && r.bank_id === id));
        D.transfers.push({ ym, bank_id: id, amount: parseAmt($("#v", sh).value) || 0, done_on: todayISO });
        save(); closeSheet(); paintTransfers(); toast(T`Transferencia anotada ✓`);
      };
    });
  });
}
function banksCard() {
  const bs = (D.banks || []).slice().sort((a, b) => (a.closed - b.closed) || (b.is_main - a.is_main) || a.sort - b.sort);
  return `<div class="section-title"><h2>${T`Mis bancos`}</h2><span class="spacer"></span><button class="btn small add" id="addbank">${T`+ Banco`}</button></div>
  <p class="sub">${bs.length ? T`Toca un banco para cambiarlo.` : T`Opcional. Si pagas tus cuentas desde más de un banco, anótalos: cada mes Finanxe te dice cuánto transferir a cada uno, y su comisión se suma como un gasto más.`}</p>
  ${bs.length ? `<div class="list settings">${bs.map(b => `<button type="button" class="item" data-bank="${b.id}"><span class="ic c-black">${svg("bank")}</span>
    <span class="nm">${esc(b.name)}<small>${[b.is_main ? T`principal` : "", b.is_income ? T`aquí llega tu sueldo` : "", b.fee ? T`comisión ${money(b.fee)} al mes` : "", b.closed ? T`cerrado` : ""].filter(Boolean).join(" · ") || "&nbsp;"}</small></span><span aria-hidden="true">›</span></button>`).join("")}</div>` : ""}
  <div style="height:8px"></div>`;
}
function bankForm(b) {
  const isFirst = !openBanks().length;
  const f = b || { name: "", fee: 0, is_main: isFirst ? 1 : 0, is_income: 0, fee_account_id: null, closed: 0 };
  let isMain = !!f.is_main, isIncome = !!f.is_income;
  const others = D.accounts.filter(a => !a.one_off && !a.is_savings && !a.end_ym && a.id !== f.fee_account_id);
  const current = f.fee_account_id && acc(f.fee_account_id);
  openSheet(b ? T`Cambiar banco` : T`Nuevo banco`, `
    <div class="field"><label for="n">${T`Nombre`}</label><input id="n" type="text" placeholder="${T`Ej.: BancoEstado CuentaRUT`}" value="${esc(f.name)}"></div>
    <div class="field"><label for="fee">${T`Comisión al mes (opcional)`}</label><input id="fee" aria-describedby="fee-h" class="money" inputmode="${amtMode()}" placeholder="${money(0)}" value="${f.fee ? money(f.fee) : ""}"><small id="fee-h">${T`Se suma cada mes como una cuenta más, para que la marques pagada.`}</small></div>
    <div class="field" id="feef"><label for="feeacc">${T`La comisión se anota en`}</label><select id="feeacc"><option value="">${current ? esc(current.name) : T`una cuenta nueva`}</option>${others.map(a => `<option value="${a.id}">${T`la cuenta que ya tengo: ${esc(a.name)}`}</option>`).join("")}</select></div>
    <div class="field"><span id="main-l">${T`¿Pagas casi todo desde este banco?`}</span><div class="seg" id="main" role="group" aria-labelledby="main-l"><button data-v="1">${T`Sí, es el principal`}</button><button data-v="0">${T`No`}</button></div></div>
    <div class="field"><span id="incbank-l">${T`¿Aquí te llega el sueldo?`}</span><div class="seg" id="incbank" aria-describedby="incbank-h" role="group" aria-labelledby="incbank-l"><button data-v="1">${T`Sí`}</button><button data-v="0">${T`No`}</button></div><small id="incbank-h">${T`Desde ese banco transfieres a los demás. Si no marcas ninguno, se supone que llega al principal.`}</small></div>
    <button class="btn primary big" id="ok">${T`Guardar`}</button>
    ${b && !b.is_main ? `<div class="row-btns" style="margin-top:16px">${b.closed ? `<button class="btn" id="open">${T`Lo volví a usar`}</button>` : `<button class="btn" id="close">${T`Ya no uso este banco`}</button>`}</div>` : ""}`, sh => {
    const sync = () => {
      $$("#main button", sh).forEach(x => press(x, x.dataset.v === (isMain ? "1" : "0")));
      $$("#incbank button", sh).forEach(x => press(x, x.dataset.v === (isIncome ? "1" : "0")));
      $("#feef", sh).hidden = !parseAmt($("#fee", sh).value);
    };
    sync();
    $("#fee", sh).oninput = sync;
    $$("#main button", sh).forEach(x => x.onclick = () => { if (b?.is_main || isFirst) return toast(T`Para cambiar el principal, marca otro banco como principal`); isMain = x.dataset.v === "1"; sync(); });
    $$("#incbank button", sh).forEach(x => x.onclick = () => { isIncome = x.dataset.v === "1"; sync(); });
    $("#ok", sh).onclick = () => {
      const name = $("#n", sh).value.trim();
      if (!name) return toast(T`Escribe el nombre del banco`);
      const fee = parseAmt($("#fee", sh).value) || 0, link = +$("#feeacc", sh).value || null, before = b?.name;
      const bank = b || { id: nextId(D.banks), sort: nextId(D.banks), closed: 0, note: "", fee_account_id: null };
      Object.assign(bank, { name, fee, is_main: isMain ? 1 : 0, is_income: isIncome ? 1 : 0 });
      if (!b) D.banks.push(bank);
      if (isIncome) D.banks.forEach(x => { if (x !== bank) x.is_income = 0; });
      if (isMain) { D.banks.forEach(x => { if (x !== bank) x.is_main = 0; }); D.accounts.forEach(a => { if (a.bank_id === bank.id) a.bank_id = null; }); }
      if (link && fee) {
        if (bank.fee_account_id && bank.fee_account_id !== link) retireFee(bank.fee_account_id);
        D.banks.forEach(x => { if (x.fee_account_id === link) x.fee_account_id = null; });
        bank.fee_account_id = link;
      }
      D.banks.forEach(x => syncFee(x, x === bank && before !== name ? before : null));
      save(); closeSheet(); render(); toast(b ? T`Banco actualizado` : T`Banco agregado`);
    };
    if ($("#close", sh)) $("#close", sh).onclick = () => {
      const using = D.accounts.filter(a => a.bank_id === b.id && !a.end_ym && a.id !== b.fee_account_id);
      if (using.length) return toast(T`Primero cambia de banco: ${using.map(a => a.name).join(", ")}`);
      if (!confirm(T`¿Ya no usas ${b.name}? Su comisión deja de aparecer desde este mes.`)) return;
      b.closed = 1; syncFee(b);
      if (!D.transfers.some(r => r.bank_id === b.id) && !D.accounts.some(a => a.bank_id === b.id)) D.banks = D.banks.filter(x => x !== b);
      save(); closeSheet(); render();
    };
    if ($("#open", sh)) $("#open", sh).onclick = () => { b.closed = 0; syncFee(b); save(); closeSheet(); render(); };
  });
}

// ================================================================ MORE (accounts, banks, backup, install)
function viewMore() {
  const activeList = D.accounts.filter(a => !a.one_off && (!a.end_ym || a.end_ym >= thisYm)).sort((a, b) => (a.is_savings - b.is_savings) || (catOfAccount(a)?.sort || 0) - (catOfAccount(b)?.sort || 0) || a.sort - b.sort);  // by category
  const ended = D.accounts.filter(a => !a.one_off && a.end_ym && a.end_ym < thisYm);
  const lastBackup = D.last_backup ? new Date(D.last_backup).toLocaleDateString(LOCALE, { day: "numeric", month: "long", year: "numeric" }) : null;
  const bills = activeList.filter(a => !a.is_savings), savings = activeList.filter(a => a.is_savings);
  const row = a => `<button type="button" class="item" data-a="${a.id}">${accIcon(a.icon)}<span class="nm">${esc(a.name)}<small>${a.is_savings ? a.goal_total ? T`meta ${money(a.goal_total)}` : a.default_amount ? T`${money(a.default_amount)} al mes` : T`sin meta` : `${catOfAccount(a) ? `${esc(catOfAccount(a).name)} · ` : ""}${a.frequency === "yearly" ? T`una vez al año, en ${monIn(a.yearly_month - 1)}` : T`todos los meses`}`}${openBanks().length > 1 && (feeBankOf(a) || a.bank_id) ? ` · ${feeBankOf(a) ? T`comisión de ${esc(feeBankOf(a).name)}` : T`desde ${esc(bankOf(a)?.name)}`}` : ""}</small></span><span aria-hidden="true">›</span></button>`;
  let h = `<h1 style="margin-bottom:14px">${T`Más`}</h1>
  <div class="list settings" style="margin-bottom:18px"><button type="button" class="item" id="news"><span class="ic c-white">${svg("bell")}</span><span class="nm">${T`Novedades`}<small>${newsDate(NEWS[0])}</small></span>${newsSeen() < NEWS_ID ? newTag() : ""}<span aria-hidden="true">›</span></button></div>
  <div class="card"><h2>${svg("save")} ${T`Copia de seguridad`}</h2>
    <p class="sub">${T`Tus datos están solo en este dispositivo. Si lo cambias o lo pierdes, una copia te los devuelve.`}</p>
    <p class="tip">${T`<b>Consejo:</b> guárdala en Drive, iCloud u OneDrive.`}</p>
    <p style="font-weight:700">${lastBackup ? T`Última copia: ${lastBackup}` : T`Aún no has guardado ninguna copia.`}</p>
    <p class="sub" id="persist" hidden></p>
    <div class="row-btns"><button class="btn primary" id="save">${T`Guardar copia`}</button><button class="btn" id="open">${T`Abrir una copia`}</button></div>
    ${canPickFolder ? `<div class="dirline"><span id="dirname">${T`Las copias van a Descargas.`}</span><button class="btn small" id="dir">${T`Elegir carpeta`}</button></div>` : ""}</div>
  <div class="card"><h2>${svg("receipt")} ${T`Hoja de cálculo`}</h2>
    <p class="sub">${T`Tus datos en Excel, con gráfico y resúmenes, o en CSV. ¿Llevas tus cuentas en otra hoja? Descarga una para llenar e importar.`}</p>
    <div class="row-btns"><button class="btn add" id="xlsx">${T`Descargar en Excel`}</button><button class="btn" id="csv">${T`Descargar CSV`}</button><button class="btn" id="tpl">${T`Hoja de cálculo para importar`}</button></div></div>
  <div class="section-title"><h2>${T`Mis cuentas`}</h2><span class="spacer"></span><button class="btn small add" id="add">${T`+ Cuenta`}</button></div>
  <p class="sub">${T`Toca una cuenta para cambiarla o dejar de pagarla.`}</p>
  <div class="list settings">${bills.map(row).join("")}</div>
  ${billCats().length > 1 ? `<button class="btn small" id="catorder" style="margin-top:12px">${T`Ordenar categorías`}</button>` : ""}
  <div class="section-title"><h2>${T`Mis ahorros`}</h2><span class="spacer"></span><button class="btn small add" id="addsav">${T`+ Ahorro`}</button></div>
  ${savings.length ? `<div class="list settings">${savings.map(row).join("")}</div>` : `<p class="sub">${T`Guarda algo cada mes, para una meta o para emergencias.`}</p>`}
  ${ended.length ? `<details class="card" style="margin-top:18px"><summary style="font-weight:800;cursor:pointer">${T`Cuentas y ahorros terminados (${ended.length})`}</summary><div class="list settings" style="margin-top:12px">${ended.map(a => `<button type="button" class="item" data-a="${a.id}">${accIcon(a.icon)}<span class="nm">${esc(a.name)}<small>${T`hasta ${ymIn(a.end_ym)}`}</small></span><span aria-hidden="true">›</span></button>`).join("")}</div></details>` : ""}
  <div style="height:22px"></div>
  <div class="card"><h2>${T`Cuándo pagas`}</h2>
    <div class="field"><span id="dnext-l">${T`Cuentas`}</span><div class="seg" id="dnext" aria-describedby="dnext-h" role="group" aria-labelledby="dnext-l"><button data-v="0">${T`Mismo mes`}</button><button data-v="1">${T`Mes vencido`}</button></div>
    <small id="dnext-h">${T`Mes vencido: la cuenta de diciembre la pagas en enero, y el aviso llega en enero.`}</small></div>
    <div class="field"><span id="halves-l">${T`Ingresos`}</span><div class="seg" id="halves" aria-describedby="halves-h" role="group" aria-labelledby="halves-l"><button data-v="0">${T`Mensual`}</button><button data-v="1">${T`Quincenal`}</button></div>
    <small id="halves-h">${T`Quincenal: anotas los dos pagos y se suman.`}</small></div></div>
  ${budgetCard()}
  ${banksCard()}
  <div style="height:22px"></div>
  ${standalone() ? "" : `<div class="card"><h2>${svg("install")} ${T`Instalar en la pantalla de inicio`}</h2><p class="sub">${T`Así se abre como una app, tus datos quedan más seguros y, después de abrirla una vez, funciona sin internet.`}</p>
    <button class="btn primary" id="install">${installEvt ? T`Instalar ahora` : T`Ver cómo instalar`}</button></div>`}
  <div class="card"><h2>${T`Idioma`}</h2>${langSwitch()}</div>
  <div class="card"><h2>${T`País`}</h2>${formatFields(false)}<small class="sub" style="display:block">${T`Cambiarlo no convierte tus montos: cada uno mantiene su número y solo cambia cómo se escribe.`}</small></div>
  <div class="card"><h2>${T`Ayuda`}</h2><p class="sub">${T`Un recorrido corto por lo principal.`}</p><button class="btn" id="tour">${T`Ver cómo se usa`}</button></div>
  <div class="card"><h2>${svg("comment")} ${T`Tu opinión`}</h2><p class="sub">${T`¿Qué mejorarías? Se abre una página aparte, con tres preguntas cortas. La app no envía nada de lo que anotas.`}</p>
    <a class="btn" id="feedback" href="${FEEDBACK_URL[LANG]}" target="_blank" rel="noopener noreferrer">${T`Enviar un comentario`}</a></div>
  <div class="card"><h2>${svg("lock")} ${T`Privacidad`}</h2><p style="margin:0">${T`Finanxe no tiene cuentas de usuario ni servidor: lo que anotas queda <b>solo en este dispositivo</b> y nunca se envía a internet. Por eso es importante guardar copias.`}</p></div>
  ${DONATE_URL ? `<div class="card"><h2>${svg("heart")} ${T`Apoyar Finanxe`}</h2><p class="sub">${T`Finanxe es gratis, sin publicidad y no vende tus datos. Si te sirve, puedes apoyarlo con lo que quieras. Es opcional y no cambia nada en la app.`}</p>
    <a class="btn" href="${DONATE_URL}" target="_blank" rel="noopener noreferrer"><span class="heart">${svg("heart")}</span> ${T`Donar con Mercado Pago`}</a></div>` : ""}
  <div class="card"><h2>${T`Tu nombre`}</h2><div style="display:flex;gap:10px"><input id="name" type="text" aria-label="${T`Tu nombre`}" value="${esc(D.owner_name)}" placeholder="${T`Opcional`}"><button class="btn" id="savename">${T`Guardar`}</button></div></div>
  <div class="card" style="border-color:var(--bad)"><h2>${T`Borrar todo`}</h2><p class="sub">${T`Elimina todos los datos de este dispositivo. Guarda una copia antes.`}</p><button class="btn danger" id="reset">${T`Borrar todos mis datos`}</button></div>
  <p class="muted" style="text-align:center;font-size:14px">Finanxe ${VERSION}<br><a href="legal/#${LANG}">${T`Privacidad y términos`}</a><br>${T`Software libre (AGPL-3.0)`} <a class="gh" href="https://github.com/finanxe/app" target="_blank" rel="noopener" aria-label="${T`Código fuente`} (GitHub)" title="${T`Código fuente`} (GitHub)"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M6.766 11.328c-2.063-.25-3.516-1.734-3.516-3.656 0-.781.281-1.625.75-2.188-.203-.515-.172-1.609.063-2.062.625-.078 1.468.25 1.968.703.594-.187 1.219-.281 1.985-.281.765 0 1.39.094 1.953.265.484-.437 1.344-.765 1.969-.687.218.422.25 1.515.046 2.047.5.593.766 1.39.766 2.203 0 1.922-1.453 3.375-3.547 3.64.531.344.89 1.094.89 1.954v1.625c0 .468.391.734.86.547C13.781 14.359 16 11.53 16 8.03 16 3.61 12.406 0 7.984 0 3.563 0 0 3.61 0 8.031a7.88 7.88 0 0 0 5.172 7.422c.422.156.828-.125.828-.547v-1.25c-.219.094-.5.156-.75.156-1.031 0-1.64-.562-2.078-1.609-.172-.422-.36-.672-.719-.719-.187-.015-.25-.093-.25-.187 0-.188.313-.328.625-.328.453 0 .844.281 1.25.86.313.452.64.655 1.031.655s.641-.14 1-.5c.266-.265.47-.5.657-.656"/></svg></a></p>`;
  setHtml($("#app"), h);
  $("#save").onclick = saveBackup;
  if ($("#dir")) {
    store.getDir().then(d => { if (d && $("#dirname")) { setHtml($("#dirname"), T`Las copias van a <b>${esc(d.name)}</b>.`); $("#dir").textContent = T`Cambiar carpeta`; } });
    $("#dir").onclick = pickBackupFolder;
  }
  paintPersist();
  $("#tpl").onclick = sheetTemplate;
  $("#xlsx").onclick = exportExcel;
  $("#csv").onclick = exportCsv;
  $("#open").onclick = () => DEMO ? demoUndo(demoNoBackups()) : $("#filein").click();
  $("#add").onclick = () => accountForm();
  $("#addsav").onclick = () => accountForm(null, thisYm, true);
  if ($("#catorder")) $("#catorder").onclick = categoryOrder;
  $("#addbank").onclick = () => bankForm();
  wireBudget();
  wireLang();
  const hasAmounts = () => D.payments.length || D.income.length || D.purchases.length;
  wireFormat((patch, typed) => {
    // another country never takes the decimals away from amounts already entered: that would round them
    if (patch.country && hasAmounts()) {
      if (!confirm(T`¿Cambiar el país a ${countryName(patch.country)}? Tus montos no se convierten: cada uno mantiene su número y solo cambia cómo se escribe.`)) return false;
      patch.decimals = Math.max(patch.decimals, decimals());
    }
    if (patch.decimals === 0 && decimals() && hasAmounts() && !confirm(T`¿Quitar los decimales? Cada monto se redondea al número entero más cercano.`)) return false;
    if (patch.country) state.fmtOpen = undefined;
    setFormat(patch); save();
    if (!typed) render();
    toast(patch.country ? T`País cambiado` : T`Listo`);
  });
  $("#news").onclick = showNews;
  $("#tour").onclick = () => tour();
  $$("#halves button").forEach(x => { press(x, x.dataset.v === String(D.halves)); x.onclick = () => { D.halves = +x.dataset.v; save(); render(); toast(T`Listo`); }; });
  $$("#dnext button").forEach(x => { press(x, x.dataset.v === String(D.due_next)); x.onclick = () => { D.due_next = +x.dataset.v; save(); render(); toast(T`Listo`); }; });
  $$("[data-bank]").forEach(it => it.onclick = () => bankForm(D.banks.find(b => b.id === +it.dataset.bank)));
  $$(".settings .item[data-a]").forEach(it => it.onclick = () => accountForm(acc(+it.dataset.a)));
  if ($("#install")) $("#install").onclick = howToInstall;
  $("#savename").onclick = () => { D.owner_name = $("#name").value.trim(); save(); render(); toast(T`Guardado`); };
  $("#reset").onclick = async () => {
    if (DEMO) return demoUndo();
    if (!confirm(T`¿Borrar TODOS tus datos de este dispositivo? No se puede deshacer.`)) return;
    const word = T`BORRAR`;
    if (prompt(T`Para confirmar escribe ${word}`) !== word) return toast(T`No se borró nada`);
    const erased = saving.then(async () => { await store.put(null, true); D = null; await store.putDir(null); });
    saving = erased.catch(() => {});
    try { await erased; } catch (e) { if (D) return toast(T`No se pudieron borrar los datos: ${e?.message || e?.name || ""}`); }
    state.step = 1; render();
  };
}
// the categories of today's bills, in the person's order
const billCats = () => { const used = new Set(D.accounts.filter(a => !a.is_savings && !a.one_off && (!a.end_ym || a.end_ym >= thisYm)).map(a => a.category_id));
  return D.categories.filter(c => used.has(c.id)).sort((x, y) => x.sort - y.sort); };
// Arrows, not dragging: on a phone dragging fights with the scroll, and arrows work with a keyboard and a screen reader
function categoryOrder() {
  openSheet(T`Ordenar categorías`, `<p class="sub">${T`Así se ordenan tus cuentas cuando no hay una fecha que decida, y cuando ya están pagadas.`}</p>
    <div class="list catorder"></div><button class="btn primary big" id="ok">${T`Listo`}</button>`, sh => {
    const paint = () => {
      const cats = billCats();
      setHtml($(".catorder", sh), cats.map((c, i) => `<div class="item" data-c="${c.id}"><span class="nm">${esc(c.name)}</span>${[[-1, "↑", T`Subir ${esc(c.name)}`, !i], [1, "↓", T`Bajar ${esc(c.name)}`, i === cats.length - 1]].map(([by, sign, label, off]) =>
        `<button type="button" class="btn small" data-by="${by}" aria-label="${label}" ${off ? "disabled" : ""}>${sign}</button>`).join("")}</div>`).join(""));
      $$(".catorder button", sh).forEach(b => b.onclick = () => {
        const id = +b.closest("[data-c]").dataset.c, by = +b.dataset.by, at = cats.findIndex(c => c.id === id);
        const all = [...D.categories].sort((x, y) => x.sort - y.sort), from = all.indexOf(cats[at]), to = all.indexOf(cats[at + by]);
        all.splice(to, 0, all.splice(from, 1)[0]); all.forEach((c, i) => { c.sort = i + 1; });
        save(); paint();
        // the focus goes with the category, so it can be tapped again; at the end, to the other arrow
        const mine = $(`[data-c="${id}"]`, sh); ($(`[data-by="${by}"]:not(:disabled)`, mine) || $("button:not(:disabled)", mine)).focus();
      });
    };
    paint();
    $("#ok", sh).onclick = closeSheet;
    sh.addEventListener("close", () => render());  // however it's closed, the list behind follows the new order
  });
}
// one form for bills and another for savings (saving = true), told apart from the start: what's asked is different.
// A bill opened with saving = true was a saving all along: it's turned into one on Save, with its past months; closing leaves it as it was
function accountForm(a, startYm = thisYm, saving = false) {
  const f = a || { name: "", icon: saving ? "savings" : "other", frequency: "monthly", yearly_month: now.getMonth() + 1, is_savings: saving ? 1 : 0, default_amount: 0, start_ym: startYm };
  // it can't start after its first recorded payment (those months would hide)
  const firstPaid = a && D.payments.filter(p => p.account_id === a.id && p.amount).map(p => p.ym).sort()[0];
  let icon = iconKey(f.icon), freq = saving ? "monthly" : f.frequency, autopay = !!f.autopay, fixed = f.kind === "fixed", nextm = !!f.for_next_month;
  const turning = !!a && saving && !a.is_savings, is_savings = !!f.is_savings || turning, hasPayments = a && D.payments.some(p => p.account_id === a.id && p.amount);
  const cats = catChoices(), cat = a && !a.is_savings && cats.find(n => n === catOfAccount(a)?.name) || cats[0];
  const nameField = (label, eg) => `<div class="field"><label for="n">${label}</label><input id="n" type="text" placeholder="${eg}" value="${esc(f.name)}"></div>`;
  const iconField = `<div class="field"><span id="ic-l">${T`Ícono`}: <b id="icname">${ICON_LABEL[icon]}</b></span><div class="iconpick" role="group" aria-labelledby="ic-l">${ICONS.map(i => `<button type="button" data-i="${i}" class="${i === icon ? "on" : ""}" aria-pressed="${i === icon}" aria-label="${ICON_LABEL[i]}" title="${ICON_LABEL[i]}">${accIcon(i)}</button>`).join("")}</div></div>`;
  const fromField = a ? `<div class="field"><label for="from">${is_savings ? T`¿Desde qué mes ahorras?` : T`¿Desde qué mes la pagas?`}</label><select id="from" aria-describedby="from-h">${monthOptions(f.start_ym, -36, 12)}</select><small id="from-h">${T`Aparece en ese mes y en los siguientes. Para anotar meses más atrás, usa "‹" en el mes.`}</small></div>` : "";
  const bankField = openBanks().length > 1 ? `<div class="field"><label for="bank">${is_savings ? T`¿Desde qué banco sale?` : T`¿Desde qué banco la pagas?`}</label><select id="bank">${openBanks().map(b => `<option value="${b.is_main ? "" : b.id}" ${(f.bank_id || null) === (b.is_main ? null : b.id) ? "selected" : ""}>${esc(b.name)}${b.is_main ? ` ${T`(principal)`}` : ""}</option>`).join("")}</select></div>` : "";
  const fields = is_savings ? `${nameField(T`¿Para qué ahorras?`, T`Ej.: Vacaciones`)}
    <div class="field" id="gtotf"><label for="gtot">${T`Meta total (opcional)`}</label><input id="gtot" aria-describedby="gtot-h" class="money" inputmode="${amtMode()}" placeholder="${T`Ej.: ${money(CURRENCIES[currency()].ex * unit(), true)}`}" value="${f.goal_total ? money(f.goal_total) : ""}">
      <div class="pair"><div><label for="gym">${T`Para cuándo`}</label><select id="gym"><option value="">${T`Sin fecha`}</option>${monthOptions(f.goal_ym, 0, 60)}</select></div>
      <div><label for="gbase">${T`Ya tengo`}</label><input id="gbase" class="money" inputmode="${amtMode()}" placeholder="${money(0)}" value="${f.goal_base ? money(f.goal_base) : ""}"></div></div>
      <small id="gtot-h">${T`Con meta y fecha, Finanxe te dice cuánto apartar al mes. "Ya tengo" es lo que tenías ahorrado antes.`}</small></div>
    <div class="field" id="goalf"><label for="goal">${T`Meta de ahorro al mes (opcional)`}</label><input id="goal" class="money" inputmode="${amtMode()}" placeholder="${money(0)}" value="${f.default_amount ? money(f.default_amount) : ""}"></div>
    <div class="field" id="fixf"><span id="fix-l">${T`¿El monto se repite cada mes?`}</span><div class="seg" id="fix" aria-describedby="fix-h" role="group" aria-labelledby="fix-l"><button data-v="0">${T`No, cambia`}</button><button data-v="1">${svg("fixed")} ${T`Sí, es fijo`}</button></div><small id="fix-h">${T`Si es fijo, cada mes viene anotado con el último monto.`} ${T`Si te lo descuentan del sueldo, anota como ingreso tu sueldo antes de ese descuento: así no se resta dos veces.`}</small></div>
    ${fromField}${bankField}
    <details class="iconmore"><summary>${T`Cambiar ícono`}</summary>${iconField}</details>` : `${nameField(T`Nombre`, T`Ej.: Estacionamiento`)}
    ${iconField}
    <div class="field" id="catf"><label for="cat">${T`Categoría (opcional)`}</label><select id="cat">${cats.map(n => `<option ${n === cat ? "selected" : ""}>${esc(n)}</option>`).join("")}<option value="+">${T`+ Nueva categoría`}</option></select>
      <input id="catnew" type="text" maxlength="40" aria-label="${T`Nombre de la categoría`}" placeholder="${T`Nombre de la categoría`}" style="margin-top:8px" hidden></div>
    <div class="field"><span id="freq-l">${T`¿Cada cuánto se paga?`}</span><div class="seg" id="freq" role="group" aria-labelledby="freq-l"><button data-v="monthly">${T`Todos los meses`}</button><button data-v="yearly">${T`Una vez al año`}</button></div></div>
    <div class="field" id="monthf"><label for="month">${T`¿En qué mes?`}</label><select id="month">${MONTHS.map((m, i) => `<option value="${i + 1}" ${f.yearly_month === i + 1 ? "selected" : ""}>${m}</option>`).join("")}</select></div>
    ${fromField}
    <div class="field" id="duef"><label for="due">${T`¿Qué día vence? (opcional)`}</label><select id="due" aria-describedby="due-h"><option value="">${T`No sé / no importa`}</option>${Array.from({ length: 31 }, (_, i) => `<option value="${i + 1}" ${f.due_day === i + 1 ? "selected" : ""}>${T`Día ${i + 1}`}</option>`).join("")}</select>
      <div class="seg" id="auto" role="group" aria-label="${T`¿Cómo se paga?`}" style="margin-top:8px"><button data-v="0">${T`Lo pago yo`}</button><button data-v="1">${T`Pago automático`}</button></div><small id="due-h">${T`Con el día, el mes te avisa "vence en 3 días" o "venció". Con pago automático, no te avisa.`}</small></div>
    <div class="field" id="fixf"><span id="fix-l">${T`¿El monto se repite cada mes?`}</span><div class="seg" id="fix" aria-describedby="fix-h" role="group" aria-labelledby="fix-l"><button data-v="0">${T`No, cambia`}</button><button data-v="1">${svg("fixed")} ${T`Sí, es fijo`}</button></div><small id="fix-h">${T`Si es fijo (un seguro, un plan), cada mes viene anotado con el último monto. Si cambia, solo corriges el monto.`}</small></div>
    <div class="field" id="nmf"><span id="nm-l">${T`¿Para cuándo es?`}</span><div class="seg" id="nm" aria-describedby="nm-h" role="group" aria-labelledby="nm-l"><button data-v="0">${T`Mes actual`}</button><button data-v="1">${monthPage(ymAdd(state.ym, 1))} ${T`Mes siguiente`}</button></div><small id="nm-h">${T`Como el supermercado que compras a fin de mes para el mes que viene: se anota en el mes en que lo pagas, con una marca que dice para qué mes es.`}</small></div>
    ${bankField}`;
  openSheet(turning ? T`Convertir en ahorro` : is_savings ? (a ? T`Cambiar ahorro` : T`Nuevo ahorro`) : a ? T`Cambiar cuenta` : T`Nueva cuenta`, `${turning ? `<div class="banner"><span class="t">${T`Lo que ya anotaste pasa de gasto a ahorro, también en los meses anteriores, y cuenta para tu meta. Si antes era un gasto de verdad, mejor usa "Ya no la pago" y crea un ahorro nuevo.`}</span></div>` : ""}${fields}
    <button class="btn primary big" id="ok">${T`Guardar`}</button>
    ${a && !turning ? `<div class="row-btns" style="margin-top:16px">${!a.end_ym || a.end_ym >= thisYm ? `<button class="btn" id="stop">${is_savings ? T`Ya no ahorro en esto` : T`Ya no la pago`}</button>` : `<button class="btn" id="reactivate">${is_savings ? T`Volver a ahorrar` : T`La volví a pagar`}</button>`}${hasPayments ? "" : `<button class="btn danger" id="del">${T`Borrar`}</button>`}</div>
      <p class="sub" style="margin-top:8px">${is_savings ? T`"Ya no ahorro en esto" lo quita de los próximos meses, pero guarda lo que ya anotaste.` : T`"Ya no la pago" la quita de los próximos meses, pero guarda lo que ya anotaste.`}</p>
      ${is_savings || feeBankOf(a) ? "" : `<button class="btn" id="tosav">${svg("savings")} ${T`Convertir en ahorro`}</button>`}` : ""}`, sh => {
    const sync = () => {
      $$("#freq button", sh).forEach(b => press(b, b.dataset.v === freq));
      $$("#auto button", sh).forEach(b => press(b, b.dataset.v === (autopay ? "1" : "0")));
      $$("#fix button", sh).forEach(b => press(b, b.dataset.v === (fixed ? "1" : "0")));
      $$("#nm button", sh).forEach(b => press(b, b.dataset.v === (nextm ? "1" : "0")));
      if (!is_savings) $("#monthf", sh).hidden = freq !== "yearly";
    };
    sync();
    // a new bill with a known name ("Luz") proposes its category, until the person chooses one
    let chosen = !!a;
    if (!is_savings) $("#cat", sh).onchange = e => { chosen = true; const n = $("#catnew", sh); n.hidden = e.target.value !== "+"; if (!n.hidden) n.focus(); };
    if (!is_savings) $("#n", sh).oninput = e => { if (!chosen) $("#cat", sh).value = TEMPLATES.find(t => !t[4] && sameName(t[0], e.target.value.trim()))?.[2] || cats[0]; };
    $$(".iconpick button", sh).forEach(b => b.onclick = () => {
      icon = b.dataset.i; $("#icname", sh).textContent = ICON_LABEL[icon];
      $$(".iconpick button", sh).forEach(x => { press(x, x === b); });
    });
    $$("#freq button", sh).forEach(b => b.onclick = () => { freq = b.dataset.v; sync(); });
    $$("#auto button", sh).forEach(b => b.onclick = () => { autopay = b.dataset.v === "1"; sync(); });
    $$("#fix button", sh).forEach(b => b.onclick = () => { fixed = b.dataset.v === "1"; sync(); });
    $$("#nm button", sh).forEach(b => b.onclick = () => { nextm = b.dataset.v === "1"; sync(); });
    $("#ok", sh).onclick = () => {
      const name = $("#n", sh).value.trim();
      if (!name) return toast(is_savings ? T`Escribe para qué ahorras` : T`Escribe el nombre de la cuenta`);
      let cat = is_savings ? null : $("#cat", sh).value;
      if (cat === "+") {
        const typed = $("#catnew", sh).value.trim();
        if (!typed) { $("#catnew", sh).focus(); return toast(T`Escribe el nombre de la categoría`); }
        if (catNames("Ahorro").some(n => sameName(n, typed))) return toast(T`Para ahorrar, usa "+ Ahorro"`);
        cat = cats.find(n => sameName(n, typed)) || typed;  // "casa" is the "Casa" there already is
      }
      const month = freq !== "yearly" ? null : is_savings ? f.yearly_month : +$("#month", sh).value, goal = is_savings ? parseAmt($("#goal", sh).value) || 0 : 0;
      const goal_total = is_savings ? parseAmt($("#gtot", sh).value) || null : null;
      const gfields = { goal_total, goal_ym: goal_total ? $("#gym", sh).value || null : null, goal_base: is_savings ? parseAmt($("#gbase", sh).value) || 0 : 0 };
      const bank_id = $("#bank", sh) ? (+$("#bank", sh).value || null) : (a?.bank_id ?? null);
      const due_day = is_savings ? null : +$("#due", sh).value || null, autopay_ = due_day && !is_savings ? (autopay ? 1 : 0) : 0;
      const fee = a && D.banks.find(b => b.fee_account_id === a.id);
      const from_ym = a ? $("#from", sh).value : startYm;
      // fixed: bills and savings alike (a saving taken from the pay); "automatic" (only from older data) stays unless made fixed
      const kind = fixed ? "fixed" : a?.kind === "automatic" ? "automatic" : "variable";
      const moved = a && from_ym !== a.start_ym;
      if (moved && from_ym < firstMonth()) return toast(T`Tu registro empieza en ${ymIn(firstMonth())}: para ir más atrás usa "‹" en el mes y "Agregar mes"`);
      if (moved && firstPaid && from_ym > firstPaid) return toast(T`Tiene pagos anotados desde ${ymIn(firstPaid)}: elige ese mes o uno anterior`);
      if (moved && a.end_ym && from_ym > a.end_ym) return toast(T`Dejó de pagarse en ${ymIn(a.end_ym)}: elige un mes anterior`);
      if (a) a.start_ym = from_ym;
      if (a) Object.assign(a, { name, icon, frequency: freq, yearly_month: month, is_savings: is_savings ? 1 : 0, bucket: is_savings ? null : a.bucket ?? null, bank_id, due_day, autopay: autopay_, kind, for_next_month: !is_savings && nextm ? 1 : 0, ...gfields, default_amount: fee ? a.default_amount : goal, category_id: catId(is_savings ? "Ahorro" : cat) });
      else { Object.assign(newAccount({ name, icon, cat, yearly_month: month || 0, is_savings, goal, from_ym, kind }), { bank_id, due_day, autopay: autopay_, for_next_month: !is_savings && nextm ? 1 : 0, ...gfields }); }
      save(); closeSheet(); render(); toast(turning ? T`Ahora es un ahorro` : is_savings ? (a ? T`Ahorro actualizado` : T`Ahorro agregado`) : a ? T`Cuenta actualizada` : from_ym === thisYm ? T`Cuenta agregada` : T`Cuenta agregada desde ${ymIn(from_ym)}`);
    };
    if ($("#tosav", sh)) $("#tosav", sh).onclick = () => accountForm(a, startYm, true);
    if ($("#stop", sh)) $("#stop", sh).onclick = () => { if (!confirm(is_savings ? T`¿Ya no ahorras en "${a.name}"? Dejará de aparecer desde el próximo mes.` : T`¿Ya no pagas "${a.name}"? Dejará de aparecer desde el próximo mes.`)) return; a.end_ym = thisYm; save(); closeSheet(); render(); };
    if ($("#reactivate", sh)) $("#reactivate", sh).onclick = () => { a.end_ym = null; save(); closeSheet(); render(); toast(is_savings ? T`Ahorro activo otra vez` : T`Cuenta activa otra vez`); };
    if ($("#del", sh)) $("#del", sh).onclick = () => { if (!confirm(T`¿Borrar "${a.name}"?`)) return; D.payments = D.payments.filter(p => p.account_id !== a.id); D.withdrawals = D.withdrawals.filter(w => w.account_id !== a.id); D.accounts = D.accounts.filter(x => x !== a); D.banks.forEach(b => { if (b.fee_account_id === a.id) { b.fee_account_id = null; b.fee = 0; } }); save(); closeSheet(); render(); };
  });
}
// ---- install. Chrome/Edge/Samsung offer a prompt (beforeinstallprompt; navigator.install in newer Chrome);
// iPhone/iPad and Safari on the Mac only have a menu, so there the steps are shown.
let installApiFailed = false;  // navigator.install exists but refused (not installable here, or the person said no)
const promptAvailable = () => !!installEvt || (!!navigator.install && !installApiFailed);
async function promptInstall() {
  if (installEvt) {
    const e = installEvt; installEvt = null;
    try { await e.prompt(); return (await e.userChoice).outcome === "accepted"; } catch { return false; }
  }
  try { await navigator.install(); return true; } catch { installApiFailed = true; return false; }
}
const installedToast = () => toast(T`Instalada. Desde ahora abre Finanxe con su ícono.`);
function installSteps() {
  const ol = x => `<ol class="install-steps">${x}</ol>`;
  if (isIOS) return ol(T`<li>Toca el botón <b>Compartir</b>: el cuadrado con una flecha hacia arriba ⬆️. Si no lo ves, toca primero <b>···</b></li><li>Busca y toca <b>"Agregar a inicio"</b>. Si aparece <b>"Abrir como app web"</b>, déjalo activado.</li><li>Toca <b>Agregar</b>.</li><li>Cierra esta página y abre Finanxe con su ícono.</li>`);
  if (isMacSafari) return ol(T`<li>En la barra de arriba, abre el menú <b>Archivo</b>.</li><li>Elige <b>"Agregar al Dock"</b> y confirma.</li><li>Abre Finanxe desde su ícono en el Dock.</li>`);
  return ol(T`<li>Toca el menú <b>⋮</b> del navegador (arriba a la derecha).</li><li>Toca <b>"Instalar app"</b> o <b>"Agregar a pantalla principal"</b>.</li><li>Confirma. Desde ahora abre Finanxe con su ícono.</li>`);
}
// Why, in a few words. On iPhone/iPad it also has to happen first: the installed app doesn't see what was written in Safari.
function installWhy() {
  return `<ul class="install-why">
    <li>${svg("install")}<span>${T`Se abre con su ícono, como cualquier app.`}</span></li>
    <li>${svg("calendar")}<span>${T`Después de abrirla una vez, funciona sin internet.`}</span></li>
    <li>${svg("lock")}<span>${isIOS ? (isIPad ? T`Tus datos quedan a salvo: si solo usas el navegador, el iPad puede borrarlos cuando pasan días sin abrirla.` : T`Tus datos quedan a salvo: si solo usas el navegador, el iPhone puede borrarlos cuando pasan días sin abrirla.`) : T`Tus datos quedan más protegidos.`}</span></li></ul>`;
}
function viewInstallFirst() {
  const prompt = promptAvailable();
  setHtml($("#app"), `<div class="welcome"><div class="card"><div style="display:flex;justify-content:flex-end">${langSwitch()}</div>
    <div class="hero"><img src="icon.svg" alt="" width="84" height="84"></div>
    <h1 style="text-align:center">${T`Antes de empezar, instala la app`}</h1>
    ${installWhy()}
    ${isIOS ? `<p class="install-note">${T`<b>Hazlo antes de empezar:</b> lo que anotes aquí en el navegador no aparece en la app instalada.`}</p>` : ""}
    ${prompt ? `<button class="btn primary big" id="doinstall">${T`Instalar`}</button>` : installSteps()}
    <p style="text-align:center;margin:18px 0 0"><button class="btn small" id="later">${T`Ahora no, seguir aquí`}</button></p></div></div>`);
  wireLang();
  const next = () => { state.installSeen = true; render(); };
  $("#later").onclick = next;
  if ($("#doinstall")) $("#doinstall").onclick = async () => { if (await promptInstall()) { installedToast(); next(); } else render(); };
}
async function howToInstall() {
  if (promptAvailable()) { if (await promptInstall()) installedToast(); render(); return; }
  openSheet(T`Instalar Finanxe`, `${installWhy()}${installSteps()}
    ${iosMove() ? `<div class="banner" style="margin:0"><span class="t">${T`<b>Antes de instalar, guarda una copia.</b> La app instalada empieza vacía: ahí toca "Ya tengo una copia guardada" y ábrela.`}</span><button class="btn small" id="backup3">${T`Guardar copia`}</button></div>` : ""}`,
    sh => { if ($("#backup3", sh)) $("#backup3", sh).onclick = saveBackup; });
}

// ================================================================ spreadsheet (CSV): template to fill and import
// One row per account, one column per month ("Cuenta;Categoría;Julio 2026;…"), ";" separated with a BOM so Excel
// in Spanish opens it in columns. The file that comes back is untrusted: every cell is parsed and validated.
const INCOME_ROW = T`Ingreso del mes`, INCOME_CAT = T`(ingreso)`, INCOME_CATS = ["(ingreso)", "(income)", "(receita)"];
const MON_KEYS = { ene: 1, jan: 1, feb: 2, fev: 2, mar: 3, abr: 4, apr: 4, may: 5, mai: 5, jun: 6, jul: 7, ago: 8, aug: 8, sep: 9, set: 9, oct: 10, out: 10, nov: 11, dic: 12, dec: 12, dez: 12 };
const csvCell = v => { let x = String(v ?? ""); if (/^[=+\-@\t\r]/.test(x)) x = "'" + x; return /[;",\n\r]/.test(x) ? `"${x.replace(/"/g, '""')}"` : x; };
function parseCsv(text) {
  text = text.replace(/^\uFEFF/, "").replace(/^sep=.\r?\n/i, "");
  const first = text.split(/\r?\n/, 1)[0], count = c => first.split(c).length;
  const sep = [";", ",", "\t"].sort((a, b) => count(b) - count(a))[0];
  const rows = []; let row = [], cell = "", q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) { if (c === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += c; }
    else if (c === '"') q = true;
    else if (c === sep) { row.push(cell); cell = ""; }
    else if (c === "\n" || c === "\r") { if (c === "\r" && text[i + 1] === "\n") i++; row.push(cell); rows.push(row); row = []; cell = ""; }
    else cell += c;
  }
  if (cell !== "" || row.length) { row.push(cell); rows.push(row); }
  return rows.map(r => r.map(x => x.trim())).filter(r => r.some(Boolean));
}
// a month header as Excel may have rewritten it: "Julio 2026", "jul-26", "07-2026", "2026-07", "01-07-2026", a date serial
function parseYmHeader(h) {
  const x = h.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/^'/, "").trim();
  const ok = (y, m) => { y = +y; m = +m; if (y < 100) y += 2000; return y >= 1990 && y <= 2100 && m >= 1 && m <= 12 ? `${y}-${pad2(m)}` : null; };
  let r;
  if ((r = x.match(/^(\d{4})[-/.](\d{1,2})([-/.]\d{1,2})?$/))) return ok(r[1], r[2]);
  if ((r = x.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{2,4})$/))) return ok(r[3], r[2]);
  if ((r = x.match(/^(\d{1,2})[-/.](\d{4})$/))) return ok(r[2], r[1]);
  if ((r = x.match(/^([a-z]{3})[a-z]*\.?[\s\-/.]*(de\s+)?(\d{2}|\d{4})$/)) && MON_KEYS[r[1]]) return ok(r[3], MON_KEYS[r[1]]);
  if ((r = x.match(/^(\d{1,2})[\s\-/.]+([a-z]{3})[a-z]*\.?[\s\-/.]+(\d{2}|\d{4})$/)) && MON_KEYS[r[2]]) return ok(r[3], MON_KEYS[r[2]]);
  if (/^\d{5}$/.test(x)) { const d = new Date(Date.UTC(1899, 11, 30) + +x * 864e5); return ok(d.getUTCFullYear(), d.getUTCMonth() + 1); }
  return null;
}
const sameName = (a, b) => a.trim().toLowerCase() === b.trim().toLowerCase();
async function shareOrDownload(blob, name, title, savedMsg) {
  const file = new File([blob], name, { type: blob.type });
  if (navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file], title }); return true; }
    catch (e) { if (e.name === "AbortError") return false; }
  }
  const url = URL.createObjectURL(blob), a = document.createElement("a");
  a.href = url; a.download = name; document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
  toast(savedMsg);
  return true;
}
// ================================================================ export to Excel (a simpler twin of Finanxe+'s)
// Sheets: Summary (cards, a chart and two tables), Months (one row per month), Movements (one row per bill and month)
// and one per year (bills in rows, months in columns).
// Movements holds the data in blue; everything else is a formula over it, so edits in Excel recalculate. Every formula
// also carries the value the app computed, for viewers that don't recalculate. The numbers are the Month view's:
// income, what came back from loans, spending and savings of the bills active that month.
// money formats: the symbol in use, where the country puts it
// ("S/" #,##0.00 or #,##0.00 "€"). Excel shows the separators of the computer opening it.
const xlMoney = (dash = false) => {
  const num = decimals() ? "#,##0.00" : "#,##0", parts = amountParts(1, 0), at = parts.findIndex(p => p.type === "currency");
  const sym = `"${symbol()}"`, sp = parts.some(p => /\s$/.test(p.value)) ? " " : "";
  const pos = at < parts.findIndex(p => p.type === "integer") ? sym + sp + num : num + sp + sym;
  return `${pos};[Red]-${pos}` + (dash ? ';"–"' : "");
};
const XL_BLUE = "1F4FD8";
const XL_PAGE = "FFF4D6", XL_CREAM2 = "F3ECDC", XL_BLACK = "Arial Black";
function xlStyles() {
  const XL_MONEY_ = xlMoney(), XL_MONEY0_ = xlMoney(true);
  const loc = XL_LOCALE, cell = { fill: "FFFFFF", border: "t1 b1 l1 r1" };
  const st = {
    page: { fill: XL_PAGE }, shadow: { fill: "000000" },
    bar: { fill: "FFD23F", border: "b3" },
    brand: { bold: true, size: 15, color: "FFD23F", fill: "000000", border: "b3", align: "center", font: XL_BLACK },
    barText: { bold: true, size: 13, fill: "FFD23F", border: "b3", font: XL_BLACK },
    note: { size: 9, color: "2B2B2B" }, legend: { bold: true, size: 9, color: XL_BLUE },
    section: { bold: true, color: "FFFFFF", fill: "000000", font: XL_BLACK },
    head: { bold: true, color: "FFFFFF", fill: "000000", border: "t1 b1 l1 r1" },
    headR: { bold: true, color: "FFFFFF", fill: "000000", align: "right", border: "t1 b1 l1 r1" },
    label: { bold: true, ...cell }, year: { align: "center", color: "6B6B6B", ...cell }, yearB: { bold: true, align: "left", ...cell },
    month: { num: loc + "mmm yyyy", align: "left", ...cell }, count: { align: "center", ...cell },
    money: { num: XL_MONEY_, ...cell }, money0: { num: XL_MONEY0_, ...cell },
    inMoney: { num: XL_MONEY0_, color: XL_BLUE, ...cell }, inText: { color: XL_BLUE, ...cell },
    inStatus: { bold: true, align: "center", color: XL_BLUE, ...cell }, inMonth: { num: loc + "mmm yyyy", align: "left", color: XL_BLUE, ...cell },
    totalLabel: { bold: true, fill: XL_CREAM2, border: "t3 b1 l1 r1" }, total: { bold: true, num: XL_MONEY0_, fill: XL_CREAM2, border: "t3 b1 l1 r1" },
    headMonth: { bold: true, color: "FFFFFF", fill: "000000", align: "right", num: loc + "mmmm", border: "t1 b1 l1 r1" },
    grid: { num: XL_MONEY0_, ...cell }, gridOff: { num: XL_MONEY0_, fill: "E6E6E6", color: "6B6B6B", border: cell.border },
    acc: { ...cell }, catFirst: { bold: true, ...cell }, catRest: { fill: "FFFFFF", border: "l1 r1" },
    rowTotal: { bold: true, num: XL_MONEY0_, fill: XL_CREAM2, border: cell.border }, rowAvg: { num: XL_MONEY0_, color: "6B6B6B", fill: XL_CREAM2, border: cell.border },
    sumLabel: { bold: true, fill: XL_CREAM2, border: "t2 b1 l1 r1" }, sum: { bold: true, num: XL_MONEY0_, fill: XL_CREAM2, border: "t2 b1 l1 r1" },
    sumPlainLabel: { bold: true, ...cell }, sumPlain: { num: XL_MONEY0_, ...cell },
    balanceLabel: { bold: true, size: 12, fill: "7DF9C7", border: "t3 b3 l3 r3" }, balance: { bold: true, size: 12, num: XL_MONEY0_, fill: "7DF9C7", border: "t3 b3 l1 r1" },
  };
  // first row of a category group: a thicker line on top (reads like merged cells without merging)
  for (const k of ["grid", "gridOff", "acc", "rowTotal", "rowAvg", "catFirst"]) st[k + "_g"] = { ...st[k], border: "t2 b1 l1 r1" };
  // the summary tiles use the app's colors: money in, money out, savings, and yellow for the rest
  for (const [k, color] of Object.entries({ in: "9BD3FF", out: "FFA898", save: "7DF9C7", yellow: "FFD23F", lilac: "C4B5FD" })) {
    st["tileLabel_" + k] = { bold: true, size: 9, fill: color, border: "t3 l3 r3 b1" };
    st["tile_" + k] = { bold: true, size: 20, fill: color, num: XL_MONEY_, align: "left", border: "l3 r3 b3", font: XL_BLACK };
  }
  return st;
}
const XL_HIGHLIGHT = {
  paid: { bold: true, color: "0B5D3B", fill: "7DF9C7" }, pending: { bold: true, color: "000000", fill: "FFD23F" },
  skip: { color: "666666", fill: "E6E6E6" }, negative: { bold: true, color: "B00020", fill: "FFE3E8" },
};

function buildExcel() {
  const wb = new XlsxBook(xlStyles(), XL_HIGHLIGHT);
  const S = wb.sheet(T`Resumen`), H = wb.sheet(T`Meses`), M = wb.sheet(T`Movimientos`);
  S.tab = "FFD23F"; H.tab = "9BD3FF"; M.tab = "FFA898";
  const spendWord = T`Gasto`, saveWord = T`Ahorro`;
  const st = { paid: T`Pagada`, pending: T`Por pagar`, skip: T`No aplica` };
  const catOf = a => D.categories.find(c => c.id === a.category_id);
  const accts = [...D.accounts].sort((a, b) => (a.is_savings - b.is_savings) || ((catOf(a)?.sort ?? 99) - (catOf(b)?.sort ?? 99)) || (a.sort - b.sort) || a.name.localeCompare(b.name));
  const order = new Map(accts.map((a, i) => [a.id, i]));
  const pays = D.payments.filter(p => { const a = acc(p.account_id); return a && isActive(a, p.ym); })
    .sort((a, b) => a.ym.localeCompare(b.ym) || order.get(a.account_id) - order.get(b.account_id));
  const yms = [...D.payments.map(p => p.ym), ...D.income.map(i => i.ym)].sort();
  const months = [];
  for (let ym = yms[0] || thisYm; ym <= (yms[yms.length - 1] || thisYm); ym = ymAdd(ym, 1)) months.push(ym);

  // ---- Movements: the data
  const mcols = [T`Mes`, T`Año`, T`Categoría`, T`Cuenta`, T`Tipo`, T`Monto`, T`Estado`, T`Nota`];
  const col = (t, i) => `${t}[${mcols[i]}]`;
  const [MONTH, YEAR, CAT, ACC, TYPE, AMT, STAT] = mcols.map((_, i) => col("Movements", i));
  mcols.forEach((h, i) => { M.set(1, i + 1, h, i === 5 ? "headR" : "head"); M.widths[i + 1] = [12, 7, 18, 28, 10, 13, 13, 40][i]; });
  M.freezeRow = 1;
  const mov = pays.map((p, i) => {
    const a = acc(p.account_id), r = i + 2;
    const type = a.is_savings ? saveWord : spendWord, status = p.paid ? "paid" : p.amount === 0 ? "skip" : "pending";
    M.set(r, 1, xlSerial(p.ym), "inMonth");
    M.set(r, 2, { f: `YEAR(A${r})`, v: +p.ym.slice(0, 4) }, "year");
    M.set(r, 3, a.is_savings ? saveWord : catOf(a)?.name || "", "inText");
    M.set(r, 4, a.name, "inText");
    M.set(r, 5, type, "inText");
    M.set(r, 6, p.amount, "inMoney");
    M.set(r, 7, st[status], "inStatus");
    M.set(r, 8, [p.note, p.extra_note].filter(Boolean).join(" · "), "inText");
    return { ym: p.ym, id: a.id, acc: a.name, cat: a.is_savings ? saveWord : catOf(a)?.name || "", type, amount: p.amount, status };
  });
  const mlast = Math.max(2, mov.length + 1);
  M.table("Movements", 1, 1, mlast, mcols.length);
  for (const k in st) M.whenEquals(`G2:G${mlast}`, st[k], k);
  M.choices(`G2:G${mlast}`, Object.values(st));
  M.choices(`E2:E${mlast}`, [spendWord, saveWord]);
  const movSum = f => sum(mov.filter(m => Object.entries(f).every(([k, v]) => k === "year" ? m.ym.startsWith(v) : m[k] === v)).map(m => m.amount));

  // ---- Months: one row per month
  const hcols = [T`Mes`, T`Año`, T`Ingreso`, T`Cobrado`, T`Pagos`, T`Ahorro`, T`Te queda`, T`Pagadas`, T`Cuentas`];
  const [HMONTH, HYEAR, HINC, HCOL, HPAY, HSAV, HLEFT] = hcols.map(h => `History[${h}]`);
  hcols.forEach((h, i) => { H.set(1, i + 1, h, i < 2 ? "head" : "headR"); H.widths[i + 1] = [13, 7, 15, 13, 15, 13, 15, 10, 10][i]; });
  H.freezeRow = 1;
  const hv = {};
  months.forEach((ym, i) => {
    const r = i + 2, inc = incomeFor(ym).amount, coll = collectedIn(ym);
    const pay = movSum({ ym, type: spendWord }), sav = movSum({ ym, type: saveWord });
    const nPaid = mov.filter(m => m.ym === ym && m.status === "paid").length, nAcc = mov.filter(m => m.ym === ym && m.status !== "skip").length;
    hv[ym] = { inc, coll, pay, sav, left: inc + coll - pay - sav };
    H.set(r, 1, xlSerial(ym), "month");
    H.set(r, 2, { f: `YEAR(A${r})`, v: +ym.slice(0, 4) }, "year");
    H.set(r, 3, inc, "inMoney");
    H.set(r, 4, coll, "inMoney");
    H.set(r, 5, { f: `SUMIFS(${AMT},${MONTH},A${r},${TYPE},"${spendWord}")`, v: pay }, "money0");
    H.set(r, 6, { f: `SUMIFS(${AMT},${MONTH},A${r},${TYPE},"${saveWord}")`, v: sav }, "money0");
    H.set(r, 7, { f: `C${r}+D${r}-E${r}-F${r}`, v: hv[ym].left }, "money");
    H.set(r, 8, { f: `COUNTIFS(${MONTH},A${r},${STAT},"${st.paid}")`, v: nPaid }, "count");
    H.set(r, 9, { f: `COUNTIFS(${MONTH},A${r},${STAT},"<>${st.skip}")`, v: nAcc }, "count");
  });
  const hlast = months.length + 1;
  H.table("History", 1, 1, hlast, hcols.length);
  H.dataBar(`E2:E${hlast}`, "FF6B35");
  H.whenFormula(`G2:G${hlast}`, "$G2<0", "negative");

  // ---- Summary: a dashboard like Finanxe+'s. Figures on the left as cards with a hard shadow; the chart on the right;
  // the yearly and category tables below both, so no table row shares a height with a card row.
  // Columns: A margin, B cards, C shadow, D gap, E..K content, L the chart's shadow.
  const years = [...new Set(months.map(ym => ym.slice(0, 4)))].reverse();
  const ncol = Math.max(12, 6 + years.length);
  Object.assign(S.widths, { 1: 2, 2: 30, 3: 1.6, 4: 3, 5: 16, 11: 18, 12: 1.6 });
  for (let c = 6; c <= ncol; c++) S.widths[c] ??= 16;
  for (let c = 1; c <= ncol; c++) S.set(1, c, "", "bar");
  S.set(1, 2, "FINANXE", "brand");
  S.set(1, 5, T`TUS CUENTAS`, "barText");
  S.heights[1] = 40;
  const range = `${ymIn(months[0])} – ${ymIn(months[months.length - 1])}`;
  S.set(2, 2, T`${range}. Descargado el ${dateIn(todayISO)} desde Finanxe. Lo azul son tus datos (hoja ${M.name}); lo negro se calcula.`, "note");
  const all = Object.values(hv), totPay = sum(all.map(v => v.pay));
  const tiles = [[T`Ingreso total`, { f: `SUM(${HINC})`, v: sum(all.map(v => v.inc)) }, "in"],
    [T`Pagado en total`, { f: `SUM(${HPAY})`, v: totPay }, "out"],
    [T`Pagos, promedio al mes`, { f: `IFERROR(AVERAGE(${HPAY}),0)`, v: Math.round(totPay / months.length) }, "yellow"],
    [T`Ahorrado en total`, { f: `SUM(${HSAV})`, v: sum(all.map(v => v.sav)) }, "save"],
    [T`Te queda, promedio al mes`, { f: `IFERROR(AVERAGE(${HLEFT}),0)`, v: Math.round(sum(all.map(v => v.left)) / months.length) }, "lilac"]];
  tiles.forEach(([label, f, color], i) => {
    const r = 4 + 4 * i;
    S.set(r, 2, label, "tileLabel_" + color);
    S.set(r + 1, 2, f, "tile_" + color);
    for (const [rr, cc] of [[r + 1, 3], [r + 2, 3], [r + 2, 2]]) S.set(rr, cc, "", "shadow");  // the hard shadow, down and right
    Object.assign(S.heights, { [r]: 18, [r + 1]: 36, [r + 2]: 5, [r + 3]: 10 });
  });
  S.set(4, 5, T`EVOLUCIÓN`, "section");
  for (let c = 6; c <= 11; c++) S.set(4, c, "", "section");
  const q = `'${H.name}'!`, loc = XL_LOCALE;
  S.lineChart([5, 5], [23, 12], T`Ingreso, pagos y lo que te queda`, `${q}$A$2:$A$${hlast}`,
    [[T`Ingreso`, `${q}$C$2:$C$${hlast}`, "00B894"], [T`Pagos`, `${q}$E$2:$E$${hlast}`, "3D7DFF"], [T`Te queda`, `${q}$G$2:$G$${hlast}`, "FF6B35"]], loc + "mmm yy", xlMoney().split(";")[0].replace(".00", ""));
  for (let rr = 6; rr <= 23; rr++) S.set(rr, 12, "", "shadow");
  for (let cc = 5; cc <= 12; cc++) S.set(24, cc, "", "shadow");
  S.heights[24] = 5;
  // by year
  let r = 26;
  S.set(r, 5, T`POR AÑO`, "section");
  for (let c = 6; c <= 11; c++) S.set(r, c, "", "section");
  r++;
  [T`Año`, T`Ingreso`, T`Cobrado`, T`Pagos`, T`Ahorro`, T`Te queda`, T`Pagos al mes`].forEach((h, i) => S.set(r, 5 + i, h, i ? "headR" : "head"));
  const firstY = r + 1;
  for (const y of years) {
    r++;
    const mine = Object.entries(hv).filter(([ym]) => ym.startsWith(y)).map(([, v]) => v);
    const tot = k => sum(mine.map(v => v[k]));
    S.set(r, 5, +y, "yearB");
    [["inc", HINC], ["coll", HCOL], ["pay", HPAY], ["sav", HSAV]].forEach(([k, c], i) => S.set(r, 6 + i, { f: `SUMIFS(${c},${HYEAR},$E${r})`, v: tot(k) }, "money0"));
    S.set(r, 10, { f: `F${r}+G${r}-H${r}-I${r}`, v: tot("inc") + tot("coll") - tot("pay") - tot("sav") }, "money");
    S.set(r, 11, { f: `IFERROR(H${r}/COUNTIF(${HYEAR},$E${r}),0)`, v: Math.round(tot("pay") / mine.length) }, "money0");
  }
  S.dataBar(`H${firstY}:H${r}`, "3D7DFF");
  S.whenFormula(`J${firstY}:J${r}`, `$J${firstY}<0`, "negative");
  // spending by category and year
  r += 2;
  S.set(r, 5, T`GASTO POR CATEGORÍA`, "section");
  for (let c = 6; c < 6 + years.length; c++) S.set(r, c, "", "section");
  const hr = ++r;
  S.set(r, 5, T`Categoría`, "head");
  years.forEach((y, i) => S.set(r, 6 + i, +y, "headR"));
  const cats = [...new Set(mov.filter(m => m.type === spendWord).map(m => m.cat))];
  const firstC = r + 1;
  for (const cat of cats) {
    r++;
    S.set(r, 5, cat, "label");
    years.forEach((y, i) => S.set(r, 6 + i, { f: `SUMIFS(${AMT},${CAT},$E${r},${YEAR},${xlCol(6 + i)}$${hr},${TYPE},"${spendWord}")`, v: movSum({ cat, year: y, type: spendWord }) }, "money0"));
  }
  if (cats.length) {
    S.colorScale(`F${firstC}:${xlCol(5 + years.length)}${r}`, "FFFFFF", "FFA898");
    r++;
    S.set(r, 5, T`Pagos`, "totalLabel");
    years.forEach((y, i) => S.set(r, 6 + i, { f: `SUM(${xlCol(6 + i)}${firstC}:${xlCol(6 + i)}${r - 1})`, v: movSum({ year: y, type: spendWord }) }, "total"));
  }
  S.set(r + 2, 5, T`Si cambias un monto en ${M.name}, todo se vuelve a calcular.`, "note");
  for (let rr = 1; rr <= Math.max(r + 3, 25); rr++) for (let c = 1; c <= ncol + 1; c++) if (!S.cells.has(rr + "," + c)) S.set(rr, c, "", "page");

  // ---- One sheet per year: the classic grid (accounts in rows, months in columns), all formulas over Movements and
  // Months. Column A shows the category once per group, the group opened by a thicker line. Gray: months the bill
  // doesn't apply.
  for (const y of years) {
    const Y = wb.sheet(y);
    Y.tab = "7DF9C7"; Y.landscape = true;
    Object.assign(Y.widths, { 1: 19, 2: 28, 15: 14, 16: 13 });
    for (let c = 3; c <= 14; c++) Y.widths[c] = 11.5;
    for (let c = 1; c <= 16; c++) Y.set(1, c, "", "bar");
    Y.set(1, 1, "FINANXE", "brand");
    Y.set(1, 2, y, "barText");
    Y.heights[1] = 40;
    Y.set(2, 1, T`Cada celda suma la hoja ${M.name}. En gris, los meses en que esa cuenta no corre.`, "note");
    const HR = 4;
    [[1, T`Categoría`], [2, T`Cuenta`], [15, T`Total año`], [16, T`Promedio`]].forEach(([c, h]) => Y.set(HR, c, h, c <= 2 ? "head" : "headR"));
    for (let m = 1; m <= 12; m++) Y.set(HR, 2 + m, xlSerial(`${y}-${String(m).padStart(2, "0")}`), "headMonth");
    Y.freezeRow = HR;
    // the formulas find a bill by its name, so the ones with the same name (two gifts in a year) share one row; if the
    // name is also in another category, the formula asks for the category too
    const bills = new Map(), catsOf = {};
    for (const m of mov.filter(m => m.ym.startsWith(y)).sort((a, b) => order.get(a.id) - order.get(b.id))) {
      const name = m.acc.toLowerCase(), key = JSON.stringify([m.cat, name]);
      if (!bills.has(key)) bills.set(key, { name: m.acc, cat: m.cat, ids: new Set() });
      bills.get(key).ids.add(m.id);
      (catsOf[name] ||= new Set()).add(m.cat);
    }
    let r = HR, prevCat = null;
    for (const { name, cat, ids } of bills.values()) {
      r++;
      const g = cat !== prevCat ? "_g" : "", only = catsOf[name.toLowerCase()].size > 1 ? `,${CAT},"${cat.replace(/"/g, '""')}"` : "";
      Y.set(r, 1, g ? cat : "", g ? "catFirst_g" : "catRest");
      prevCat = cat;
      Y.set(r, 2, name, "acc" + g);
      const vals = [];
      for (let m = 1; m <= 12; m++) {
        const ym = `${y}-${String(m).padStart(2, "0")}`, v = sum(mov.filter(x => ids.has(x.id) && x.ym === ym).map(x => x.amount));
        vals.push(v);
        Y.set(r, 2 + m, { f: `SUMIFS(${AMT},${ACC},$B${r},${MONTH},${xlCol(2 + m)}$${HR}${only})`, v }, ([...ids].some(id => isActive(acc(id), ym)) ? "grid" : "gridOff") + g);
      }
      const nz = vals.filter(v => v);
      Y.set(r, 15, { f: `SUM(C${r}:N${r})`, v: sum(vals) }, "rowTotal" + g);
      Y.set(r, 16, { f: `IFERROR(O${r}/COUNTIF(C${r}:N${r},"<>0"),0)`, v: nz.length ? Math.round(sum(nz) / nz.length) : 0 }, "rowAvg" + g);
    }
    if (bills.size) Y.colorScale(`C${HR + 1}:N${r}`, "FFFFFF", "FFD23F");
    for (const [k, label, colRef, ls, vs] of [["pay", T`Pagos`, HPAY, "sumLabel", "sum"], ["sav", saveWord, HSAV, "sumPlainLabel", "sumPlain"],
      ["coll", T`Cobrado`, HCOL, "sumPlainLabel", "sumPlain"], ["inc", T`Ingreso`, HINC, "sumPlainLabel", "sumPlain"], ["left", T`Te queda`, HLEFT, "balanceLabel", "balance"]]) {
      r++;
      Y.set(r, 2, label, ls);
      if (k === "left") Y.set(r, 1, "", ls);
      let tot = 0;
      for (let m = 1; m <= 12; m++) {
        const v = hv[`${y}-${String(m).padStart(2, "0")}`]?.[k] || 0;
        tot += v;
        Y.set(r, 2 + m, { f: `SUMIFS(${colRef},${HMONTH},${xlCol(2 + m)}$${HR})`, v }, vs);
      }
      Y.set(r, 15, { f: `SUM(C${r}:N${r})`, v: tot }, k === "left" ? vs : "sum");
    }
  }
  // with decimals the app keeps cents and a spreadsheet wants whole units: every money cell (and the value a formula
  // carries) is divided by 100.
  if (decimals()) {
    const st = wb.styles, isMoney = k => st[k]?.num?.includes("#,##0.00");
    for (const sh of wb.sheets) for (const cell of sh.cells.values()) {
      if (!isMoney(cell.style)) continue;
      const v = cell.value;
      if (typeof v === "number") cell.value = v / unit();
      else if (v && typeof v === "object" && typeof v.v === "number") cell.value = { ...v, v: v.v / unit() };
    }
  }
  return wb.blob();
}
async function exportExcel() {
  if (!D.payments.length && !D.income.length) { toast(T`Aún no hay nada anotado para descargar.`); return; }
  await shareOrDownload(buildExcel(), T`finanxe-cuentas-${todayISO}.xlsx`, T`Cuentas de Finanxe`, T`Hoja de cálculo guardada en Descargas`);
}
// ================================================================ flat CSV (the same columns as Finanxe+'s)
// One row per payment, then the income of each month and every repayment received. Like the import template: separated
// by semicolons (what Excel expects where the decimal mark is a comma, as in Chile), UTF-8 with a BOM so the accents
// show, and csvCell quotes text a spreadsheet would read as a formula (CSV injection).
function buildCsv() {
  const yes = T`sí`, no = T`no`, catOf = a => D.categories.find(c => c.id === a.category_id);
  const rows = [T`mes,categoria,cuenta,monto,pagado,nota,extraordinario,detalle_extraordinario`.split(",")];
  const order = new Map([...D.accounts].sort((a, b) => ((catOf(a)?.sort ?? 99) - (catOf(b)?.sort ?? 99)) || a.sort - b.sort).map((a, i) => [a.id, i]));
  for (const p of [...D.payments].sort((a, b) => a.ym.localeCompare(b.ym) || (order.get(a.account_id) ?? 1e9) - (order.get(b.account_id) ?? 1e9))) {
    const a = acc(p.account_id);
    if (!a) continue;
    rows.push([p.ym, a.is_savings ? T`Ahorro` : catOf(a)?.name || "", a.name, csvAmt(p.amount), p.paid ? yes : no, p.note || "", csvAmt(p.extra || ""), p.extra_note || ""]);
  }
  for (const i of [...D.income].sort((a, b) => a.ym.localeCompare(b.ym))) rows.push([i.ym, T`Ingreso`, T`Ingreso`, csvAmt(i.amount), "", "", "", ""]);
  for (const r of [...D.repayments].sort((a, b) => a.date.localeCompare(b.date))) {
    const c = D.purchases.find(x => x.id === r.purchase_id);
    rows.push([r.date.slice(0, 7), T`Cobro recibido`, `${c?.person || ""}: ${c?.description || ""}`, csvAmt(r.amount), yes, `${r.date} ${r.note || ""}`.trim(), "", ""]);
  }
  for (const w of [...D.withdrawals].sort((a, b) => a.date.localeCompare(b.date))) {
    const a = acc(w.account_id);
    if (a) rows.push([w.date.slice(0, 7), T`Retiro de ahorro`, a.name, csvAmt(w.amount), "", `${w.date} ${w.note || ""}`.trim(), "", ""]);
  }
  return new Blob(["\uFEFF" + rows.map(r => r.map(csvCell).join(";")).join("\r\n") + "\r\n"], { type: "text/csv" });
}
async function exportCsv() {
  if (!D.payments.length && !D.income.length) { toast(T`Aún no hay nada anotado para descargar.`); return; }
  await shareOrDownload(buildCsv(), T`finanxe-datos-${todayISO}.csv`, T`Cuentas de Finanxe`, T`Archivo guardado en Descargas`);
}
function sheetTemplate() {
  const accs = D.accounts.filter(a => !a.one_off).sort((a, b) => (a.is_savings - b.is_savings) || a.sort - b.sort);
  const picked = new Set(accs.filter(a => !a.end_ym || a.end_ym >= thisYm).map(a => a.id)), extra = [];
  let withIncome = true;
  openSheet(T`Hoja de cálculo para importar`, `<p class="sub">${T`Descarga una hoja de cálculo con tus cuentas en filas y los meses en columnas, llénala en Excel, Numbers o Google Sheets y vuelve a importarla aquí. Sirve para pasar tu historia desde otra hoja de cálculo.`}</p>
    <div class="field"><span>${T`Meses`}</span><div style="display:flex;gap:10px;align-items:center"><select id="from" aria-label="${T`Desde el mes`}">${monthOptions(ymAdd(thisYm, -5), -36, 0)}</select> ${T`a`} <select id="to" aria-label="${T`Hasta el mes`}">${monthOptions(thisYm, -36, 12)}</select></div></div>
    <div class="field"><span id="pk-l">${T`Cuentas (toca para quitar o sumar)`}</span><div class="chips" id="pk" role="group" aria-labelledby="pk-l"></div></div>
    <div class="field"><label for="other">${T`¿Otra? Escríbela y toca Agregar`}</label><div style="display:flex;gap:10px"><input id="other" type="text" placeholder="${T`Ej.: Clases de piano`}"><button class="btn add" id="addother">${T`Agregar`}</button></div></div>
    <div class="field"><span id="inc-l">${T`¿Incluir el ingreso de cada mes?`}</span><div class="seg" id="inc" role="group" aria-labelledby="inc-l"><button data-v="1">${T`Sí`}</button><button data-v="0">${T`No`}</button></div></div>
    <button class="btn primary big" id="dl">${T`Descargar hoja de cálculo`}</button>
    <div class="card" style="margin-top:18px"><h2>${T`Cómo llenarla`}</h2><ul class="sub" style="margin:0;padding-left:20px;line-height:1.5">
      ${T`<li>Escribe el monto pagado en cada mes (con o sin ${symbol()} y puntos). Lo que ya tenías anotado viene lleno.</li>
      <li>Vacío = no se toca. <b>0</b> = "no aplica este mes".</li>
      <li>Los meses pasados quedan como <b>pagados</b>; el mes en curso y los siguientes, solo anotados.</li>
      <li>Puedes agregar filas con cuentas nuevas (nombre y categoría) o columnas de otros meses.</li>
      <li>Guárdala como <b>CSV</b> (en Excel: Guardar como → CSV; en Numbers: Exportar → CSV).</li>`}</ul></div>
    <button class="btn big" id="imp" style="margin-top:12px">${T`Importar una hoja de cálculo llena`}</button>`, sh => {
    const paint = () => {
      setHtml($("#pk", sh), accs.map(a => `<button class="chip ${picked.has(a.id) ? "on" : ""}" aria-pressed="${picked.has(a.id)}" data-id="${a.id}">${accIcon(a.icon)}${esc(a.name)}</button>`).join("") +
        extra.map((n, i) => `<button class="chip on" aria-pressed="true" data-x="${i}">${accIcon(TEMPLATES.find(t => sameName(t[0], n))?.[1] || "other")}${esc(n)}</button>`).join("") +
        TEMPLATES.filter(t => !accs.some(a => sameName(a.name, t[0])) && !extra.some(n => sameName(n, t[0]))).map(t => `<button class="chip" aria-pressed="false" data-t="${esc(t[0])}">${accIcon(t[1])}${esc(t[0])}</button>`).join(""));
      $$("[data-id]", sh).forEach(c => c.onclick = () => { const id = +c.dataset.id; picked.has(id) ? picked.delete(id) : picked.add(id); paint(); });
      $$("[data-x]", sh).forEach(c => c.onclick = () => { extra.splice(+c.dataset.x, 1); paint(); });
      $$("[data-t]", sh).forEach(c => c.onclick = () => { extra.push(c.dataset.t); paint(); });
      $$("#inc button", sh).forEach(b => press(b, b.dataset.v === (withIncome ? "1" : "0")));
    };
    paint();
    const add = () => { const v = $("#other", sh).value.trim().slice(0, 60); if (v && !extra.some(n => sameName(n, v)) && !accs.some(a => sameName(a.name, v))) extra.push(v); $("#other", sh).value = ""; paint(); };
    $("#addother", sh).onclick = add;
    $("#other", sh).onkeydown = e => { if (e.key === "Enter") add(); };
    $$("#inc button", sh).forEach(b => b.onclick = () => { withIncome = b.dataset.v === "1"; paint(); });
    $("#imp", sh).onclick = () => $("#csvin").click();
    $("#dl", sh).onclick = async () => {
      let from = $("#from", sh).value, to = $("#to", sh).value;
      if (from > to) [from, to] = [to, from];
      const months = []; for (let m = from; m <= to && months.length < 120; m = ymAdd(m, 1)) months.push(m);
      const rows = accs.filter(a => picked.has(a.id));
      if (!rows.length && !extra.length && !withIncome) return toast(T`Elige al menos una cuenta`);
      const catName = id => D.categories.find(c => c.id === id)?.name || "";
      const lines = [[T`Cuenta`, T`Categoría`, ...months.map(ymLabel)]];
      if (withIncome) lines.push([INCOME_ROW, INCOME_CAT, ...months.map(m => csvAmt(D.income.find(i => i.ym === m)?.amount ?? ""))]);
      for (const a of rows) lines.push([a.name, catName(a.category_id), ...months.map(m => { const p = pay(a.id, m); return p && (p.amount || !p.paid) && isActive(a, m) ? csvAmt(p.amount) : ""; })]);
      for (const n of extra) lines.push([n, TEMPLATES.find(t => sameName(t[0], n))?.[2] || catLocal("General"), ...months.map(() => "")]);
      const text = "\uFEFF" + lines.map(r => r.map(csvCell).join(";")).join("\r\n") + "\r\n";
      await shareOrDownload(new Blob([text], { type: "text/csv" }), T`finanxe-planilla-${from}-a-${to}.csv`, T`Hoja de cálculo de Finanxe`, T`Hoja de cálculo guardada en Descargas`);
    };
  });
}
// read a filled template: returns a plan (nothing changes until it's applied)
function planImport(rows) {
  if (rows.length < 2) throw new Error(T`La hoja de cálculo está vacía`);
  const head = rows[0], cols = [];
  head.forEach((h, i) => { const ym = parseYmHeader(h); if (ym) cols.push([i, ym]); });
  if (!cols.length) throw new Error(T`No encontré columnas de meses (ej: "${ymLabel(thisYm)}")`);
  const catCol = head.findIndex(h => /^(categor|category)/i.test(h.normalize("NFD").replace(/[\u0300-\u036f]/g, "")));
  const plan = { payments: [], income: [], newAccounts: [], replaced: 0, ignored: 0, months: new Set() };
  for (const r of rows.slice(1, 400)) {
    const name = toStr(r[0]).trim().slice(0, 60), cat = catCol >= 0 ? toStr(r[catCol]).trim().slice(0, 40) : "";
    if (!name) continue;
    const cells = cols.map(([i, ym]) => [ym, r[i] ?? ""]).filter(([, v]) => v !== "").map(([ym, v]) => [ym, parseAmt(v)]).filter(([, v]) => v != null);
    if (INCOME_CATS.includes(cat.toLowerCase()) || /^(ingreso|income)|^receita( do m[eê]s)?$/i.test(name)) {  // not "Receita Federal", a tax bill
      for (const [ym, v] of cells) { plan.income.push({ ym, amount: Math.min(v, 1e12) }); plan.months.add(ym); }
      continue;
    }
    let a = D.accounts.find(x => !x.one_off && sameName(x.name, name)) || plan.newAccounts.find(x => sameName(x.name, name));
    if (!a) {
      if (!cells.length) continue;
      const tpl = TEMPLATES.find(t => sameName(t[0], name));
      a = { name, icon: tpl?.[1] || "other", cat: cat || tpl?.[2] || catLocal("General"), yearly_month: tpl?.[3] || 0, is_savings: !!tpl?.[4] || /^(ahorro|saving|poupan)/i.test(cat), isNew: true };
      plan.newAccounts.push(a);
    }
    for (const [ym, v] of cells) {
      if (a.frequency === "yearly" && a.yearly_month !== +ym.slice(5) || a.isNew && a.yearly_month && a.yearly_month !== +ym.slice(5) || a.end_ym && ym > a.end_ym) { plan.ignored++; continue; }
      const old = a.isNew ? null : pay(a.id, ym);
      if (old && old.amount === v) continue;
      if (old && (old.amount || old.paid)) plan.replaced++;
      plan.payments.push({ acc: a, ym, amount: Math.min(v, 1e12) }); plan.months.add(ym);
    }
  }
  for (const i of plan.income) { const e = D.income.find(x => x.ym === i.ym); if (e && e.amount !== i.amount) plan.replaced++; }
  plan.income = plan.income.filter(i => D.income.find(x => x.ym === i.ym)?.amount !== i.amount);
  return plan;
}
function applyImport(plan) {
  for (const n of plan.newAccounts) {
    const first = plan.payments.filter(p => p.acc === n).map(p => p.ym).sort()[0] || thisYm;
    n.real = newAccount({ name: n.name, icon: n.icon, cat: n.cat, yearly_month: n.yearly_month, is_savings: n.is_savings, from_ym: first });
  }
  for (const p of plan.payments) {
    const a = p.acc.isNew ? p.acc.real : p.acc;
    if (p.ym < a.start_ym) a.start_ym = p.ym;  // history before the account started: it starts earlier
    const old = pay(a.id, p.ym);
    setPay(a.id, p.ym, { amount: p.amount, paid: p.amount === 0 ? 0 : p.ym < thisYm ? 1 : old?.paid || 0 });
  }
  for (const i of plan.income) setIncome(i.ym, i.amount);
  save();
}
$("#csvin").onchange = async e => {
  const f = e.target.files[0]; e.target.value = "";
  if (!f) return;
  if (f.size > 2e6) return toast(T`La hoja de cálculo es muy grande`);
  let plan;
  try { plan = planImport(parseCsv(await f.text())); } catch (err) { return toast(err.message || T`No pude leer la hoja de cálculo`); }
  const n = plan.payments.length + plan.income.length;
  if (!n) return toast(T`La hoja de cálculo no trae montos nuevos`);
  const months = [...plan.months].sort(), from = ymIn(months[0]), to = ymIn(months[months.length - 1]);
  openSheet(T`Importar hoja de cálculo`, `<p style="font-size:18px">${n === 1 ? T`Encontré <b>1 monto</b> entre ${from} y ${to}.` : T`Encontré <b>${n} montos</b> entre ${from} y ${to}.`}</p>
    <ul class="sub" style="line-height:1.6;padding-left:20px">
      ${plan.payments.length ? `<li>${T`${plan.payments.length} montos de cuentas`}${plan.payments.some(p => p.ym < thisYm && p.amount) ? ` ${T`(los meses pasados quedan como pagados)`}` : ""}</li>` : ""}
      ${plan.income.length ? `<li>${T`${plan.income.length} montos de ingreso`}</li>` : ""}
      ${plan.newAccounts.length ? `<li>${T`Cuentas nuevas: <b>${plan.newAccounts.map(a => esc(a.name)).join(", ")}</b>`}</li>` : ""}
      ${plan.replaced ? `<li>${plan.replaced === 1 ? T`<b>1 monto ya anotado cambia</b> por el de la hoja de cálculo` : T`<b>${plan.replaced} montos ya anotados cambian</b> por el de la hoja de cálculo`}</li>` : ""}
      ${plan.ignored ? `<li>${plan.ignored === 1 ? T`1 monto no se usa: cuentas anuales fuera de su mes, o después de que dejaste de pagarlas` : T`${plan.ignored} montos no se usan: cuentas anuales fuera de su mes, o después de que dejaste de pagarlas`}</li>` : ""}
    </ul>
    ${D.last_backup ? "" : `<p class="sub">${T`Consejo: guarda una copia antes, por si quieres volver atrás.`}</p>`}
    <button class="btn primary big" id="ok">${T`Importar`}</button>`, sh => {
    $("#ok", sh).onclick = () => { applyImport(plan); closeSheet(); state.view = "month"; state.ym = months[months.length - 1] > thisYm ? thisYm : months[months.length - 1]; render(); toast(n === 1 ? T`Listo: 1 monto importado` : T`Listo: ${n} montos importados`); };
  });
};

// ================================================================ backup
// Whether the browser promised not to clear the data when space runs low (it decides; installing helps).
async function paintPersist() {
  const el = $("#persist");
  if (!el || !navigator.storage?.persisted) return;
  let ok;
  try { ok = await navigator.storage.persisted() || await navigator.storage.persist(); } catch { return; }
  if (!$("#persist")) return;
  setHtml(el, ok ? T`✓ El navegador protege tus datos: no los borrará por falta de espacio.`
    : standalone() ? T`⚠ El navegador aún no protege tus datos: podría borrarlos si le falta espacio. Guarda copias seguido.`
    : T`⚠ El navegador aún no protege tus datos: podría borrarlos si le falta espacio o pasan semanas sin abrir Finanxe. Instálala en la pantalla de inicio y guarda copias seguido.`);
  el.hidden = false;
}
// A backup can be locked with a password: AES-GCM with a key from PBKDF2-SHA256, all in the browser (Web Crypto).
const KDF_ITER = 600000;
const b64 = u8 => { let s = ""; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode(...u8.subarray(i, i + 0x8000)); return btoa(s); };
const unb64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
async function backupKey(password, salt, iterations) {
  const base = await crypto.subtle.importKey("raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveKey"]);
  return crypto.subtle.deriveKey({ name: "PBKDF2", hash: "SHA-256", salt, iterations }, base, { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
}
async function lockBackup(json, password) {
  const salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await backupKey(password, salt, KDF_ITER);
  const data = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, new TextEncoder().encode(json)));
  return { app: "finanxe", format: DATA_FORMAT, exported_at: new Date().toISOString(),
    encrypted: { cipher: "AES-GCM", kdf: "PBKDF2-SHA256", iterations: KDF_ITER, salt: b64(salt), iv: b64(iv) }, data: b64(data) };
}
async function unlockBackup(file, password) {  // the file is untrusted: check what it asks for before using it
  const e = file.encrypted;
  if (e?.cipher !== "AES-GCM" || e.kdf !== "PBKDF2-SHA256" || !Number.isInteger(e.iterations) || e.iterations < 100000 || e.iterations > 5000000
      || typeof e.salt !== "string" || typeof e.iv !== "string" || typeof file.data !== "string") throw new Error("format");
  const key = await backupKey(password, unb64(e.salt), e.iterations);
  const plain = await crypto.subtle.decrypt({ name: "AES-GCM", iv: unb64(e.iv) }, key, unb64(file.data));  // wrong password → throws
  return JSON.parse(new TextDecoder().decode(plain));
}
// ---- a fixed folder for backups (Chrome and Edge on computers: the File System Access API; Safari and Firefox don't
// have it, and there everything stays as it was). Chosen once in More; then "Guardar copia" writes the file straight
// into it. Installed, Chrome keeps the permission; in a tab it may ask once per visit. If the folder is gone or not
// allowed, the backup is downloaded as before. Only the backup file (already encrypted when it has a password) goes there.
const canPickFolder = "showDirectoryPicker" in window && !DEMO;
async function pickBackupFolder() {
  try {
    const d = await window.showDirectoryPicker({ id: "finanxe-backups", mode: "readwrite", startIn: "documents" });
    await store.putDir(d); render(); toast(T`Las copias se guardarán en ${d.name}`);
  } catch (e) { if (e.name !== "AbortError") toast(T`No se pudo usar esa carpeta`); }
}
async function saveToFolder(blob, name) {
  if (!canPickFolder) return false;
  const dir = await store.getDir();
  if (!dir) return false;
  try {
    // asking needs the tap that got here ("Guardar copia" / "Guardar archivo")
    if (await dir.queryPermission({ mode: "readwrite" }) !== "granted" && await dir.requestPermission({ mode: "readwrite" }) !== "granted") return false;
    const w = await (await dir.getFileHandle(name, { create: true })).createWritable();
    await w.write(blob); await w.close();
    toast(T`Copia guardada en ${dir.name}`);
    return true;
  } catch { return false; }
}
function saveBackup() {
  if (DEMO) return demoUndo(demoNoBackups());
  const name = T`finanxe-copia-${todayISO}.json`;
  const done = async blob => {
    if (!await saveToFolder(blob, name) && !await shareOrDownload(blob, name, T`Copia de Finanxe`, T`Copia guardada en Descargas: muévela a Drive, iCloud u OneDrive.`)) return;
    closeSheet(); D.last_backup = new Date().toISOString(); save(); render();
  };
  const json = () => JSON.stringify({ ...D, exported_at: new Date().toISOString() }, null, 1);
  openSheet(T`Guardar copia`, `
    <p class="sub">${T`Se crea un archivo con todos tus datos. Guárdalo <b>fuera de este dispositivo</b> (Drive, iCloud, WhatsApp o correo): si lo pierdes o se borra, con ese archivo recuperas todo.`}</p>
    <div class="field"><label for="pw">${T`Contraseña (opcional)`}</label><input id="pw" aria-describedby="pw-h" type="password" autocomplete="new-password">
      <small id="pw-h">${T`Con contraseña, nadie más puede abrir el archivo aunque lo encuentre en tu correo o en la nube. Sin ella, cualquiera que tenga el archivo puede ver tus cuentas.`}</small></div>
    <div class="field" id="pw2f" hidden><label for="pw2">${T`Repite la contraseña`}</label><input id="pw2" aria-describedby="pw2-h" type="password" autocomplete="new-password">
      <small id="pw2-h">${T`Anótala en un lugar seguro: si la olvidas, nadie puede abrir esta copia, ni siquiera tú.`}</small></div>
    <button class="btn primary big" id="go">${T`Guardar copia`}</button>`, sh => {
    const pw = $("#pw", sh), pw2 = $("#pw2", sh), go = $("#go", sh);
    pw.oninput = () => { $("#pw2f", sh).hidden = !pw.value; go.textContent = pw.value ? T`Proteger y guardar` : T`Guardar copia`; };
    go.onclick = async () => {
      if (!pw.value) return done(new Blob([json()], { type: "application/json" }));
      if (pw.value.length < 8) { pw.focus(); return toast(T`Usa una contraseña de al menos 8 caracteres`); }
      if (pw.value !== pw2.value) { pw2.focus(); return toast(T`Las contraseñas no coinciden`); }
      go.disabled = true; go.textContent = T`Protegiendo…`;
      let blob;
      try { blob = new Blob([JSON.stringify(await lockBackup(json(), pw.value))], { type: "application/json" }); }
      catch { go.disabled = false; go.textContent = T`Proteger y guardar`; return toast(T`No se pudo proteger la copia`); }
      // sharing needs a fresh tap: the work above may have used it up
      go.disabled = false; go.textContent = T`Guardar archivo`;
      $("#pw", sh).closest(".field").hidden = true; $("#pw2f", sh).hidden = true;
      $(".sub", sh).textContent = T`Copia protegida lista ✓`;
      go.onclick = () => done(blob);
    };
    pw.focus();
  });
}
function askPassword(file) {
  return new Promise(resolve => {
    openSheet(T`Copia protegida`, `<p class="sub">${T`Esta copia tiene contraseña. Escríbela para abrirla.`}</p>
      <div class="field"><label for="pw">${T`Contraseña`}</label><input id="pw" type="password" autocomplete="current-password"></div>
      <button class="btn primary big" id="go">${T`Abrir copia`}</button>`, sh => {
      const pw = $("#pw", sh), go = $("#go", sh);
      const tryOpen = async () => {
        if (!pw.value) return pw.focus();
        go.disabled = true; go.textContent = T`Abriendo…`;
        try { const data = await unlockBackup(file, pw.value); closeSheet(); resolve(data); }
        catch (e) {
          go.disabled = false; go.textContent = T`Abrir copia`;
          if (e.message === "format") { closeSheet(); toast(T`Ese archivo no es una copia de Finanxe`); return resolve(null); }
          toast(T`Contraseña incorrecta`); pw.select();
        }
      };
      go.onclick = tryOpen;
      pw.onkeydown = e => { if (e.key === "Enter") tryOpen(); };
      $(".x", sh.parentNode).addEventListener("click", () => resolve(null));
      pw.focus();
    });
  });
}
$("#filein").onchange = async e => {
  const f = e.target.files[0]; e.target.value = "";
  if (!f) return;
  if (DEMO) return demoUndo(demoNoBackups());
  let data;
  try { data = JSON.parse(await f.text()); } catch { return toast(T`Ese archivo no es una copia de Finanxe`); }
  const newer = () => toast(T`Esta copia es de una versión más nueva de Finanxe: actualiza la app y ábrela otra vez.`);
  if (data?.app === "finanxe" && isNewer(data)) return newer();
  if (data?.app === "finanxe" && data.encrypted && !(data = await askPassword(data))) return;
  if (data?.app !== "finanxe" || !Array.isArray(data.accounts) || !Array.isArray(data.payments)) return toast(T`Ese archivo no es una copia de Finanxe`);
  if (isNewer(data)) return newer();
  migrateData(data);
  const records = recordCount(data);
  data = normalizeData(data);
  const lost = records - recordCount(data);
  const when = data.exported_at ? new Date(data.exported_at).toLocaleDateString(LOCALE, { day: "numeric", month: "long", year: "numeric" }) : T`sin fecha`;
  if (D && !confirm(T`¿Reemplazar los datos de este dispositivo por la copia del ${when}? Lo que no esté en la copia se pierde.`)) return;
  delete data.exported_at;
  D = data;
  const saved = await save();
  state.view = "month"; state.ym = thisYm; render();
  if (saved) toast(lost ? T`Copia abierta. Registros dañados que no se cargaron: ${lost}` : T`Copia abierta ✓`);
};

// ================================================================ startup
(async () => {
  if (window.FX_UNSUPPORTED) return;  // check.js already explained that this browser can't run the app
  document.documentElement.lang = LANG;
  $$("[data-t]").forEach(el => el.textContent = tr(el.dataset.t));
  if (DEMO) $("#demobar").hidden = false;
  try { D = await loadData(); } catch { state.readError = true; render(); return; }
  if (!D) markNewsSeen();  // a new install: nothing to tell yet
  if (D) {
    // keep the language: a device that never chose one takes the data's, or fixes the one it's showing now
    if (!LANG_CHOSEN && D.lang && D.lang !== LANG) { rememberLang(D.lang); location.reload(); return; }
    if (!LANG_CHOSEN) rememberLang(LANG);
    D.lang = LANG;
    state.view = "month";
  }
  render();
  if ("serviceWorker" in navigator && location.protocol !== "file:") navigator.serviceWorker.register(TT.createScriptURL("sw.js")).catch(() => {});
})();
