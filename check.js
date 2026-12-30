// Finanxe · Copyright (C) 2026 Marcos Bucarey · SPDX-License-Identifier: AGPL-3.0-or-later (see LICENSE)
// Runs before the app. Written in old JavaScript on purpose (no arrow functions, no let/const), so even a browser that
// can't run Finanxe can run this and say so, instead of showing a blank page.
// Finanxe needs Chrome or Edge 92, Firefox 98 or Safari 15.4 (iOS/iPadOS 15.4) or newer: JavaScript from 2022
// (Array.prototype.at, ??=, ?.), the <dialog> element, IndexedDB and Web Crypto.
// Its texts live here and not in i18n.js, because i18n.js may be what this browser can't run.
(function () {
  "use strict";
  var w = window, ok;
  try {
    ok = typeof Array.prototype.at === "function"                       // Chrome 92, Firefox 90, Safari 15.4
      && typeof w.HTMLDialogElement === "function"
      && typeof w.HTMLDialogElement.prototype.showModal === "function"  // Firefox 98, Safari 15.4
      && !!w.indexedDB
      && !!(w.crypto && w.crypto.subtle)                                // also needs HTTPS (or localhost)
      && typeof w.TextEncoder === "function";
  } catch (e) { ok = false; }

  function lang() {
    var l = "";
    try { l = w.localStorage.getItem("fx-lang") || ""; } catch (e) {}
    l = (l || navigator.language || "").toLowerCase().slice(0, 2);
    return l === "es" || l === "pt" ? l : "en";
  }
  function show() {
    if (w.FX_UNSUPPORTED_SHOWN) return;
    w.FX_UNSUPPORTED_SHOWN = true;
    var l = lang(), ios = /iPad|iPhone|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
    var title = l === "es" ? "Este navegador no puede abrir Finanxe" : l === "pt" ? "Este navegador não consegue abrir o Finanxe" : "This browser can't open Finanxe";
    var lines = l === "es"
      ? ["Finanxe necesita un navegador más nuevo.",
         ios ? "Actualiza tu iPhone o iPad a iOS 15.4 o más reciente: Configuración → General → Actualización de software."
             : "Actualiza tu navegador, o abre esta página en uno al día: Chrome, Edge, Firefox o Safari.",
         "No se borró nada: lo que ya tenías anotado sigue en este equipo."]
      : l === "pt"
      ? ["O Finanxe precisa de um navegador mais novo.",
         ios ? "Atualize seu iPhone ou iPad para o iOS 15.4 ou mais recente: Ajustes → Geral → Atualização de Software."
             : "Atualize seu navegador, ou abra esta página em um atualizado: Chrome, Edge, Firefox ou Safari.",
         "Nada foi apagado: o que você já tinha anotado continua neste dispositivo."]
      : ["Finanxe needs a newer browser.",
         ios ? "Update your iPhone or iPad to iOS 15.4 or later: Settings → General → Software Update."
             : "Update your browser, or open this page in an up-to-date one: Chrome, Edge, Firefox or Safari.",
         "Nothing was deleted: what you had written down is still on this device."];
    var app = document.getElementById("app"), tabs = document.getElementById("tabs");
    if (!app) return;
    if (tabs) tabs.hidden = true;
    document.body.className += " no-nav";
    while (app.firstChild) app.removeChild(app.firstChild);
    var wrap = document.createElement("div"), card = document.createElement("div"), h = document.createElement("h1");
    wrap.className = "welcome"; card.className = "card unsupported"; card.setAttribute("role", "alert");
    h.appendChild(document.createTextNode(title)); card.appendChild(h);
    for (var i = 0; i < lines.length; i++) { var p = document.createElement("p"); p.appendChild(document.createTextNode(lines[i])); card.appendChild(p); }
    wrap.appendChild(card); app.appendChild(wrap);
  }

  if (!ok) {
    w.FX_UNSUPPORTED = true;  // app.js sees this and doesn't start
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", show); else show();
  }
  // Safety net: if the app's own code couldn't even start (its first line sets FX_STARTED), say so too.
  w.addEventListener("load", function () { if (!w.FX_STARTED) show(); });
})();
