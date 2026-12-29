// Checks that saving never loses data, with the app's own code over a simulated IndexedDB that can fail on purpose.
// No browser and no dependencies: node tests/check-storage.mjs   (Node 18+)
import fs from "node:fs";
import vm from "node:vm";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url)), root = path.join(here, "..");
const sample = JSON.parse(fs.readFileSync(path.join(here, "sample-backup.json"), "utf8"));
const wait = ms => new Promise(r => setTimeout(r, ms));
const clone = v => v === undefined ? undefined : JSON.parse(JSON.stringify(v));

// One device: its database, shared by every window opened on it. Only what the app uses: get and put, with readwrite
// transactions one after another. fail: "open", "read", "abort" (the next write is canceled) or "closed" (the next
// transaction finds the connection closed); each happens once.
function device(data) {
  const kv = new Map(data ? [["data", clone(data)]] : []), dev = { kv, fail: null, channels: new Set() };
  let lock = Promise.resolve();
  const failing = k => dev.fail === k && !(dev.fail = null);
  const transaction = (_, mode) => {
    if (failing("closed")) throw Object.assign(new Error("closed"), { name: "InvalidStateError" });
    const tx = { error: null }, queue = [], writes = new Map();
    let aborted = false;
    const request = work => { const q = {}; queue.push([q, work]); return q; };
    tx.abort = () => { aborted = true; };
    tx.objectStore = () => ({
      get: k => request(q => { if (failing("read")) throw new Error("read"); q.result = clone(writes.has(k) ? writes.get(k) : kv.get(k)); }),
      put: (v, k) => { const copy = clone(v); return request(() => writes.set(k, copy)); },
    });
    const go = async () => {
      await wait(1);
      while (queue.length && !aborted) {
        const [q, work] = queue.shift();
        try { work(q); } catch (e) { tx.error = q.error = e; q.onerror?.(); tx.onerror?.(); aborted = true; break; }
        q.onsuccess?.();
      }
      if (!aborted && writes.size && failing("abort")) aborted = true;  // like a full disk: "abort" and no "error"
      if (aborted) return tx.onabort?.();
      for (const [k, v] of writes) kv.set(k, v);
      tx.oncomplete?.();
    };
    if (mode === "readwrite") lock = lock.then(go); else lock.then(go);
    return tx;
  };
  dev.indexedDB = { open() { const r = {}; setTimeout(() => { if (failing("open")) { r.error = new Error("open"); r.onerror(); } else { r.result = { transaction, close() {} }; r.onsuccess(); } }); return r; } };
  return dev;
}

// One window of the app. heard: false = it doesn't hear the other windows (as when the system froze it).
async function openWindow(dev, { heard = true } = {}) {
  const any = () => new Proxy(function () {}, {
    get: (t, k) => k === Symbol.iterator ? function* () {} : k === Symbol.toPrimitive ? () => "" : k === "then" ? undefined : any(),
    set: () => true, apply: () => any(),
  });
  const local = { "fx-lang": "es", "fx-news": "99" }, app = any(), screen = { html: "" };
  const appEl = new Proxy({}, { get: (t, k) => app[k], set: (t, k, v) => { if (k === "innerHTML") screen.html = v; return true; } });
  const page = { querySelector: s => s === "#app" ? appEl : s.startsWith("dialog") ? null : any(), querySelectorAll: () => [], addEventListener() {},
    createElement: () => any(), documentElement: any(), body: any() };
  class Channel {
    constructor() { if (heard) dev.channels.add(this); }
    postMessage(data) { for (const c of dev.channels) if (c !== this) setTimeout(() => c.onmessage?.({ data })); }
  }
  const ctx = vm.createContext({
    document: page, window: {}, navigator: { language: "es-CL" }, location: { protocol: "file:", reload() {} }, indexedDB: dev.indexedDB, BroadcastChannel: Channel,
    localStorage: { getItem: k => local[k] ?? null, setItem: (k, v) => { local[k] = String(v); }, removeItem: k => { delete local[k]; } },
    setTimeout, clearTimeout, setInterval: () => 0, console, Intl, URL, Blob: class {}, File: class {}, addEventListener() {}, matchMedia: () => ({ matches: false }), scrollTo() {},
  });
  for (const f of ["i18n.js", "app.js"]) vm.runInContext(fs.readFileSync(path.join(root, f), "utf8"), ctx, { filename: f });
  const run = x => vm.runInContext(x, ctx);
  run("var said = []; toast = m => said.push(m)");
  await wait(50);
  await run("saving");
  return { run, screen, addLoan: person => run(`D.purchases.push({ id: nextId(D.purchases), person: "${person}", description: "x", total: 1000, installments: 1, first_month: thisYm }); save()`) };
}
const settled = p => Promise.race([p, wait(1000).then(() => "never settled")]);
const people = dev => dev.kv.get("data").purchases.map(c => c.person);

let failed = 0;
async function check(name, work) {
  try { await work(); console.log(`ok    ${name}`); }
  catch (e) { failed++; console.log(`FAIL  ${name}\n      ${e.message}`); }
}
const is = (got, want, what) => { if (JSON.stringify(got) !== JSON.stringify(want)) throw new Error(`${what}: expected ${JSON.stringify(want)}, got ${JSON.stringify(got)}`); };

await check("a canceled save is reported and the next one saves everything", async () => {
  const dev = device(sample), w = await openWindow(dev);
  dev.fail = "abort";
  is(await settled(w.addLoan("One")), false, "canceled save");
  is(w.run("said.length"), 1, "messages");
  is(people(dev).includes("One"), false, "on disk after the cancel");
  is(await settled(w.addLoan("Two")), true, "next save");
  is(people(dev).slice(-2), ["One", "Two"], "on disk");
});
await check("a connection closed by the system is opened again", async () => {
  const dev = device(sample), w = await openWindow(dev);
  dev.fail = "closed";
  is(await settled(w.addLoan("One")), true, "save");
  is(people(dev).at(-1), "One", "on disk");
});
for (const kind of ["open", "read"]) await check(`a database that can't ${kind} isn't taken for an empty app`, async () => {
  const dev = device(sample);
  dev.fail = kind;
  const w = await openWindow(dev);
  is(w.screen.html.includes('id="retry"'), true, "retry screen");
  w.run("render()");  // an install prompt can draw again at any time
  is(w.screen.html.includes('id="retry"'), true, "retry screen after drawing again");
  is(dev.kv.get("data").payments.length, sample.payments.length, "payments on disk");
  is((await openWindow(dev)).run("D.payments.length") >= sample.payments.length, true, "payments when opened again");
});
await check("a new device still gets the welcome, and its first save works", async () => {
  const dev = device(), w = await openWindow(dev);
  is(w.screen.html.includes('id="retry"'), false, "retry screen");
  is(await settled(w.run("D = emptyData(); save()")), true, "first save");
  is(dev.kv.get("data").app, "finanxe", "on disk");
});
await check("two windows: a save in one shows up in the other, and both changes stay", async () => {
  const dev = device(sample), a = await openWindow(dev), b = await openWindow(dev);
  await a.addLoan("A");
  await wait(50);
  is(await settled(b.addLoan("B")), true, "save in B");
  is(people(dev).slice(-2), ["A", "B"], "on disk");
});
await check("a window that didn't hear can't erase the other's change", async () => {
  const dev = device(sample), a = await openWindow(dev), b = await openWindow(dev, { heard: false });
  await a.addLoan("A");
  is(await settled(b.addLoan("B")), false, "save in B");
  is(people(dev).at(-1), "A", "on disk");
  is(b.run("said.length"), 1, "messages in B");
  is(await settled(b.addLoan("B")), true, "the same change again");
  is(people(dev).slice(-2), ["A", "B"], "on disk after repeating it");
});
await check("several saves in a row from one window aren't a conflict", async () => {
  const dev = device(sample), w = await openWindow(dev);
  is(await settled(Promise.all(["1", "2", "3"].map(w.addLoan))), [true, true, true], "saves");
  is(people(dev).slice(-3), ["1", "2", "3"], "on disk");
});
console.log(failed ? `\n${failed} check(s) failed` : "\nall checks passed");
process.exit(failed ? 1 : 0);
