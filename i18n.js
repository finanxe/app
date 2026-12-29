// Finanxe · Copyright (C) 2026 Marcos Bucarey · SPDX-License-Identifier: AGPL-3.0-or-later (see LICENSE)
"use strict";
// Languages: the UI is written in Spanish inside app.js, each text wrapped as T`…`. In Spanish it shows as is;
// in English it is looked up in EN below, where {0}, {1}… stand for the ${…} values in their order.
// Data (account names, categories you typed) is never translated.

const LANGS = { es: "Español", en: "English" };
// The demo (?demo, or ?demo=en): made-up data, and nothing is read from or written to this device, not even the language.
const DEMO_ARG = (() => { try { const q = new URLSearchParams(location.search); return q.has("demo") ? q.get("demo") : null; } catch { return null; } })();
const DEMO = DEMO_ARG !== null;
const LANG = (() => {
  if (DEMO) return LANGS[DEMO_ARG] ? DEMO_ARG : /^es\b/i.test(navigator.language || "") ? "es" : "en";
  try { const l = localStorage.getItem("fx-lang"); if (LANGS[l]) return l; } catch {}
  return /^es\b/i.test(navigator.language || "") ? "es" : "en";
})();
const LANG_CHOSEN = DEMO || (() => { try { return !!LANGS[localStorage.getItem("fx-lang")]; } catch { return false; } })();
const LOCALE = LANG === "es" ? "es-CL" : "en-US";
const MONTH_NAMES = {
  es: ["Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio", "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"],
  en: ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"],
};
const T_MISSING = new Set();  // texts with no translation (checked by the tests)

function tr(key) {
  if (LANG === "es") return key;
  const v = EN[key];
  if (v === undefined) { T_MISSING.add(key); return key; }
  return v;
}
function T(strs, ...vals) {
  let key = strs[0];
  for (let i = 0; i < vals.length; i++) key += `{${i}}` + strs[i + 1];
  return tr(key).replace(/\{(\d+)\}/g, (m, i) => i < vals.length ? vals[+i] : m);
}
function rememberLang(l) { if (DEMO) return; try { localStorage.setItem("fx-lang", l); } catch {} }
const langSwitch = () => `<div class="seg" id="lang">${Object.entries(LANGS).map(([k, n]) => `<button data-v="${k}" lang="${k}" class="${k === LANG ? "on" : ""}">${n}</button>`).join("")}</div>`;

// The default categories exist in both languages: "Ahorro" and "Savings" are the same one, so changing
// language never duplicates them. catNames gives both spellings; catLocal the one to create now.
const CAT_PAIRS = [["Casa", "Home"], ["Transporte", "Transport"], ["Personal", "Personal"], ["Tarjetas", "Cards"],
  ["Ahorro", "Savings"], ["Otros gastos", "Other expenses"], ["Bancos", "Banks"]];
// a category created through catLocal("Bancos") never goes through T, so it isn't in EN
const catPair = name => CAT_PAIRS.find(p => p.includes(name));
const catNames = name => catPair(name) || [name];
const catLocal = name => { const p = catPair(name); return p ? p[LANG === "es" ? 0 : 1] : name; };

const EN = {
  // ---- navigation and common
  "Mes": "Month", "Resumen": "Summary", "Préstamos": "Loans",
  "Hola, {0}.": "Hi {0},", "Gracias.": "Thank you.",
  "Te recuerdo el pago de {0} por \"{1}\", comprometido para este mes.": "a reminder about the {0} payment for \"{1}\", agreed for this month.",
  "Te recuerdo el pago de {0} por \"{1}\", comprometido para {2}.": "a reminder about the {0} payment for \"{1}\", agreed for {2}.",
  "Te recuerdo el pago de {0} por \"{1}\", la cuota {2} de {3}.": "a reminder about the {0} payment for \"{1}\", installment {2} of {3}.",
  "Te recuerdo el pago de {0} por \"{1}\": la cuota {2} de {3}, que está atrasada.": "a reminder about the {0} payment for \"{1}\": installment {2} of {3}, which is late.",
  "Te recuerdo el pago de {0} por \"{1}\": las cuotas {2} de {3}, que están atrasadas.": "a reminder about the {0} payment for \"{1}\": installments {2} of {3}, which are late.",
  "Te recuerdo el pago de {0} por \"{1}\": la cuota {2}, que está atrasada, y la cuota {3} de {4}, de este mes.": "a reminder about the {0} payment for \"{1}\": installment {2}, which is late, and installment {3} of {4}, due this month.",
  "Te recuerdo el pago de {0} por \"{1}\": las cuotas {2}, que están atrasadas, y la cuota {3} de {4}, de este mes.": "a reminder about the {0} payment for \"{1}\": installments {2}, which are late, and installment {3} of {4}, due this month.",
  "Te recuerdo el pago de {0} por \"{1}\", la cuota {2} de {3}, comprometida para {4}.": "a reminder about the {0} payment for \"{1}\", installment {2} of {3}, agreed for {4}.",
  "En la demostración los cambios no se guardan.": "In the demo, changes aren't saved.",
  "En la demostración no se guardan ni se abren copias.": "In the demo, backups can't be saved or opened.",
  "Demostración con datos inventados": "Demo with made-up data", "Usar Finanxe →": "Use Finanxe →", "Más": "More",
  "Cerrar": "Close", "Guardar": "Save", "Guardado": "Saved", "Borrar": "Delete", "Borrar {0}": "Delete {0}", "Editar": "Edit",
  "Agregar": "Add", "Atrás": "Back", "Sí": "Yes", "No": "No", "Listo": "Done", "Ahora no": "Not now", "Deshacer": "Undo",
  "Opcional": "Optional", "Nombre": "Name", "Ícono": "Icon", "Idioma": "Language", "a": "to",
  "Mes anterior": "Previous month", "Mes siguiente": "Next month", "Volver a {0}": "Back to {0}", "Ir a {0}": "Go to {0}",
  "No se pudo guardar: {0}": "Couldn't save: {0}",
  "Elige al menos una cuenta": "Pick at least one bill",
  "¿Otra? Escríbela y toca Agregar": "Another one? Type it and tap Add",
  "Ej.: Clases de piano": "E.g. Piano lessons",

  // ---- default categories and bill templates
  "Casa": "Home", "Transporte": "Transport", "Personal": "Personal", "Tarjetas": "Cards", "Ahorro": "Savings", "Otros gastos": "Other expenses",
  "Arriendo": "Rent", "Dividendo": "Mortgage", "Gastos comunes": "HOA fees", "Luz": "Electricity", "Agua": "Water", "Gas": "Gas",
  "Internet": "Internet", "TV / streaming": "TV / streaming", "Celular": "Phone", "Supermercado": "Groceries", "Bencina": "Fuel",
  "TAG / autopista": "Tolls / highway", "Transporte público": "Public transport", "Tarjeta de crédito": "Credit card",
  "Colegio / jardín": "School / daycare", "Salud / Isapre": "Health insurance", "Seguro": "Insurance", "Gimnasio": "Gym", "Mascota": "Pet",
  "Permiso de circulación": "Car registration",

  // ---- tour
  "Cómo se usa": "How it works", "Saltar": "Skip", "Siguiente": "Next", "Entendido": "Got it",
  "Anota lo que pagas": "Enter what you pay",
  "En <b>Mes</b> está cada cuenta. Escribe cuánto pagaste y toca <b>Pagado</b>. El número en gris es lo del mes pasado: si es igual, solo toca <b>Pagado</b>.": "<b>Month</b> has each of your bills. Type how much you paid and tap <b>Paid</b>. The gray number is last month's: if it's the same, just tap <b>Paid</b>.",
  "Mira cómo vas": "See how you're doing",
  "Arriba ves tu <b>ingreso</b>, lo que <b>gastaste</b> y lo que <b>te queda</b>. En <b>Resumen</b> comparas con otros meses y ves en qué se te va más.": "At the top you see your <b>income</b>, what you <b>spent</b> and what's <b>left over</b>. In <b>Summary</b> you compare with other months and see where most of it goes.",
  "Lo que prestas": "What you lend",
  "En <b>Préstamos</b> anota lo que prestas, en cuotas o para pagar en una fecha, y cada pago que recibes. Así sabes quién está al día.": "In <b>Loans</b>, record what you lend, in installments or due on a set date, and each payment you receive. That way you know who's up to date.",
  "Guarda una copia": "Save a backup",
  "Ayuda": "Help", "Un recorrido corto por lo principal.": "A short tour of the main things.", "Ver cómo se usa": "See how it works",

  // ---- welcome
  "Cuentas de {0}": "{0}'s bills",
  "¡Hola!": "Hi!",
  "Finanxe te ayuda a anotar <b>las cuentas que pagas cada mes</b> y ver en qué se te va el dinero.": "Finanxe helps you keep track of <b>the bills you pay every month</b> and see where your money goes.",
  "Todo queda guardado <b>solo en este dispositivo</b>. Nada se envía a internet.": "Everything is saved <b>only on this device</b>. Nothing is sent to the internet.",
  "¿Cómo te llamas? (opcional)": "What's your name? (optional)", "Ej.: Carmen": "E.g. Carmen",
  "Empezar": "Start", "Ya tengo una copia guardada": "I already have a backup",
  "¿Qué cuentas pagas?": "Which bills do you pay?",
  "Toca las que pagas. Después puedes agregar o quitar las que quieras.": "Tap the ones you pay. You can add or remove any later.",
  "Siguiente ({0})": "Next ({0})",
  "¿Cuál es tu ingreso mensual?": "What's your monthly income?",
  "Tu sueldo u otros ingresos. Sirve para saber cuánto te queda. Puedes dejarlo en blanco.": "Your salary or other income. It shows how much you have left. You can leave it blank.",

  // ---- months before the start
  "Tu registro empieza en <b>{0}</b>.": "Your records start in <b>{0}</b>.",
  "Si quieres anotar también {0}, agrégalo: empieza con las mismas cuentas de {1} y quitas o sumas las que quieras.": "To also track {0}, add it: it starts with the same bills as {1}, and you remove or add any you like.",
  "Agregar {0}": "Add {0}",
  "Los meses anteriores se agregan uno por uno, empezando por {0}.": "Earlier months are added one at a time, starting with {0}.",
  "Estas son las cuentas de {0}. Quita las que no pagabas en {1} y suma las que falten.": "These are the bills from {0}. Remove the ones you didn't pay in {1} and add any missing.",
  "{0} agregado: anota lo que pagaste": "{0} added: note down what you paid",

  // ---- due dates
  "automático el {0}": "autopay on the {0}", "automático el {0} de {1}": "autopay on {1} {0}", "vence el {0} de {1}": "due {1} {0}",
  "{0} de {1}": "{0} from {1}", "venció ayer": "due yesterday", "venció hace {0} días": "overdue {0} days",
  "vence hoy": "due today", "vence mañana": "due tomorrow", "vence en {0} días": "due in {0} days", "vence el {0}": "due on the {0}",
  "Tienes 1 cuenta vencida": "You have 1 overdue bill", "Tienes {0} cuentas vencidas": "You have {0} overdue bills",
  " y {0} por vencer": " and {0} coming due",
  "Te toca 1 cuenta esta semana": "1 bill is due this week", "Te tocan {0} cuentas esta semana": "{0} bills are due this week",
  "De {0} te falta 1 cuenta": "1 bill from {0} is still unpaid", "De {0} te faltan {1} cuentas": "{1} bills from {0} are still unpaid",

  // ---- month view
  "Aún no guardas una copia de tus datos.": "You haven't saved a backup of your data yet.",
  "Hace {0} días que no guardas una copia.": "It's been {0} days since your last backup.",
  "Si pierdes o cambias tu dispositivo, la copia te salva.": "If your device is lost or replaced, the backup saves you.",
  "Guardar copia": "Save backup",
  "Instala Finanxe en tu pantalla de inicio para abrirla como una app y que tus datos queden seguros.": "Install Finanxe on your home screen to open it like an app and keep your data safe.",
  "Cómo instalar": "How to install",
  "Te tienen que pagar": "People who owe you", "atrasado {0}": "{0} overdue", "cuota {0} de {1}": "installment {0} of {1}",
  "Registrar pago": "Record payment", "Compartir": "Share",
  "Cuentas del mes": "This month's bills", "+ Cuenta": "+ Bill",
  "No hay cuentas este mes.": "No bills this month.", "Agregar una cuenta": "Add a bill",
  "Otros gastos de este mes": "Other expenses this month",
  "Algo que no se repite: un regalo, un arreglo, un viaje. Se muestra aparte para que no confunda tus meses normales.": "Something that doesn't repeat: a gift, a repair, a trip. It's shown apart so it doesn't skew your usual months.",
  "+ Agregar gasto": "+ Add expense",
  "Hasta el próximo mes": "See you next month", "Listo: {0} más al mes": "Done: {0} more a month",
  "¿Borrar \"{0}\"?": "Delete \"{0}\"?",
  "Retiraste {0} en {1}: el ahorro neto del año es {2}.": "You withdrew {0} in {1}: net savings for the year are {2}.",
  "Apoyar Finanxe": "Support Finanxe",
  "Finanxe es gratis, sin publicidad y no vende tus datos. Si te sirve, puedes apoyarlo con lo que quieras. Es opcional y no cambia nada en la app.": "Finanxe is free, has no ads and doesn't sell your data. If it helps you, you can support it with any amount. It's optional and changes nothing in the app.",
  "Donar con Mercado Pago": "Donate with Mercado Pago",
  "Escribe primero cuánto guardaste": "First type how much you saved",
  "Escribe primero cuánto pagaste": "First type how much you paid",
  "Meta: {0} al mes": "Goal: {0} a month", "Cuánto guardaste este mes": "How much you saved this month",
  "El año pasado: {0}": "Last year: {0}", "El mes pasado: {0}": "Last month: {0}",
  "▲ subió {0}%": "▲ up {0}%", "▼ bajó {0}%": "▼ down {0}%",
  "{0} vs el año pasado ({1})": "{0} vs last year ({1})", "{0} vs el mes pasado ({1})": "{0} vs last month ({1})",
  "Escribe cuánto pagaste": "Type how much you paid",
  "1 vez al año": "once a year", "Monto de {0}": "Amount for {0}", "✓ Pagado": "✓ Paid", "✓ Ahorrado": "✓ Saved", "Pagado": "Paid", "Ahorrar": "Save",
  "Ingreso": "Income", "toca para cambiar": "tap to change", "igual que el mes pasado · toca para cambiar": "same as last month · tap to change", "igual que el mes pasado": "same as last month",
  "toca para anotarlo": "tap to enter it", "+ {0} que te pagaron": "+ {0} paid back to you",
  "Gastaste": "You spent", "faltan {0} por anotar": "{0} still to enter", "{0} vs mes pasado": "{0} vs last month", "este mes": "this month",
  "guardaste {0}": "you saved {0}", "Te queda": "Left over", "gastaste más que tu ingreso": "you spent more than your income", "de tu ingreso": "of your income",
  "Pagado {0} de ~{1}": "Paid {0} of ~{1}", "faltan {0} cuentas": "{0} bills left", "falta 1 cuenta": "1 bill left", "todo pagado ✓": "all paid ✓",
  "¿Cuál fue tu ingreso este mes?": "What was your income this month?", "Tu sueldo u otros ingresos de {0}.": "Your salary or other income for {0}.",
  "Ingreso guardado": "Income saved",
  "Agregar gasto": "Add expense", "Algo puntual de {0} que no es una cuenta de todos los meses.": "A one-off in {0} that isn't a monthly bill.",
  "¿En qué?": "On what?", "Ej.: Regalo cumpleaños, arreglo del auto": "E.g. Birthday gift, car repair", "¿Cuánto?": "How much?",
  "Escribe en qué y cuánto": "Type what it was and how much", "Gasto anotado": "Expense added",

  // ---- month review and goals
  "Cómo te fue en {0}": "How {0} went",
  "{0}% vs {1}": "{0}% vs {1}",
  "no ahorraste": "you didn't save",
  "guardaste <b>{0}</b>, el {1}% de tu ingreso": "you saved <b>{0}</b>, {1}% of your income",
  "guardaste <b>{0}</b>": "you saved <b>{0}</b>",
  "Gastaste <b>{0}</b>{1} y {2}.": "You spent <b>{0}</b>{1} and {2}.",
  "¿Subes tu ahorro desde {0}?": "Raise your savings from {0}?", "¿Empiezas a ahorrar desde {0}?": "Start saving from {0}?",
  "Subir poco a poco casi no se nota en el mes, y en un año suma.": "Small raises are barely noticed in a month, and add up over a year.",
  "Cuánto más al mes": "How much more a month", "más al mes en {0}": "more a month in {0}", "al mes": "a month",
  "Sí, subir": "Yes, raise it", "Sí, empezar": "Yes, start",
  "Llevas {0} de {1} ({2}%)": "{0} of {1} saved ({2}%)", "meta cumplida ✓": "goal reached ✓",
  "la fecha pasó, faltan {0}": "the date has passed, {0} to go", "aparta {0} al mes hasta {1}": "set aside {0} a month until {1}", "faltan {0}": "{0} to go",

  // ---- summary
  "Basado en {0}. Cambia el mes en la pestaña <b>Mes</b>.": "Based on {0}. Change the month in the <b>Month</b> tab.",
  "Cuando anotes tus primeros pagos, aquí verás cuánto gastas, cómo cambia mes a mes y en qué se te va más.": "Once you enter your first payments, you'll see here how much you spend, how it changes month to month, and where most of it goes.",
  "Este mes vs el anterior": "This month vs last",
  "Aún faltan <b>{0} cuentas</b> por anotar en {1}. Cuando las anotes verás si gastaste más o menos que {2} ({3}).": "<b>{0} bills</b> are still to be entered for {1}. Once you do, you'll see whether you spent more or less than in {2} ({3}).",
  "Aún falta <b>1 cuenta</b> por anotar en {0}. Cuando la anotes verás si gastaste más o menos que {1} ({2}).": "<b>1 bill</b> is still to be entered for {0}. Once you do, you'll see whether you spent more or less than in {1} ({2}).",
  "<span class=\"up\">▲ {0} más</span> que {1} ({2})": "<span class=\"up\">▲ {0} more</span> than {1} ({2})",
  "<span class=\"down\">▼ {0} menos</span> que {1} ({2})": "<span class=\"down\">▼ {0} less</span> than {1} ({2})",
  "Igual que {0} ({1})": "Same as {0} ({1})", "Sin datos de {0} para comparar.": "No data for {0} to compare.",
  "Incluye {0} en otros gastos puntuales.": "Includes {0} in one-off expenses.",
  "Tu {0}": "Your {0}",
  "Lo que gastaste cada mes. La línea punteada es tu promedio. Toca una barra para ver el monto.": "What you spent each month. The dotted line is your average. Tap a bar to see the amount.",
  "Promedio al mes": "Monthly average", "(sin el mes en curso)": "(without the current month)", "Mes más caro": "Priciest month", "Total del año": "Year total",
  "¿En qué se va más?": "Where does most of it go?", "Lo que más pesó en {0}.": "The biggest items in {0}.",
  "Tu {0} con la regla {1}/{2}/{3}": "Your {0} with the {1}/{2}/{3} rule",
  "De todo tu ingreso en {0} meses.": "Of all your income over {0} months.", "De tu ingreso de 1 mes.": "Of your income for 1 month.",
  "Tu ahorro {0}": "Your savings {0}", "Meta a {0}: {1} ({2} al mes)": "Goal through {0}: {1} ({2} a month)",
  "Pagos de una vez al año": "Once-a-year payments",
  "Si apartas <b>{0}</b> cada mes, cuando lleguen no te van a desordenar.": "If you set aside <b>{0}</b> each month, they won't throw you off when they come.",
  "Gasto por mes": "Spending by month", "sobre el promedio": "above average", "bajo el promedio": "below average", "{0}: sin datos": "{0}: no data",

  // ---- loans
  "Pagado ✓": "Paid ✓", "Atrasado": "Overdue", "Cuota del mes": "Installment due", "Al día": "Up to date",
  "Mensaje copiado: pégalo en WhatsApp": "Message copied: paste it in WhatsApp", "Copia este mensaje:": "Copy this message:",
  "Anota lo que prestas, en cuotas o para pagar en una fecha, y cada pago que recibes. Así sabes quién está al día.": "Record what you lend, in installments or due on a set date, and each payment you receive. That way you know who's up to date.",
  "+ Nuevo préstamo": "+ New loan", "No tienes préstamos por cobrar.": "You have no loans to collect.",
  "te debe <b>{0}</b>": "owes you <b>{0}</b>", "este mes {0}": "this month {0}", "al día": "up to date",
  "Ya pagados ({0})": "Paid off ({0})", "¿Borrar este pago anotado?": "Delete this payment?",
  "Atrasado {0}": "{0} overdue", "cuota {0} de {1} este mes": "installment {0} of {1} this month",
  "Este mes le toca la cuota {0} de {1}: {2}": "Installment {0} of {1} is due this month: {2}", "El pago es este mes: {0}": "The payment is due this month: {0}",
  "Próxima cuota: {0} ({1})": "Next installment: {0} ({1})",
  "{0} cuotas de {1} desde {2}": "{0} installments of {1} from {2}", "Un solo pago de {0} en {1}": "A single payment of {0} in {1}",
  "Pagó <b>{0}</b> de {1}": "Paid <b>{0}</b> of {1}", "faltan <b>{0}</b>": "<b>{0}</b> to go",
  "Pagos anotados ({0})": "Payments ({0})",
  "Editar préstamo": "Edit loan", "Nuevo préstamo": "New loan", "¿A quién?": "To whom?", "Ej.: Ana": "E.g. Ana",
  "¿Para qué fue?": "What was it for?", "Pon 1 si es un solo pago.": "Enter 1 for a single payment.", "Ej.: Refrigerador": "E.g. Fridge", "¿Cuánto fue en total?": "How much in total?",
  "¿En cuántas cuotas?": "How many installments?", "¿En qué mes es el primer pago?": "Which month is the first payment?",
  "Si fue con tu tarjeta, el mes en que aparece en el estado de cuenta.": "If it was on your card, the month it shows on the statement.",
  "Borrar este préstamo": "Delete this loan",
  "{0} cuotas de {1}, de {2} a {3}.": "{0} installments of {1}, from {2} to {3}.", "Un solo pago de {0} en {1}.": "A single payment of {0} in {1}.",
  "Falta a quién, para qué o el monto": "Missing who, what for or the amount", "Préstamo guardado": "Loan saved",
  "¿Borrar \"{0}\" y sus pagos anotados?": "Delete \"{0}\" and its payments?",
  "{0} te pagó": "{0} paid you", "le faltan {0}": "{0} to go", "¿Cuánto te pagó?": "How much did they pay?", "¿Cuándo?": "When?",
  "Nota (opcional)": "Note (optional)", "Ej.: transferencia": "E.g. bank transfer", "Guardar pago": "Save payment",
  "Escribe el monto y la fecha": "Type the amount and the date", "Pago de {0} anotado": "Payment from {0} saved",

  // ---- 50/30/20 rule
  "Necesidades": "Needs", "Gustos": "Wants", "Necesidad": "Need", "Gusto": "Want",
  "meta {0}% · {1}": "goal {0}% · {1}", "Regla {0}/{1}/{2}": "{0}/{1}/{2} rule",
  "Estimado con lo que falta por anotar.": "Estimated, including what's still to be entered.", "Cómo se repartió tu ingreso.": "How your income was split.",
  "De cada {0}: <b>{1}</b> en necesidades, <b>{2}</b> en gustos y <b>{3}</b> ahorrados.": "Of every {0}: <b>{1}</b> on needs, <b>{2}</b> on wants and <b>{3}</b> saved.",
  "{0} en categorías sin parte: elígela en <b>Más</b>.": "{0} in categories without a part: choose it in <b>More</b>.",
  "Anota tu ingreso del mes (en la pestaña <b>Mes</b>, en \"Ingreso\") para ver cómo se reparte.": "Enter this month's income (in the <b>Month</b> tab, under \"Income\") to see how it's split.",
  "Una guía para repartir tu ingreso del mes: una parte para lo <b>necesario</b> (casa, cuentas, transporte, salud), otra para los <b>gustos</b> y otra para <b>ahorrar</b>. Opcional.": "A guide to split what comes in each month: one part for <b>needs</b> (home, bills, transport, health), one for <b>wants</b> and one for <b>savings</b>. Optional.",
  "¿Usar la regla?": "Use the rule?", "Porcentajes (necesario / gustos / ahorro)": "Percentages (needs / wants / savings)",
  "50/30/20 es la más usada. Si la casa pesa mucho, 60/20/20 o 70/20/10.": "50/30/20 is the most common. If housing weighs a lot, 60/20/20 or 70/20/10.",
  "¿A qué grupo va cada categoría?": "Which group does each category go in?", "Las cuentas de ahorro cuentan siempre como ahorro.": "Savings bills always count as savings.",

  // ---- banks
  "comisión {0}": "{0} fee", "desde {0}": "from {0}", "Comisión {0}": "{0} fee",
  "Transferencias": "Transfers",
  "Desde {0}, lo que necesita cada banco para pagar sus cuentas de {1}.": "From {0}, what each bank needs to pay its bills for {1}.",
  "A {0}": "To {0}", "transferiste {0} el {1}": "you transferred {0} on {1}", "ahora suma {0}": "now adds up to {0}", "Transferido": "Transferred",
  "¿Cuánto transferiste a {0}?": "How much did you transfer to {0}?", "Confirmar transferencia": "Confirm transfer", "Transferencia anotada ✓": "Transfer saved ✓",
  "Mis bancos": "My banks", "+ Banco": "+ Bank", "Toca un banco para cambiarlo.": "Tap a bank to change it.",
  "Opcional. Si pagas tus cuentas desde más de un banco, anótalos: cada mes Finanxe te dice cuánto transferir a cada uno, y su comisión se suma como un gasto más.": "Optional. If you pay your bills from more than one bank, add them: each month Finanxe tells you how much to transfer to each one, and its fee is added as one more expense.",
  "principal": "main", "aquí llega tu sueldo": "your salary arrives here", "comisión {0} al mes": "{0} monthly fee", "cerrado": "closed",
  "Cambiar banco": "Change bank", "Nuevo banco": "New bank", "Ej.: BancoEstado CuentaRUT": "E.g. BancoEstado CuentaRUT",
  "Comisión al mes (opcional)": "Monthly fee (optional)",
  "Se suma cada mes como una cuenta más, para que la marques pagada.": "It's added every month as one more bill, so you can mark it paid.",
  "La comisión se anota en": "The fee goes to", "una cuenta nueva": "a new bill", "la cuenta que ya tengo: {0}": "the bill I already have: {0}",
  "¿Pagas casi todo desde este banco?": "Do you pay almost everything from this bank?", "Sí, es el principal": "Yes, it's the main one",
  "¿Aquí te llega el sueldo?": "Does your salary arrive here?",
  "Desde ese banco transfieres a los demás. Si no marcas ninguno, se supone que llega al principal.": "You transfer to the others from that bank. If you mark none, it's assumed to arrive at the main one.",
  "Lo volví a usar": "I use it again", "Ya no uso este banco": "I no longer use this bank",
  "Para cambiar el principal, marca otro banco como principal": "To change the main bank, mark another bank as main",
  "Escribe el nombre del banco": "Type the bank's name", "Banco actualizado": "Bank updated", "Banco agregado": "Bank added",
  "Primero cambia de banco: {0}": "First move these to another bank: {0}",
  "¿Ya no usas {0}? Su comisión deja de aparecer desde este mes.": "No longer using {0}? Its fee stops showing from this month.",

  // ---- more
  "Copia de seguridad": "Backup",
  "Tus datos están solo en este dispositivo. Guarda una copia de vez en cuando (en Google Drive, iCloud, o envíatela por WhatsApp o correo). Si cambias o pierdes tu dispositivo, con esa copia recuperas todo. Puedes protegerla con contraseña.": "Your data is only on this device. Save a backup every now and then (to Google Drive, iCloud, or send it to yourself by WhatsApp or email). If you replace or lose your device, that backup brings everything back. You can lock it with a password.",
  "Última copia: {0}": "Last backup: {0}", "Aún no has guardado ninguna copia.": "You haven't saved any backup yet.", "Abrir una copia": "Open a backup",
  "Hoja de cálculo": "Spreadsheet",
  "¿Llevas tus cuentas en Excel? Descarga una hoja de cálculo con las cuentas que elijas, llénala con los montos de cada mes e impórtala.": "Do you track your bills in Excel? Download a spreadsheet with the bills you choose, fill in each month's amounts and import it.",
  "Hoja de cálculo para importar": "Spreadsheet to import",
  "Descarga todo lo que has anotado en un archivo de Excel, con un gráfico, un resumen por año y por categoría y una hoja por año. El CSV trae los mismos datos en filas simples, para otras apps. ¿Llevas tus cuentas en otra hoja de cálculo? Descarga una para llenar e importar.": "Download everything you have entered as an Excel spreadsheet, with a chart, a summary by year and by category, and one sheet per year. The CSV has the same data in plain rows, for other apps. Keep your bills in another spreadsheet? Download one to fill in and import.",
  "Descargar en Excel": "Download as Excel",
  "Descargar CSV": "Download CSV",
  "Retirar": "Withdraw", "Retiraste {0} el {1}": "You withdrew {0} on {1}", "Retirar de {0}": "Withdraw from {0}",
  "Anota lo que sacaste de este ahorro, para que lo que llevas sea real. Si lo usaste en algo, anota ese gasto aparte.": "Record what you took out of these savings, so what you have stays real. If you spent it on something, record that expense separately.",
  "¿Cuánto retiraste?": "How much did you withdraw?", "¿Para qué? (opcional)": "What for? (optional)",
  "Ej.: Dentista, arreglo del auto": "E.g. Dentist, car repair", "Guardar retiro": "Save withdrawal", "Retiros anteriores": "Earlier withdrawals",
  "Borrar retiro": "Delete withdrawal", "Elige la fecha": "Pick the date", "Retiro anotado": "Withdrawal saved",
  "¿Borrar este retiro?": "Delete this withdrawal?", "Retiro de ahorro": "Savings withdrawal", "Te queda, promedio al mes": "Left over, monthly average", "EVOLUCIÓN": "OVER TIME",
  "Ingreso, pagos y lo que te queda": "Income, payments and what's left", "Pagos al mes": "Payments a month",
  "Cada celda suma la hoja {0}. En gris, los meses en que esa cuenta no corre.": "Each cell adds up the {0} sheet. In gray, the months that bill doesn't run.",
  "Total año": "Year total", "Promedio": "Average", "sí": "yes", "no": "no",
  "mes,categoria,cuenta,monto,pagado,nota,extraordinario,detalle_extraordinario": "month,category,account,amount,paid,note,extraordinary,extraordinary_detail",
  "Cobro recibido": "Repayment received", "finanxe-datos-{0}.csv": "finanxe-data-{0}.csv", "Archivo guardado en Descargas": "File saved to Downloads",
  // the Excel export: sheet names, column headers and labels
  "Movimientos": "Movements", "Gasto": "Spending", "Pagada": "Paid", "Por pagar": "To pay", "No aplica": "Doesn't apply",
  "Año": "Year", "Tipo": "Type", "Monto": "Amount", "Estado": "Status", "Nota": "Note", "Cobrado": "Collected", "Pagos": "Payments",
  "Pagadas": "Paid", "Cuentas": "Bills", "TUS CUENTAS": "YOUR BILLS",
  "{0}. Descargado el {1} desde Finanxe. Lo azul son tus datos (hoja {2}); lo negro se calcula.": "{0}. Downloaded on {1} from Finanxe. Blue is your data (sheet {2}); black is calculated.",
  "Ingreso total": "Total income", "Pagado en total": "Total paid", "Ahorrado en total": "Total saved", "Pagos, promedio al mes": "Payments, monthly average",
  "POR AÑO": "BY YEAR", "GASTO POR CATEGORÍA": "SPENDING BY CATEGORY",
  "Si cambias un monto en {0}, todo se vuelve a calcular.": "If you change an amount in {0}, everything recalculates.",
  "Aún no hay nada anotado para descargar.": "There's nothing entered yet to download.",
  "finanxe-cuentas-{0}.xlsx": "finanxe-bills-{0}.xlsx", "Cuentas de Finanxe": "Finanxe bills",
  "Mis cuentas": "My bills", "Toca una cuenta para cambiarla o dejar de pagarla.": "Tap a bill to change it or stop paying it.",
  "ahorro": "savings", "meta {0}": "goal {0}", "una vez al año, en {0}": "once a year, in {0}", "todos los meses": "every month",
  "comisión de {0}": "{0} fee",
  "Cuentas que ya no pagas ({0})": "Bills you no longer pay ({0})", "hasta {0}": "until {0}",
  "Cuándo pagas": "When you pay", "Las cuentas de un mes las pago…": "I pay a month's bills…",
  "En el mismo mes": "In the same month", "A fin de mes o inicio del siguiente": "At month end or early next month",
  "Ej.: la cuenta de diciembre llega el 27 y la pagas el 5 de enero. Con \"inicio del siguiente\", el vencimiento cae en el mes siguiente: diciembre no aparece vencido y en enero te avisa lo que falta de diciembre. El monto se sigue anotando en diciembre.": "E.g. December's bill arrives on the 27th and you pay it on January 5. With \"early next month\", the due date falls in the next month: December doesn't show as overdue, and in January it reminds you what's left from December. The amount is still entered in December.",
  "Instalar en la pantalla de inicio": "Install on the home screen",
  "Así se abre como una app, tus datos quedan más seguros y, después de abrirla una vez, funciona sin internet.": "That way it opens like an app, your data is safer and, once opened, it works offline.",
  "Instalar ahora": "Install now", "Ver cómo instalar": "See how to install",
  "Privacidad": "Privacy",
  "Finanxe no tiene cuentas de usuario ni servidor: lo que anotas queda <b>solo en este dispositivo</b> y nunca se envía a internet. Por eso es importante guardar copias.": "Finanxe has no user accounts and no server: what you enter stays <b>only on this device</b> and is never sent to the internet. That's why saving backups matters.",
  "Tu nombre": "Your name", "Borrar todo": "Delete everything",
  "Elimina todos los datos de este dispositivo. Guarda una copia antes.": "Deletes all data on this device. Save a backup first.",
  "Borrar todos mis datos": "Delete all my data",
  "¿Borrar TODOS tus datos de este dispositivo? No se puede deshacer.": "Delete ALL your data on this device? This can't be undone.",
  "BORRAR": "DELETE", "Para confirmar escribe {0}": "To confirm, type {0}", "No se borró nada": "Nothing was deleted",

  // ---- bill form
  "Cambiar cuenta": "Change bill", "Nueva cuenta": "New bill", "Ej.: Estacionamiento": "E.g. Parking",
  "¿Cada cuánto se paga?": "How often is it paid?", "Todos los meses": "Every month", "Una vez al año": "Once a year", "¿En qué mes?": "Which month?",
  "¿Desde qué mes la pagas?": "Since which month do you pay it?",
  "Aparece en ese mes y en los siguientes. Para anotar meses más atrás, usa \"‹\" en el mes.": "It shows in that month and the following ones. To go further back, use \"‹\" in the month.",
  "¿Qué día vence? (opcional)": "Due day (optional)", "No sé / no importa": "Don't know / doesn't matter", "Día {0}": "Day {0}",
  "Lo pago yo": "I pay it", "Se paga solo (débito automático)": "Autopay",
  "Con el día, el mes te avisa \"vence en 3 días\" o \"venció\". Si se paga solo, no te avisa.": "With the day, the month tells you \"due in 3 days\" or \"overdue\". On autopay, it doesn't remind you.",
  "¿Es un ahorro?": "Is it savings?", "No, es un gasto": "No, it's an expense", "Sí, es ahorro": "Yes, it's savings",
  "El ahorro no se suma a tus gastos.": "Savings don't add to your spending.",
  "¿Para qué ahorras? Meta total (opcional)": "What are you saving for? Total goal (optional)",
  "Ej.: {0} para vacaciones": "E.g. {0} for a vacation", "Para cuándo": "By when", "Sin fecha": "No date",
  "Ya tengo {0}": "I already have {0}", "Ya tengo ahorrado": "Already saved",
  "Con meta y fecha, Finanxe te dice cuánto apartar al mes para llegar. \"Ya tengo\" es lo que tenías ahorrado antes.": "With a goal and a date, Finanxe tells you how much to set aside each month to get there. \"Already have\" is what you'd saved before.",
  "Meta de ahorro al mes (opcional)": "Monthly savings goal (optional)",
  "¿Desde qué banco la pagas?": "Which bank do you pay it from?", "(principal)": "(main)",
  "Ya no la pago": "I no longer pay it", "La volví a pagar": "I pay it again",
  "\"Ya no la pago\" la quita de los próximos meses, pero guarda lo que ya anotaste.": "\"I no longer pay it\" removes it from the coming months but keeps what you already entered.",
  "Escribe el nombre de la cuenta": "Type the bill's name",
  "Tu registro empieza en {0}: para ir más atrás usa \"‹\" en el mes y \"Agregar mes\"": "Your records start in {0}: to go further back, use \"‹\" in the month and \"Add month\"",
  "Tiene pagos anotados desde {0}: elige ese mes o uno anterior": "It has payments since {0}: choose that month or an earlier one",
  "Dejó de pagarse en {0}: elige un mes anterior": "It stopped being paid in {0}: choose an earlier month",
  "Cuenta actualizada": "Bill updated", "Cuenta agregada": "Bill added", "Cuenta agregada desde {0}": "Bill added from {0}",
  "¿Ya no pagas \"{0}\"? Dejará de aparecer desde el próximo mes.": "No longer paying \"{0}\"? It will stop showing from next month.",
  "Cuenta activa otra vez": "Bill active again",

  // ---- install
  "Instalar Finanxe": "Install Finanxe",
  "Software libre (AGPL-3.0)": "Free software (AGPL-3.0)",
  "Privacidad y términos": "Privacy and terms",
  "Código fuente": "Source code",
  "Instalada. Desde ahora abre Finanxe con su ícono.": "Installed. From now on, open Finanxe from its icon.",
  "<li>Toca el botón <b>Compartir</b>: el cuadrado con una flecha hacia arriba ⬆️. Si no lo ves, toca primero <b>···</b></li><li>Busca y toca <b>\"Agregar a inicio\"</b>. Si aparece <b>\"Abrir como app web\"</b>, déjalo activado.</li><li>Toca <b>Agregar</b>.</li><li>Cierra esta página y abre Finanxe con su ícono.</li>": "<li>Tap the <b>Share</b> button: the square with an arrow pointing up ⬆️. If you don't see it, tap <b>···</b> first.</li><li>Find and tap <b>\"Add to Home Screen\"</b>. If you see <b>\"Open as Web App\"</b>, leave it on.</li><li>Tap <b>Add</b>.</li><li>Close this page and open Finanxe from its icon.</li>",
  "<li>En la barra de arriba, abre el menú <b>Archivo</b>.</li><li>Elige <b>\"Agregar al Dock\"</b> y confirma.</li><li>Abre Finanxe desde su ícono en el Dock.</li>": "<li>In the bar at the top, open the <b>File</b> menu.</li><li>Choose <b>\"Add to Dock\"</b> and confirm.</li><li>Open Finanxe from its icon in the Dock.</li>",
  "<li>Toca el menú <b>⋮</b> del navegador (arriba a la derecha).</li><li>Toca <b>\"Instalar app\"</b> o <b>\"Agregar a pantalla principal\"</b>.</li><li>Confirma. Desde ahora abre Finanxe con su ícono.</li>": "<li>Tap the browser's <b>⋮</b> menu (top right).</li><li>Tap <b>\"Install app\"</b> or <b>\"Add to Home screen\"</b>.</li><li>Confirm. From now on, open Finanxe from its icon.</li>",
  "Se abre con su ícono, como cualquier app.": "It opens from its icon, like any other app.",
  "Después de abrirla una vez, funciona sin internet.": "Once opened, it works offline.",
  "Tus datos quedan a salvo: si solo usas el navegador, el iPad puede borrarlos cuando pasan días sin abrirla.": "Your data stays safe: if you only use the browser, the iPad may erase it after some days without opening it.",
  "Tus datos quedan a salvo: si solo usas el navegador, el iPhone puede borrarlos cuando pasan días sin abrirla.": "Your data stays safe: if you only use the browser, the iPhone may erase it after some days without opening it.",
  "Tus datos quedan más protegidos.": "Your data is better protected.",
  "Antes de empezar, instala la app": "Before you start, install the app",
  "<b>Hazlo antes de empezar:</b> lo que anotes aquí en el navegador no aparece en la app instalada.": "<b>Do it before you start:</b> what you write down here in the browser doesn't show up in the installed app.",
  "Instalar": "Install",
  "Ahora no, seguir aquí": "Not now, continue here",

  // ---- spreadsheet
  "Ingreso del mes": "Monthly income", "(ingreso)": "(income)", "Cuenta": "Bill", "Categoría": "Category",
  "Descarga una hoja de cálculo con tus cuentas en filas y los meses en columnas, llénala en Excel, Numbers o Google Sheets y vuelve a importarla aquí. Sirve para pasar tu historia desde otra hoja de cálculo.": "Download a spreadsheet with your bills as rows and the months as columns, fill it in Excel, Numbers or Google Sheets and import it back here. Handy for bringing your history over from another spreadsheet.",
  "Meses": "Months", "Cuentas (toca para quitar o sumar)": "Bills (tap to remove or add)",
  "¿Incluir el ingreso de cada mes?": "Include each month's income?", "Descargar hoja de cálculo": "Download spreadsheet", "Cómo llenarla": "How to fill it in",
  "<li>Escribe el monto pagado en cada mes (con o sin {0} y puntos). Lo que ya tenías anotado viene lleno.</li>\n      <li>Vacío = no se toca. <b>0</b> = \"no aplica este mes\".</li>\n      <li>Los meses pasados quedan como <b>pagados</b>; el mes en curso y los siguientes, solo anotados.</li>\n      <li>Puedes agregar filas con cuentas nuevas (nombre y categoría) o columnas de otros meses.</li>\n      <li>Guárdala como <b>CSV</b> (en Excel: Guardar como → CSV; en Numbers: Exportar → CSV).</li>":
    "<li>Type the amount paid in each month (with or without {0} and separators). What you had already entered comes filled in.</li>\n      <li>Empty = left alone. <b>0</b> = \"doesn't apply this month\".</li>\n      <li>Past months are marked <b>paid</b>; the current month and later ones are just entered.</li>\n      <li>You can add rows with new bills (name and category) or columns for other months.</li>\n      <li>Save it as <b>CSV</b> (in Excel: Save As → CSV; in Numbers: Export → CSV).</li>",
  "Importar una hoja de cálculo llena": "Import a filled spreadsheet",
  "finanxe-planilla-{0}-a-{1}.csv": "finanxe-sheet-{0}-to-{1}.csv", "Hoja de cálculo de Finanxe": "Finanxe spreadsheet", "Hoja de cálculo guardada en Descargas": "Spreadsheet saved to Downloads",
  "La hoja de cálculo está vacía": "The spreadsheet is empty",
  "No encontré columnas de meses (ej: \"{0}\")": "I couldn't find month columns (e.g. \"{0}\")",
  "La hoja de cálculo es muy grande": "The spreadsheet is too big", "No pude leer la hoja de cálculo": "I couldn't read the spreadsheet",
  "La hoja de cálculo no trae montos nuevos": "The spreadsheet has no new amounts", "Importar hoja de cálculo": "Import spreadsheet",
  "Encontré <b>1 monto</b> entre {0} y {1}.": "I found <b>1 amount</b> between {0} and {1}.",
  "Encontré <b>{0} montos</b> entre {1} y {2}.": "I found <b>{0} amounts</b> between {1} and {2}.",
  "{0} montos de cuentas": "{0} bill amounts", "(los meses pasados quedan como pagados)": "(past months are marked paid)",
  "{0} montos de ingreso": "{0} income amounts", "Cuentas nuevas: <b>{0}</b>": "New bills: <b>{0}</b>",
  "<b>1 monto ya anotado cambia</b> por el de la hoja de cálculo": "<b>1 amount already entered changes</b> to the spreadsheet's",
  "<b>{0} montos ya anotados cambian</b> por el de la hoja de cálculo": "<b>{0} amounts already entered change</b> to the spreadsheet's",
  "1 monto no se usa: cuentas anuales fuera de su mes, o después de que dejaste de pagarlas": "1 amount isn't used: yearly bills outside their month, or after you stopped paying them",
  "{0} montos no se usan: cuentas anuales fuera de su mes, o después de que dejaste de pagarlas": "{0} amounts aren't used: yearly bills outside their month, or after you stopped paying them",
  "Consejo: guarda una copia antes, por si quieres volver atrás.": "Tip: save a backup first, in case you want to go back.",
  "Importar": "Import", "Listo: 1 monto importado": "Done: 1 amount imported", "Listo: {0} montos importados": "Done: {0} amounts imported",

  // ---- backup
  "finanxe-copia-{0}.json": "finanxe-backup-{0}.json", "Copia de Finanxe": "Finanxe backup", "Copia guardada en Descargas": "Backup saved to Downloads",
  "Ese archivo no es una copia de Finanxe": "That file isn't a Finanxe backup", "sin fecha": "no date",
  "¿Reemplazar los datos de este dispositivo por la copia del {0}? Lo que no esté en la copia se pierde.": "Replace this device's data with the backup from {0}? Anything not in the backup will be lost.",
  "Copia abierta ✓": "Backup opened ✓",
  "En iPhone y iPad, la app instalada empieza vacía: no ve lo que anotaste aquí en el navegador. Guarda una copia, instala Finanxe y abre la copia en la app.": "On iPhone and iPad the installed app starts empty: it can't see what you entered here in the browser. Save a backup, install Finanxe and open the backup in the app.",
  "<b>Antes de instalar, guarda una copia.</b> La app instalada empieza vacía: ahí toca \"Ya tengo una copia guardada\" y ábrela.": "<b>Save a backup before installing.</b> The installed app starts empty: tap \"I already have a backup\" there and open it.",
  "¿Ya usabas Finanxe en el navegador? Abre aquí la copia que guardaste.": "Already used Finanxe in the browser? Open the backup you saved here.",
  "✓ El navegador protege tus datos: no los borrará por falta de espacio.": "✓ Your browser protects your data: it won't clear it when space runs low.",
  "⚠ El navegador aún no protege tus datos: podría borrarlos si le falta espacio. Guarda copias seguido.": "⚠ Your browser doesn't protect your data yet: it could clear it if space runs low. Save backups often.",
  "⚠ El navegador aún no protege tus datos: podría borrarlos si le falta espacio o pasan semanas sin abrir Finanxe. Instálala en la pantalla de inicio y guarda copias seguido.": "⚠ Your browser doesn't protect your data yet: it could clear it if space runs low or Finanxe goes unopened for weeks. Install it on your home screen and save backups often.",
  "Contraseña (opcional)": "Password (optional)",
  "Lo que anotas vive <b>solo en este dispositivo</b>. Si se pierde, se rompe o se borra, solo una copia te lo devuelve.": "What you enter lives <b>only on this device</b>. If it's lost, broken or wiped, only a backup brings it back.",
  "<b>Más → Guardar copia</b> crea un archivo con todo.": "<b>More → Save backup</b> makes a file with everything.",
  "Guárdalo <b>fuera de este dispositivo</b>: Drive, iCloud, WhatsApp o correo.": "Keep it <b>off this device</b>: Drive, iCloud, WhatsApp or email.",
  "Si quieres, ponle <b>contraseña</b>: nadie más podrá abrirlo. Si la olvidas, tú tampoco.": "If you like, give it a <b>password</b>: nobody else can open it. Forget it, and neither can you.",
  "Se crea un archivo con todos tus datos. Guárdalo <b>fuera de este dispositivo</b> (Drive, iCloud, WhatsApp o correo): si lo pierdes o se borra, con ese archivo recuperas todo.": "This makes a file with all your data. Keep it <b>off this device</b> (Drive, iCloud, WhatsApp or email): if your device is lost or wiped, that file brings everything back.",
  "Con contraseña, nadie más puede abrir el archivo aunque lo encuentre en tu correo o en la nube. Sin ella, cualquiera que tenga el archivo puede ver tus cuentas.": "With a password, nobody else can open the file even if they find it in your email or cloud. Without one, anyone who has the file can see your bills.", "Repite la contraseña": "Repeat the password",
  "Anótala en un lugar seguro: si la olvidas, nadie puede abrir esta copia, ni siquiera tú.": "Keep it somewhere safe: if you forget it, nobody can open this backup, not even you.",
  "Proteger y guardar": "Lock and save", "Usa una contraseña de al menos 8 caracteres": "Use a password of at least 8 characters",
  "Las contraseñas no coinciden": "The passwords don't match", "Protegiendo…": "Locking…",
  "No se pudo proteger la copia": "Couldn't lock the backup", "Guardar archivo": "Save file", "Copia protegida lista ✓": "Locked backup ready ✓",
  "Copia protegida": "Locked backup", "Esta copia tiene contraseña. Escríbela para abrirla.": "This backup has a password. Type it to open it.",
  "Contraseña": "Password", "Abrir copia": "Open backup", "Abriendo…": "Opening…", "Contraseña incorrecta": "Wrong password",
  // account icon names (the ones not translated above)
  "Edificio": "Building", "TV": "TV", "Suscripciones": "Subscriptions", "Teléfono": "Phone", "Limpieza": "Cleaning",
  "Reparaciones": "Repairs", "Combustible": "Fuel", "Autopista": "Tolls", "Vehículo": "Vehicle", "Estacionamiento": "Parking",
  "Banco": "Bank", "Tarjeta": "Card", "Créditos": "Loans", "Seguros": "Insurance", "Impuestos y contribuciones": "Taxes",
  "Recibos": "Receipts", "Colegio": "School", "Estudios": "Studies", "Salud": "Health", "Medicamentos": "Medicine",
  "Mascotas": "Pets", "Bebé": "Baby", "Peluquería": "Hairdresser", "Ropa": "Clothes", "Comida": "Food", "Café": "Coffee",
  "Salidas y entretenimiento": "Going out", "Viajes": "Travel", "Regalos": "Gifts", "Donaciones": "Donations",
  "Tiendas y casas comerciales": "Shops and stores", "Otro": "Other",
  // fixed amounts
  "monto fijo": "fixed amount", "¿El monto se repite cada mes?": "Is it the same amount every month?", "No, cambia": "No, it changes",
  "Sí, es fijo": "Yes, it's fixed",
  "Si es fijo (un seguro, un plan), cada mes viene anotado con lo que pagaste la última vez. Si cambia, solo corriges el monto.": "If it's fixed (insurance, a plan), each month it comes already filled in with what you paid last time. If it changes, just correct the amount.",
  // for next month
  "para {0}": "for {0}", "¿Para cuándo es?": "What month is it for?", "Para este mes": "This month", "Para el mes siguiente": "Next month",
  "Como el supermercado que compras a fin de mes para el mes que viene: se anota en el mes en que lo pagas, con una marca que dice para qué mes es.": "Like groceries bought at the end of the month for the next one: it's written in the month you pay it, with a mark saying which month it's for.",
  // income in two halves (quincenas)
  "1ª quincena": "1st half", "2ª quincena": "2nd half", "Con la 1ª quincena": "With the 1st half", "Con la 2ª quincena": "With the 2nd half",
  "Ninguna cuenta: elige la quincena al editar cada cuenta.": "No bills: choose the half when you edit each bill.",
  "Entra {0}": "In {0}", "Sale {0}": "Out {0}", "Te queda {0}": "Left {0}",
  "¿Con qué quincena la pagas?": "Which half do you pay it with?",
  "Una vez al mes": "Once a month",
  "Pagar todo con la 1ª quincena": "Pay everything with the 1st half",
  "¿Pagar todas las cuentas con la 1ª quincena? Después puedes cambiar cada una.": "Pay every bill with the 1st half? You can change each one later.",
  "Todas con la 1ª quincena": "All with the 1st half",
  // currency
  "Moneda": "Currency", "¿Tus montos llevan decimales?": "Do your amounts have decimals?", "No: {0}": "No: {0}", "Sí: {0}": "Yes: {0}",
  "¿Mostrar tus montos en {0}? No se convierten: cada monto mantiene su número y cambia el signo.": "Show your amounts in {0}? They aren't converted: each keeps its number and changes its sign.",
  "¿Quitar los decimales? Cada monto se redondea al número entero más cercano.": "Remove the decimals? Each amount is rounded to the nearest whole number.",
  "Mis ingresos llegan…": "My income comes…", "Dos veces al mes (quincenas)": "Twice a month",
  "Si llegan dos veces al mes, anotas cuánto llega en cada quincena, eliges con cuál pagas cada cuenta y ves cuánto te queda de cada una.": "If it comes twice a month, you write down how much comes in each half, choose which one pays each bill and see what's left of each.",
  "<b>Quincenas</b>: si tus ingresos llegan dos veces al mes, actívalo en <b>Más</b> y ve cuánto te queda de cada quincena.": "<b>Pay in two halves</b>: if your income comes twice a month, turn it on in <b>More</b> and see what's left of each half.",
  "<b>Monedas</b>: además del peso chileno, puedes usar la moneda de cualquier país de habla hispana o el euro, con o sin decimales. Cámbiala en <b>Más</b>.": "<b>Currencies</b>: besides Chilean pesos, you can use the currency of any Spanish-speaking country or the euro, with or without decimals. Change it in <b>More</b>.", "Moneda cambiada": "Currency changed",
  "Cambiarla no convierte tus montos: cada uno mantiene su número y cambia el signo.": "Changing it doesn't convert your amounts: each keeps its number and changes its sign.",
  // what's new
  "<b>Para el mes siguiente</b>: marca lo que compras a fin de mes para el mes que viene, como el supermercado.": "<b>For next month</b>: mark what you buy at the end of the month for the next one, like groceries.",
  "Novedades": "What's new",
  "<b>Más íconos</b> para tus cuentas: tiendas, seguros, créditos, impuestos, suscripciones y más. Al elegir uno, ves su nombre.": "<b>More icons</b> for your bills: shops, insurance, loans, taxes, subscriptions and more. When you pick one, you see its name.",
  "<b>Montos fijos</b>: marca una cuenta como fija y cada mes viene anotada con lo que pagaste la última vez. Si cambia, solo corriges el monto.": "<b>Fixed amounts</b>: mark a bill as fixed and each month it comes filled in with what you paid last time. If it changes, just correct the amount.",
};
