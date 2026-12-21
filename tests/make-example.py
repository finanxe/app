# Finanxe · Copyright (C) 2026 Marcos Bucarey · SPDX-License-Identifier: AGPL-3.0-or-later (see LICENSE)
# Builds tests/example-two-years.json: a made-up two-year backup (2025-01 .. 2026-12) to try the app with plenty of data
# (the Excel export, the Summary tab, the yearly chart). Every name and amount is invented. The random seed is fixed, so
# running it again gives the same file:  python3 tests/make-example.py tests/example-two-years.json
import json, random, sys
random.seed(7)
yms = [f"{y}-{m:02d}" for y in (2025, 2026) for m in range(1, 13)]
cats = [("Casa", "need"), ("Servicios", "need"), ("Transporte", "need"), ("Personal", "want"), ("Ahorro", "save")]
categories = [{"id": i, "name": n, "sort": i, "bucket": b} for i, (n, b) in enumerate(cats, 1)]
def acct(i, name, cat, icon, kind="variable", freq="monthly", ym_month=None, savings=0, default=0, due=None, start="2025-01", end=None, goal=None, goal_ym=None):
    return {"id": i, "name": name, "category_id": cat, "kind": kind, "default_amount": default, "start_ym": start, "end_ym": end, "sort": i,
            "note": "", "frequency": freq, "yearly_month": ym_month, "is_savings": savings, "icon": icon, "one_off": 0, "bank_id": None,
            "due_day": due, "autopay": 0, "goal_total": goal, "goal_ym": goal_ym, "goal_base": 0}
accounts = [
    acct(1, "Arriendo", 1, "house", due=5), acct(2, "Gastos comunes", 1, "building", due=10),
    acct(3, "Luz", 2, "light", due=20), acct(4, "Agua", 2, "water", due=18), acct(5, "Gas", 2, "gas", due=22),
    acct(6, "Internet", 2, "internet", "fixed", default=25990, due=15), acct(7, "Celular", 2, "phone", "fixed", default=15990, due=12),
    acct(8, "Supermercado", 4, "groceries"), acct(9, "Bencina", 3, "fuel"), acct(10, "Seguro del auto", 3, "insurance", "fixed", default=22900, due=8),
    acct(11, "Permiso de circulación", 3, "car", freq="yearly", ym_month=3), acct(12, "Streaming", 4, "tv", "fixed", default=7990),
    acct(13, "Gimnasio", 4, "gym", "fixed", default=24990, start="2025-04"),
    acct(14, "Vacaciones", 5, "travel", savings=1, default=60000, goal=720000, goal_ym="2026-12"),
    acct(15, "Fondo de emergencia", 5, "savings", savings=1, default=40000),
]
winter = {5: 1.3, 6: 1.5, 7: 1.6, 8: 1.4, 9: 1.1}
payments = []
cur = "2026-12"
def add(aid, ym, amount, paid=1, extra=0, note=""):
    payments.append({"account_id": aid, "ym": ym, "amount": int(amount), "paid": paid, "note": note, "extra": extra, "extra_note": ""})
for ym in yms:
    m, y = int(ym[5:]), int(ym[:4])
    w = winter.get(m, 1.0)
    r = lambda lo, hi, step=100: round(random.uniform(lo, hi) / step) * step
    rows = {1: 450000 if y == 2025 else 472000, 2: r(52000, 61000, 10), 3: r(28000, 34000) * w, 4: r(13000, 18000),
            5: r(14000, 18000) * w, 6: 25990, 7: 15990, 8: r(175000, 245000, 10) + (60000 if m == 12 else 0), 9: r(45000, 78000, 10),
            10: 22900, 12: 7990, 14: 60000 if y == 2026 else 0, 15: 40000 if y == 2025 else 55000}
    if ym >= "2025-04": rows[13] = 24990
    if m == 3: rows[11] = 112000 if y == 2025 else 121000
    if ym in ("2025-07", "2025-10", "2026-02"): rows[15] = 0  # months it didn't work out
    for aid, amt in rows.items():
        if ym == cur and aid in (3, 4, 5, 8, 9, 15):
            continue  # this month: still to enter
        add(aid, ym, round(amt, -1) if aid in (3, 5) else amt)
# one-off expenses
oneoffs = [("2025-08", "Arreglo lavadora", 4, 85000), ("2025-12", "Regalos de Navidad", 4, 140000), ("2026-06", "Dentista", 4, 95000)]
for k, (ym, name, cat, amt) in enumerate(oneoffs):
    aid = 100 + k
    a = acct(aid, name, cat, "gift" if "Regalo" in name else "health" if "Dent" in name else "other", start=ym, end=ym)
    a["one_off"] = 1
    accounts.append(a)
    payments.append({"account_id": aid, "ym": ym, "amount": amt, "paid": 1, "note": "", "extra": amt, "extra_note": name})
income = [{"ym": "2025-01", "amount": 1200000}, {"ym": "2026-03", "amount": 1320000}, {"ym": "2025-12", "amount": 1450000}, {"ym": "2026-01", "amount": 1200000}]
purchases = [{"id": 1, "account_id": None, "person": "Ana", "description": "Refrigerador", "total": 360000, "installments": 6, "first_month": "2026-05", "note": "", "created_at": "2026-04-20"}]
repayments = [{"id": i + 1, "purchase_id": 1, "date": f"{ym}-10", "amount": 60000, "note": ""} for i, ym in enumerate(["2026-05", "2026-06", "2026-07", "2026-08", "2026-10"])]
banks = [{"id": 1, "name": "Banco Uno", "is_main": 1, "is_income": 1, "fee": 0, "fee_account_id": None, "closed": 0, "note": "", "sort": 1}]
data = {"app": "finanxe", "format": 2, "owner_name": "Ejemplo", "lang": "es", "created_at": "2025-01-01T12:00:00.000Z",
        "modified_at": "2026-12-15T12:00:00.000Z", "last_backup": None, "due_next": 0, "review_done": None,
        "budget": {"on": True, "need": 50, "want": 30, "save": 20}, "categories": categories, "accounts": accounts, "payments": payments,
        "income": income, "purchases": purchases, "repayments": repayments, "banks": banks, "transfers": []}
json.dump(data, open(sys.argv[1], "w"), ensure_ascii=False, indent=1)
print(len(accounts), "accounts,", len(payments), "payments")
