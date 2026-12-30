// Finanxe · Copyright (C) 2026 Marcos Bucarey · SPDX-License-Identifier: AGPL-3.0-or-later (see LICENSE)
// npm run lint. ecmaVersion is also a guard: syntax newer than the oldest supported browsers fails here (see the README).
import js from "@eslint/js";
import globals from "globals";

// The page's files are plain scripts that share one global scope: what each one takes from the others.
const uses = names => Object.fromEntries(names.split(" ").map(n => [n, "readonly"]));
const rules = {
  ...js.configs.recommended.rules,
  "no-empty": ["error", { allowEmptyCatch: true }],
  "no-unused-vars": ["error", { vars: "local", caughtErrors: "none" }],  // a global may be used by another file
};
const script = (file, ecmaVersion, names) => ({ files: [file], languageOptions: { ecmaVersion, sourceType: "script", globals: names }, rules });

export default [
  script("app.js", 2022, { ...globals.browser, ...uses("DEMO LANG LANGS LANG_CHOSEN LOCALE XL_LOCALE MONTH_NAMES T tr rememberLang langSwitch catNames catLocal demoData XlsxBook xlCol xlSerial") }),
  script("i18n.js", 2022, globals.browser),
  script("xlsx.js", 2022, globals.browser),
  script("demo.js", 2022, {}),
  script("sw.js", 2022, globals.serviceworker),
  script("check.js", 5, globals.browser),  // old JavaScript on purpose: it runs where the app can't
  { files: ["tests/*.mjs", "eslint.config.mjs"], languageOptions: { ecmaVersion: 2022, sourceType: "module", globals: globals.node }, rules },
];
