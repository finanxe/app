<p align="center"><img src="icon.svg" alt="Logo de Finanxe" width="112"></p>

<h1 align="center">Finanxe</h1>

<p align="center">Las cuentas que pagas cada mes, simple y privado.<br>Una app web instalable que guarda tus datos solo en tu equipo.</p>

<p align="center"><b>Español</b> · <a href="README.en.md">English</a></p>

<p align="center">
  <a href="https://go.finanxe.app/"><img src="docs/badges/app.svg" alt="app: go.finanxe.app"></a>
  <img src="docs/badges/offline.svg" alt="sin internet: tras abrirla una vez">
  <img src="docs/badges/privacy.svg" alt="tus datos: solo en tu equipo">
  <img src="docs/badges/dependencies.svg" alt="dependencias: ninguna">
  <img src="docs/badges/languages.svg" alt="idiomas: español · inglés · portugués">
  <img src="docs/badges/version.svg" alt="versión: CalVer">
  <a href="LICENSE"><img src="docs/badges/license.svg" alt="licencia: AGPL-3.0-or-later"></a>
</p>

**Abre la app: [go.finanxe.app](https://go.finanxe.app/)**. Se instala en la pantalla de inicio y, después de abrirla una vez, funciona sin internet.
Para verla con datos de ejemplo, abre la [demostración](https://go.finanxe.app/?demo=es): no guarda nada en tu equipo.

<p align="center"><img src="docs/screenshots/month-es.png" alt="La vista del mes: arriba el ingreso, lo gastado y lo que queda; abajo una tarjeta por cuenta con su monto, su vencimiento y el botón Pagado" width="480"></p>

## Contenido

- [Por qué Finanxe](#por-qué-finanxe)
- [Qué hace](#qué-hace)
- [Navegadores compatibles](#navegadores-compatibles)
- [Cómo empezar](#cómo-empezar)
- [Privacidad y seguridad](#privacidad-y-seguridad)
- [Desarrollo](#desarrollo)
- [Publicación](#publicación)
- [Versiones](#versiones)
- [Formato de los datos](#formato-de-los-datos)
- [Cómo contribuir](#cómo-contribuir)
- [Apoyar Finanxe](#apoyar-finanxe)
- [Reportar un problema de seguridad](#reportar-un-problema-de-seguridad)
- [Licencia](#licencia)

## Por qué Finanxe

Mucha gente lleva sus cuentas en una hoja de Excel, o no las lleva. Excel sirve, pero en una tablet es
incómoda, se desarma fácil y no te avisa de nada. Las apps de presupuesto se van al otro extremo: te piden anotar cada
café, conectar tu banco y crear una cuenta en el servidor de otra empresa.

Finanxe queda en medio. Parte de una idea: **casi todo lo que gastas al mes son unas pocas cuentas** (arriendo, luz,
agua, celular, la tarjeta, el supermercado). Si las anotas una vez al mes, ya sabes casi todo lo que importa: cuánto
gastas, si va subiendo y cuánto te queda para ahorrar.

**Lo que buscamos**

- **Simple para cualquiera.** Pensada para personas que no son de tecnología y no llevan registro: botones grandes,
  pocas pantallas, palabras de todos los días. Si hay que explicarla, es demasiado complicada.
- **Privada desde el diseño.** Tus finanzas quedan en tu equipo. Sin registro, sin servidor, sin seguimiento y sin
  terceros.
- **Útil desde el primer mes.** Eliges tus cuentas, escribes lo que pagaste y ves lo gastado, lo que te queda y lo
  que está por vencer.
- **Mejores hábitos, no más trabajo.** Pequeños empujones en vez de reglas: una meta de ahorro con fecha, un cierre de
  mes que sugiere ahorrar un poco más y una guía 50/30/20 opcional.
- **Liviana y duradera.** Archivos web simples, sin dependencias, que abren rápido, funcionan sin internet después
  de abrirlas una vez y van a seguir funcionando en años.

**Lo que no es.** Finanxe no registra gastos del día a día, no se conecta a bancos, no sincroniza entre equipos ni da
consejos financieros. Son decisiones a propósito, para que siga siendo pequeña y privada.

## Qué hace

- **Mes:** una tarjeta por cuenta con el monto del mes pasado como referencia; ingreso, lo gastado y lo que te queda;
  gastos puntuales aparte, para que no desordenen los meses normales. Las cuentas y los ahorros de monto fijo (un seguro,
  un plan, un ahorro que te descuentan del sueldo) vienen anotados cada mes con el último monto, y las que compras para el mes siguiente (el supermercado
  de fin de mes) llevan una marca que lo dice.
- **Quincenas (opcional):** si tus ingresos llegan dos veces al mes, anotas cuánto llega en cada pago y el ingreso del
  mes es la suma de los dos.
- **Vencimientos:** avisos de "vence en 3 días" y "venció", cuentas que se pagan solas (débito automático) y una opción para quienes
  pagan a mes vencido (la cuenta de diciembre, en enero).
- **Ahorro:** aparte de las cuentas, con monto mensual o una meta con fecha ("aparta $74.000 al mes hasta junio").
- **Cierre de mes:** cómo te fue el mes pasado, con la opción de ahorrar un poco más con un toque.
- **Resumen:** dos vistas. El mes: contra el anterior y con la regla 50/30/20. El año: mes a mes en barras, en qué se va
  más, tu ahorro y cuánto apartar para los pagos de una vez al año.
- **Préstamos:** lo que prestas, en cuotas o para pagar en una fecha: quién debe cuánto, quién está atrasado y un
  mensaje de recordatorio para compartir por WhatsApp.
- **Retiros del ahorro:** si sacas dinero de un ahorro, lo anotas con monto, fecha y para qué. Lo que llevas baja y la
  meta te dice cuánto apartar ahora, para que los números sigan siendo reales.
- **Bancos (opcional):** si pagas desde varios bancos, cuánto transferir a cada uno al mes, con su comisión como una
  cuenta más.
- **Descargar en Excel o CSV:** todo lo que anotaste en un archivo `.xlsx` con un resumen (gráfico, por año y por
  categoría), una hoja con los meses, otra con cada pago y una por año. Las cifras son fórmulas: si cambias un monto en
  Excel, todo se vuelve a calcular. El CSV trae los mismos datos en filas simples, para llevarlos a otra app.
- **Importar desde una hoja de cálculo:** descargas una plantilla con tus cuentas y meses, la llenas en Excel, Numbers o
  Google Sheets y la importas viendo antes qué cambia.
- **Copias de seguridad** en un archivo que tú guardas (Drive, iCloud, WhatsApp, correo), con recordatorio cada 30 días
  y contraseña opcional. En Chrome y Edge del computador puedes elegir una carpeta y la copia se guarda ahí directo.
- **Español, inglés y portugués** (de Brasil, con palabras que también se entienden en Portugal), se elige al abrirla la primera vez y se cambia cuando quieras; un recorrido corto para empezar.
- **Tu país:** los montos y las fechas se escriben como ahí, en cualquier idioma de la app. Si necesitas otra cosa,
  ajustas el símbolo, los decimales y los separadores.
- **Novedades:** un punto en **Más** avisa que hay algo nuevo, sin interrumpir. Ahí quedan las últimas tres, por si
  quieres volver a verlas.

## Navegadores compatibles

| Navegador | Versión mínima |
|---|---|
| Chrome, Edge (Android, Windows, macOS, Linux) | 92 |
| Samsung Internet | 16 |
| Firefox | 98 |
| Safari (iPhone, iPad, Mac) | 15.4 (iOS/iPadOS 15.4) |

Salen de lo que usa la app: JavaScript de 2022 (`Array.prototype.at`, `??=`), el elemento `<dialog>`, IndexedDB y Web
Crypto ([datos de compatibilidad de MDN](https://github.com/mdn/browser-compat-data)). En un navegador más antiguo la
página lo dice y explica cómo actualizar, en vez de mostrar una app rota ([`check.js`](check.js)).

Instalarla en la pantalla de inicio funciona en Chrome, Edge y Samsung Internet (Android y computadores), y en Safari
en iPhone, iPad y Mac. Firefox para computador no puede instalar apps web, pero la app funciona en una pestaña.

## Cómo empezar

1. Abre **[go.finanxe.app](https://go.finanxe.app/)** en la tablet o el teléfono.
2. Elige el idioma. La pantalla siguiente ofrece instalarla en la pantalla de inicio, con los pasos para ese equipo.
3. Toca las cuentas que pagas y, si quieres, anota tu ingreso mensual.
4. Cada mes, escribe lo que pagaste y toca **Pagado**.
5. De vez en cuando, **Más → Guardar copia**. Tus datos existen solo en ese dispositivo: la copia es lo que te los
   devuelve si lo pierdes o lo cambias.

> [!IMPORTANT]
> En iPhone y iPad, instálala antes de empezar. La app instalada y Safari guardan sus datos por separado, y Safari
> puede borrar los datos de un sitio si pasan días sin abrirlo. Si ya empezaste en Safari, guarda una copia ahí y
> ábrela en la app instalada.

## Privacidad y seguridad

- **Solo en el equipo.** Los datos se guardan en IndexedDB, dentro del navegador. No se envían a ninguna parte y no
  existe un servidor que pueda guardarlos. La app pide al navegador conservarlos aunque falte espacio, y **Más** muestra
  si aceptó.
- **Copias cifradas.** Una copia puede llevar contraseña: se cifra en el equipo (AES-GCM, con una clave derivada con
  PBKDF2-SHA256 y 600.000 iteraciones, lo que
  [recomienda OWASP](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html)), así que una
  copia olvidada en el correo o en la nube no se puede leer. Sin la contraseña nadie puede abrirla, ni siquiera quien
  creó la app.
- **Política de seguridad (CSP).** Solo se cargan los archivos de la propia app. Sin conexiones a otros sitios, sin
  código en línea, y ningún otro sitio puede mostrar la app dentro de un marco. Ni siquiera un archivo de copia
  manipulado puede sacar datos o ejecutar código.
- **Trusted Types.** El navegador solo deja entrar HTML a la página a través de una función de la app, que rechaza
  cualquier etiqueta capaz de ejecutar código. Los datos siempre entran escapados, y cualquier otra forma de insertar
  HTML la bloquea el propio navegador.
- **Guardado seguro.** Cada vez que guardas, se escribe en el disco antes de darse por guardado (IndexedDB con
  `durability: "strict"`), así que un corte de luz justo después no pierde nada.
- **Sin dependencias.** Sin paquetes npm, frameworks ni scripts de terceros, así que no hay una cadena de suministro que
  comprometer.
- **Lo que ve el servidor.** Como en cualquier sitio web, el servidor que entrega los archivos ve la dirección IP de
  quien entra. Nunca ve lo que se anota en la app. El servidor, Cloudflare, solo le muestra a quien mantiene el
  proyecto totales (solicitudes, visitantes, países).

La [política de privacidad y los términos de uso](https://go.finanxe.app/legal/) completos están en la app, en **Más**
([fuente](legal/index.html)).

## Desarrollo

Sin compilación y sin dependencias: HTML, CSS y JavaScript simples.

```bash
git clone https://github.com/finanxe/app.git finanxe
cd finanxe
git config core.hooksPath .githooks   # una vez: activa el versionado automático (ver Versiones)
python3 -m http.server 8770 --bind 127.0.0.1
# abrir http://127.0.0.1:8770 (localhost permite el service worker y Web Crypto sin HTTPS)
```

Para tener también las cabeceras de producción (CSP, Trusted Types y el resto de [`_headers`](_headers)), sírvela con
Wrangler, la herramienta de Cloudflare (necesita un Node.js reciente):

```bash
npx wrangler dev --port 8770
```

### Estructura

| Archivo | Qué es |
|---|---|
| `index.html` | La página base y su política de seguridad. |
| `legal/index.html` | Política de privacidad y términos de uso, en español, inglés (`legal/#en`) y portugués (`legal/#pt`). |
| `check.js` | Se ejecuta primero, en JavaScript antiguo: muestra un mensaje en navegadores que no pueden ejecutar la app. |
| `i18n.js` | Idiomas: los diccionarios en inglés y portugués y sus funciones. Se carga antes de `app.js`. |
| `app.js` | Toda la app: datos, pantallas, reglas. |
| `app.css` | Estilos. |
| `sw.js` | Service worker: uso sin internet y actualizaciones. |
| `manifest.webmanifest`, íconos | Lo necesario para instalarla como app. |
| `screenshots/` | Imágenes que muestra el aviso de instalación en Android. Hechas con los datos de ejemplo inventados. |
| `_headers` | Cabeceras que envía el servidor: la política de seguridad, más lo que solo funciona como cabecera. |
| `wrangler.jsonc`, `.assetsignore` | Publicación en Cloudflare Workers (solo archivos estáticos) y qué archivos no se publican. |
| `docs/data-format.md` | El formato de los datos y de las copias, y las reglas detrás de cada número. |
| `docs/badges/` | Los badges de los README, como SVG del repo (no consultan servicios externos); los genera `make.py`, en español y en `en/`. |
| `tests/` | Una copia de ejemplo con datos inventados, sus resultados esperados y la prueba que los compara. |
| `.githooks/pre-commit` | Escribe la versión nueva en `app.js` y `sw.js` en cada commit que cambia la app. |
| `package.json`, `eslint.config.mjs`, `.nvmrc` | Herramientas de desarrollo: comandos de prueba, reglas de ESLint y versión de Node.js. No se publican. |
| `.github/workflows/check.yml` | Corre el linter y las pruebas en GitHub Actions. |
| `LICENSE` | La Licencia Pública General Affero de GNU, versión 3. |

### Pruebas

```bash
npm test          # las tres pruebas; no hay que instalar nada
npm ci            # una vez, solo para el linter
npm run lint      # ESLint: errores comunes y sintaxis que los navegadores compatibles no entienden
```

`package.json` trae solo herramientas de desarrollo: la app publicada no tiene dependencias. GitHub Actions corre el linter
y las pruebas en cada pull request y en cada push a `main` ([`check.yml`](.github/workflows/check.yml)); no publica nada.

`tests/check-sample.mjs` abre `tests/sample-backup.json` (datos inventados) con el código de la propia app, en una fecha fija, y compara los
números con `tests/sample-expected.json`: cuentas activas, montos sugeridos, ingreso, metas de ahorro, préstamos y
transferencias. No necesita navegador ni dependencias. Cualquier app que lea copias de Finanxe puede correr la misma
prueba sobre los mismos archivos.

`tests/check-storage.mjs` prueba el guardado con una base de datos simulada que falla a propósito: un guardado cancelado no
bloquea los siguientes, un error de lectura no se confunde con una app vacía y dos ventanas no se pisan los cambios.

`tests/check-app.mjs` prueba el cambio de día con la app abierta, el ahorro sugerido y el formato de cada país, las fórmulas de Excel y las
copias dañadas o de una versión más nueva, y que todos los campos tengan nombre para los lectores de pantalla.

### Traducciones

Los textos de la pantalla están escritos en español dentro de `app.js`, cada uno como `` T`…` ``. En español se muestran
tal cual; en inglés y portugués se buscan en los diccionarios `EN` y `PT` de `i18n.js`, donde `{0}`, `{1}`… son los valores `${…}` en orden.
Si falta una traducción se muestra en español y queda en `T_MISSING` (revísalo en la consola del navegador). Lo que
escribe la persona nunca se traduce. La única excepción es `check.js`, que lleva sus propios textos porque debe funcionar
donde `i18n.js` no puede.

Para agregar un texto: escríbelo como `` T`…` `` en `app.js` y agrega su traducción en `EN` y en `PT`. `tests/check-app.mjs` falla si
falta en alguno.

## Publicación

La app la sirve [Cloudflare Workers con archivos estáticos](https://developers.cloudflare.com/workers/static-assets/)
en `go.finanxe.app`: solo archivos, sin código de servidor. Cada push a `main` se publica solo con Workers Builds,
usando [`wrangler.jsonc`](wrangler.jsonc). [`.assetsignore`](.assetsignore) evita que se publiquen este README,
`docs/`, `tests/` y los archivos del repositorio.

Cada publicación lleva una versión nueva (ver [Versiones](#versiones)). Ese número es también el nombre de la caché
del service worker, así que las apps instaladas toman la versión nueva la próxima vez que abren con internet.

## Versiones

Finanxe usa [versiones por fecha](https://calver.org/) (CalVer), `AÑO.MES.DÍA.N`: `2026.12.20.3` es la tercera versión
del 20 de diciembre de 2026. La app no tiene una interfaz de programación de la que otros dependan, así que sirve más un
número que dice qué tan reciente es que uno que dice qué "rompe". El formato de las copias tiene su propio número
(`format` en [docs/data-format.md](docs/data-format.md)), y es ese el que mantiene funcionando las copias antiguas.

La versión la escribe [`.githooks/pre-commit`](.githooks/pre-commit) en cada commit que cambia la app, en `app.js` (se
muestra en **Más**) y en `sw.js` (el nombre de la caché sin internet). La documentación y las pruebas no la cambian. No
hay nada que hacer a mano, una vez configurado `git config core.hooksPath .githooks` en el repositorio clonado.

No toda versión es un release. Cuando hay algo que contar (una función nueva, un arreglo importante), se publica un
[release](https://github.com/finanxe/app/releases) con la etiqueta de la versión publicada, sin "v":

```sh
gh release create 2026.12.20.4 --target <commit> --title "Finanxe 2026.12.20.4" --notes-file notas.md
```

## Formato de los datos

Las copias son un archivo JSON. Sus campos, cómo se convierten las copias antiguas y las reglas detrás de cada número
(vencimientos, metas, préstamos, transferencias) están en [docs/data-format.md](docs/data-format.md) (en inglés).

## Cómo contribuir

Los reportes de errores y las sugerencias son bienvenidos en
[GitHub Issues](https://github.com/finanxe/app/issues). Nunca adjuntes una copia real ni capturas con montos
reales: usa el ejemplo inventado de `tests/sample-backup.json`.

Antes de abrir un pull request, corre las pruebas y el linter (ver [Pruebas](#pruebas)) y agrega el inglés y el portugués de cada texto nuevo en
`i18n.js`. Las contribuciones se aceptan bajo la licencia del proyecto (AGPL-3.0 o posterior).

## Apoyar Finanxe

Finanxe es gratis y no tiene publicidad. Si te sirve, puedes apoyarlo con lo que quieras en
[Mercado Pago](https://link.mercadopago.cl/finanxe) (también en **Más → Apoyar Finanxe** dentro de la app). Es opcional y no cambia nada en la
app; la app nunca se conecta con Mercado Pago.

## Reportar un problema de seguridad

Por favor no abras un issue público para un problema de seguridad. Repórtalo en privado con el
[reporte privado de vulnerabilidades de GitHub](https://github.com/finanxe/app/security/advisories/new).
El sitio dice lo mismo en [`/.well-known/security.txt`](https://go.finanxe.app/.well-known/security.txt)
([RFC 9116](https://www.rfc-editor.org/rfc/rfc9116)); su fecha `Expires` hay que renovarla antes de que venza, una vez al año.

## Licencia

Copyright (C) 2026 Marcos Bucarey. Finanxe es software libre bajo la
[Licencia Pública General Affero de GNU, versión 3 o posterior](LICENSE) (AGPL-3.0-or-later): puedes usarlo,
estudiarlo, compartirlo y modificarlo. Si publicas una versión modificada, incluso como sitio web, debes ofrecer a sus
usuarios el código fuente de esa versión bajo la misma licencia. El texto que vale es el original en inglés.

**Marca.** La licencia cubre el código, no el nombre. "Finanxe" y su logo identifican a este proyecto: una versión
modificada debe usar otro nombre y otro logo, para que la gente la distinga del original (AGPL-3.0, sección 7e). Decir
que tu versión se basa en Finanxe está bien.
