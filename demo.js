// Finanxe · Copyright (C) 2026 Marcos Bucarey · SPDX-License-Identifier: AGPL-3.0-or-later (see LICENSE)
// The demo's data (go.finanxe.app/?demo): two made-up years that end in the current month, so the demo always looks
// up to date. Every name and amount is invented. Same shape as tests/make-example.py, and the same every time
// (fixed random seed). The app only calls this in demo mode, and the demo never saves anything (see app.js).
function demoData(lang, cur) {
  const L = (es, en, pt) => ({ es, en, pt })[lang];
  let seed = 7;  // mulberry32: a small fixed-seed generator, so the demo shows the same amounts on every visit
  const rand = () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t ^= t + Math.imul(t ^ (t >>> 7), 61 | t); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const r = (lo, hi, step = 100) => Math.round((lo + rand() * (hi - lo)) / step) * step;
  const add = (ym, n) => { let [y, m] = ym.split("-").map(Number); m += n; y += Math.floor((m - 1) / 12); m = ((m - 1) % 12 + 12) % 12 + 1; return `${y}-${String(m).padStart(2, "0")}`; };
  const yms = Array.from({ length: 24 }, (_, i) => add(cur, i - 23)), first = yms[0];
  const today = new Date().getDate(), soon = n => Math.min(today + n, 28);

  const categories = [[L("Casa", "Home", "Casa"), "need"], [L("Servicios", "Utilities", "Serviços"), "need"], [L("Transporte", "Transport", "Transporte"), "need"],
    [L("Personal", "Personal", "Pessoal"), "want"], [L("Ahorro", "Savings", "Poupança"), "save"]].map(([name, bucket], i) => ({ id: i + 1, name, sort: i + 1, bucket }));
  const acct = (id, name, cat, icon, o = {}) => ({ id, name, category_id: cat, kind: o.fixed ? "fixed" : "variable", default_amount: o.fixed || o.def || 0,
    start_ym: o.start || first, end_ym: o.end || null, sort: id, note: "", frequency: o.month ? "yearly" : "monthly", yearly_month: o.month || null,
    is_savings: o.savings ? 1 : 0, icon, one_off: o.oneOff ? 1 : 0, bank_id: null, due_day: o.due || null, autopay: o.auto ? 1 : 0, for_next_month: o.next ? 1 : 0,
    goal_total: o.goal || null, goal_ym: o.goalYm || null, goal_base: 0 });
  const accounts = [
    acct(1, L("Arriendo", "Rent", "Aluguel"), 1, "house", { due: 5 }), acct(2, L("Gastos comunes", "Building fees", "Condomínio"), 1, "building", { due: 10 }),
    acct(3, L("Luz", "Electricity", "Luz"), 2, "light", { due: soon(3) }), acct(4, L("Agua", "Water", "Água"), 2, "water", { due: 18 }),
    acct(5, L("Gas", "Gas", "Gás"), 2, "gas", { due: soon(6) }), acct(6, "Internet", 2, "internet", { fixed: 25990, due: 15, auto: true }),
    acct(7, L("Celular", "Phone", "Celular"), 2, "phone", { fixed: 15990, due: 12 }), acct(8, L("Supermercado", "Groceries", "Supermercado"), 4, "groceries", { next: true }),
    acct(9, L("Bencina", "Fuel", "Combustível"), 3, "fuel"), acct(10, L("Seguro del auto", "Car insurance", "Seguro do carro"), 3, "insurance", { fixed: 22900, due: 8 }),
    acct(11, L("Permiso de circulación", "Car registration", "Imposto do carro"), 3, "car", { month: 3 }), acct(12, "Streaming", 4, "tv", { fixed: 7990 }),
    acct(13, L("Gimnasio", "Gym", "Academia"), 4, "gym", { fixed: 24990, start: yms[3] }),
    acct(14, L("Vacaciones", "Vacation", "Férias"), 5, "travel", { savings: true, def: 60000, goal: 1080000, goalYm: add(cur, 6), start: yms[12] }),
    acct(15, L("Fondo de emergencia", "Emergency fund", "Reserva de emergência"), 5, "savings", { savings: true, def: 40000 }),
  ];

  const payments = [];
  const pay = (account_id, ym, amount, extra = 0, extra_note = "") => payments.push({ account_id, ym, amount, paid: 1, note: "", extra, extra_note });
  const winter = { 5: 1.3, 6: 1.5, 7: 1.6, 8: 1.4, 9: 1.1 };  // southern-hemisphere winter: more light and gas
  yms.forEach((ym, i) => {
    const m = +ym.slice(5), w = winter[m] || 1, second = i >= 12;
    const rows = { 1: second ? 472000 : 450000, 2: r(52000, 61000, 10), 3: Math.round(r(28000, 34000) * w / 10) * 10, 4: r(13000, 18000),
      5: Math.round(r(14000, 18000) * w / 10) * 10, 6: 25990, 7: 15990, 8: r(175000, 245000, 10) + (m === 12 ? 60000 : 0), 9: r(45000, 78000, 10),
      10: 22900, 12: 7990, 15: second ? 55000 : 40000 };
    if (i >= 3) rows[13] = 24990;
    if (second) rows[14] = 60000;
    if (m === 3) rows[11] = second ? 121000 : 112000;
    if (i === 6 || i === 9 || i === 13) rows[15] = 0;  // months the emergency fund didn't get anything
    for (const [id, amount] of Object.entries(rows)) {
      const a = accounts[id - 1];
      // this month: groceries, fuel and the emergency fund are still to enter, and bills not due yet are still to pay
      if (ym === cur && ([8, 9, 15].includes(a.id) || (a.due_day && a.due_day >= today && !a.autopay))) continue;
      if (amount) pay(a.id, ym, amount);
    }
  });
  [[16, L("Arreglo lavadora", "Washer repair", "Conserto da máquina de lavar"), "other", 85000], [12, L("Regalos de cumpleaños", "Birthday gifts", "Presentes de aniversário"), "gift", 140000],
   [6, L("Dentista", "Dentist", "Dentista"), "health", 95000]].forEach(([back, name, icon, amount], k) => {
    const ym = add(cur, -back);
    accounts.push(acct(100 + k, name, 4, icon, { start: ym, end: ym, oneOff: true }));
    pay(100 + k, ym, amount, amount, name);
  });

  const loan = (id, person, description, total, installments, first_month) =>
    ({ id, account_id: null, person, description, total, installments, first_month, note: "", created_at: `${add(first_month, -1)}-20` });
  const purchases = [
    loan(1, "Ana", L("Refrigerador", "Refrigerator", "Geladeira"), 360000, 6, add(cur, -5)),
    loan(2, "Carla", "Notebook", 240000, 4, add(cur, -8)),
    loan(3, "Pedro", L("Pasaje de avión", "Plane ticket", "Passagem de avião"), 180000, 1, add(cur, 1)),
  ];
  let rid = 0;
  const repaid = (purchase_id, months, amount) => months.map(n => ({ id: ++rid, purchase_id, date: `${add(cur, n)}-10`, amount, note: "" }));
  // Ana skipped one month (she's behind), Carla paid it all, Pedro pays next month in a single payment
  const repayments = [...repaid(1, [-5, -4, -3, -1], 60000), ...repaid(2, [-8, -7, -6, -5], 60000)];

  // the amounts above are Chilean; the other demos show the same life at another scale
  const scale = L(1, 1 / 400, 1 / 200), k = v => v && Math.round(v * scale);
  for (const a of accounts) { a.default_amount = k(a.default_amount); a.goal_total = k(a.goal_total); }
  for (const p of payments) { p.amount = k(p.amount); p.extra = k(p.extra); }
  for (const p of purchases) p.total = k(p.total);
  for (const p of repayments) p.amount = k(p.amount);

  return {
    country: L("CL", "US", "BR"), decimals: 0,
    app: "finanxe", format: 2, owner_name: "", lang, created_at: `${first}-01T12:00:00.000Z`, modified_at: null,
    last_backup: new Date().toISOString(), due_next: 0, review_done: null,
    budget: { on: true, need: 50, want: 30, save: 20 }, categories, accounts, payments,
    income: [{ ym: first, amount: k(1200000) }, { ym: yms[12], amount: k(1280000) }, { ym: add(cur, -3), amount: k(1350000) }],
    purchases, repayments,
    banks: [{ id: 1, name: L("Banco Uno", "Bank One", "Banco Um"), is_main: 1, is_income: 1, fee: 0, fee_account_id: null, closed: 0, note: "", sort: 1 }],
    transfers: [], withdrawals: [],
  };
}
