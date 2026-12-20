# Finanxe

**Las cuentas que pagas cada mes, simple y privado.** Una app pequeña para tablet y teléfono que te ayuda a anotar
tus pagos del mes, ver en qué se te va la plata y ahorrar un poco más, sin cuentas de usuario, sin bancos y sin nube.

[English](README.md) · **Español**

**Ábrela:** https://go.finanxe.app/ (se instala en la pantalla de inicio y funciona sin internet)

<p align="center"><img src="docs/screenshots/month-es.png" alt="La vista del mes: arriba el ingreso, lo gastado y lo que queda; abajo una tarjeta por cuenta con su monto, su vencimiento y el botón Pagar" width="480"></p>

## Por qué Finanxe

Mucha gente lleva sus cuentas en una planilla Excel, o no las lleva. La planilla sirve, pero en una tablet es
incómoda, se desarma fácil y no te avisa de nada. Las apps de presupuesto se van al otro extremo: te piden anotar cada
café, conectar tu banco y crear una cuenta en el servidor de otra empresa.

Finanxe queda en medio. Parte de una idea: **casi todo lo que gastas al mes son unas pocas cuentas** (arriendo, luz,
agua, celular, la tarjeta, el supermercado). Si las anotas una vez al mes, ya sabes casi todo lo que importa: cuánto
gastas, si va subiendo y cuánto te queda para ahorrar.

### Lo que buscamos

- **Simple para cualquiera.** Pensada para personas que no son de tecnología y no llevan registro: botones grandes,
  pocas pantallas, palabras de todos los días. Si hay que explicarla, es demasiado complicada.
- **Privada desde el diseño.** Tus finanzas quedan en tu equipo. Sin registro, sin servidor, sin seguimiento y sin
  terceros.
- **Útil desde el primer mes.** Eliges tus cuentas, escribes lo que pagaste y ves lo gastado, lo que te queda y lo
  que está por vencer.
- **Mejores hábitos, no más trabajo.** Pequeños empujones en vez de reglas: una meta de ahorro con fecha, un cierre de
  mes que sugiere ahorrar un poco más y una guía 50/30/20 opcional.
- **Liviana y duradera.** Archivos web simples que abren rápido, funcionan sin internet y van a seguir funcionando en
  años.

### Lo que no es

Finanxe no registra gastos del día a día, no se conecta a bancos, no sincroniza entre equipos ni da consejos
financieros. Son decisiones a propósito, para que siga siendo pequeña y privada.

## Qué hace

- **Mes:** una tarjeta por cuenta con el monto del mes pasado como referencia; ingreso, lo gastado y lo que te queda;
  gastos puntuales aparte, para que no desordenen los meses normales.
- **Vencimientos:** avisos de "vence en 3 días" y "venció", cuentas que se pagan solas (PAC) y una opción para quienes
  pagan las cuentas de un mes a inicio del siguiente.
- **Ahorro:** cuentas de ahorro con monto mensual o una meta con fecha ("aparta $74.000 al mes hasta junio").
- **Cierre de mes:** cómo te fue el mes pasado, con la opción de ahorrar un poco más con un toque.
- **Resumen:** este mes contra el anterior, el año en barras, en qué se va más y cuánto apartar para los pagos de una
  vez al año.
- **Préstamos:** cuando alguien compra con tu tarjeta y te paga en cuotas: quién debe cuánto, quién está atrasado y un
  mensaje de recordatorio para compartir por WhatsApp.
- **Bancos (opcional):** si pagas desde varios bancos, cuánto transferir a cada uno al mes, con su mantención como una
  cuenta más.
- **Importar desde una planilla:** descargas una plantilla con tus cuentas y meses, la llenas en Excel, Numbers o
  Google Sheets y la importas viendo antes qué cambia.
- **Copias de seguridad** en un archivo que tú guardas (Drive, iCloud, WhatsApp, correo), con recordatorio cada 30 días
  y contraseña opcional.
- **Español e inglés**, se elige al abrirla la primera vez y se cambia cuando quieras; un recorrido corto para empezar.

## Cómo empezar

1. Abre **https://go.finanxe.app/** en la tablet o el teléfono.
2. Instálala en la pantalla de inicio:
   - **iPad / iPhone:** Safari → Compartir (⬆️) → "Agregar a inicio". Ábrela siempre desde ese ícono: en iOS, un sitio
     que no está instalado puede perder sus datos si pasan semanas sin abrirlo. La app instalada no ve lo que se anotó
     en Safari: si empezaste ahí, guarda una copia antes y ábrela en la app instalada.
   - **Android:** Chrome → menú ⋮ → "Instalar app".
3. Elige el idioma, toca las cuentas que pagas y, si quieres, anota tu ingreso mensual.
4. Cada mes, escribe lo que pagaste y toca **Pagar**.
5. De vez en cuando, **Más → Guardar copia**. Tus datos existen solo en ese equipo: la copia es lo que te los devuelve
   si pierdes o cambias la tablet.

## Privacidad

- Los datos se guardan solo en el navegador del equipo (IndexedDB). No se envían a ninguna parte. La app pide al
  navegador conservarlos aunque falte espacio, y **Más** muestra si aceptó.
- Una copia puede llevar contraseña: se cifra en el equipo (AES-GCM, clave derivada con PBKDF2-SHA256 y 600.000
  iteraciones, Web Crypto), así que una copia olvidada en el correo o en la nube no se puede leer. Sin la contraseña
  nadie puede abrirla, ni siquiera quien creó la app.
- La política de seguridad de la página (CSP) bloquea conexiones a cualquier otro sitio y el código en línea, así que ni
  siquiera un archivo de copia manipulado puede sacar datos o ejecutar código.
- Trusted Types: el navegador solo deja entrar HTML a la página a través de una función de la app, que rechaza cualquier
  etiqueta capaz de ejecutar código. Los datos siempre entran escapados, y cualquier otra forma de insertar HTML la
  bloquea el propio navegador.
- Cada vez que guardas, se escribe en el disco antes de darse por guardado (IndexedDB con `durability: "strict"`), así
  que un corte de luz justo después no pierde nada.
- Publicar el código de la app no expone datos de nadie: no existe un servidor que los guarde.

## Desarrollo

Sin compilación y sin dependencias: HTML, CSS y JavaScript simples.

```bash
git clone https://github.com/bucarey/finanxe.git
cd finanxe
python3 -m http.server 8770 --bind 127.0.0.1
# abrir http://127.0.0.1:8770 (localhost permite el service worker sin HTTPS)
```

| Archivo | Qué es |
|---|---|
| `index.html` | La página base y su política de seguridad. |
| `app.js` | Toda la app: datos, pantallas, reglas. |
| `i18n.js` | Idiomas: el diccionario en inglés y sus funciones. Se carga antes de `app.js`. |
| `app.css` | Estilos. |
| `sw.js` | Service worker: uso sin internet y actualizaciones. |
| `manifest.webmanifest`, íconos | Lo necesario para instalarla como app. |
| `screenshots/` | Imágenes que muestra el aviso de instalación (Android). Hechas con los datos de ejemplo inventados. |
| `_headers` | Cabeceras que envía el servidor: la política de seguridad, más lo que solo funciona como cabecera. |
| `wrangler.jsonc`, `.assetsignore` | Publicación en Cloudflare Workers (solo archivos estáticos) y qué archivos no se publican. |
| `docs/data-format.md` | El formato de los datos y de la copia, y las reglas detrás de cada número (en inglés). |
| `tests/` | Una copia de ejemplo con datos inventados, sus resultados esperados y la prueba que los compara. |

### Pruebas

```bash
node tests/check-sample.mjs
```

Abre `tests/sample-backup.json` (datos inventados) con el propio código de la app, en una fecha fija, y compara los
números con `tests/sample-expected.json`: cuentas vigentes, montos sugeridos, ingreso, metas de ahorro, préstamos y
transferencias. No necesita navegador ni dependencias. Cualquier app que lea copias de Finanxe puede correr la misma
prueba con los mismos archivos.

### Traducciones

Los textos de la pantalla están escritos en español dentro de `app.js`, cada uno como `` T`…` ``. En español se
muestran tal cual; en inglés se buscan en el diccionario `EN` de `i18n.js`, donde `{0}`, `{1}`… son los valores `${…}`
en orden. Si falta una traducción se muestra el español y queda anotada en `T_MISSING` (revísalo en la consola del
navegador). Lo que escribe la persona nunca se traduce.

Para agregar un texto: escríbelo como `` T`…` `` en `app.js` y agrega su traducción en `EN`.

### Publicar una versión nueva

GitHub Pages publica el sitio desde la rama `main`. Al cambiar cualquier archivo, sube `CACHE` en `sw.js`
(ej. `finanxe-v9` → `finanxe-v10`) para que las apps instaladas tomen la versión nueva la próxima vez que se abran
con internet. Se necesita HTTPS para instalarla y usarla sin internet (GitHub Pages lo da).

### Formato de datos

Las copias son un archivo JSON. Sus campos, cómo se convierten las copias antiguas y las reglas detrás de cada número
(vencimientos, metas, préstamos, transferencias) están en [docs/data-format.md](docs/data-format.md), en inglés.
