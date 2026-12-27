# UX-002 · Versículo Interlineal

**Recomiendo A para la primera visita desde el teléfono.** Al encontrar el número 3, por ejemplo, se ve «Hebreo» justo debajo del versículo. Un toque muestra el original y las glosas. Otro en la fila de una palabra revela su análisis sin saltar a otra tabla. La contrapartida es que el despliegue desplaza hacia abajo el versículo siguiente.

Abrir [A · Sierra](a.html), [B · Órbita](b.html) o [C · Ramo](c.html) en un navegador actual con la carpeta completa. Los números de capítulo llevan a páginas locales con Génesis 1–5. Solo hay interlineal en 1:1–5 y comentario en 1:1. Se puede cambiar de tema con la luna o el sol. Cada página parte de la preferencia del sistema.

| Diseño | Inicio de 1:1 | Acceso al hebreo y al análisis | Ventaja y coste |
|---|---:|---|---|
| [Actual · UX-001](https://github.com/Gunz-cop/ComentarioBiblico/blob/9cc6810d1601baccf4446f207507703173d53cbc/prototipos/ux-001/genesis-1.html) | 639 px | Desplegable, palabras en línea y tabla aparte | Excelente trazabilidad. Los avisos y la leyenda retrasan el acceso a la primera glosa. |
| [A · Sierra](capturas/a-360-claro-abierto.png) | 270 px | Desplegable por versículo, glosas en columna y análisis en la misma fila | La acción se repite justo donde se necesita. Un pasaje largo abierto ocupa mucho alto. |
| [B · Órbita](capturas/b-360-claro-abierto.png) | 349 px | Selector superior para 1–5, mosaico de palabras de derecha a izquierda | Permite estudiar cinco versículos seguidos. Para cambiar de modo desde el quinto hay que volver arriba. |
| [C · Ramo](capturas/c-360-claro-abierto.png) | 379 px | Ficha inferior en móvil y panel centrado en escritorio | Al cerrar se recupera el lugar de lectura. La ficha tapa parte del español. |

Medí el borde superior del primer versículo en Chromium a 360 × 800, con las fuentes cargadas, al inicio de la página. UX-001 se midió con sus avisos provisionales, que explican parte de la diferencia. El [sistema visual del PR #10](https://github.com/Gunz-cop/ComentarioBiblico/pull/10) y el [prototipo del PR #12](https://github.com/Gunz-cop/ComentarioBiblico/pull/12) siguen siendo propuestas. La recomendación es una evaluación de diseño. Falta observar a lectores reales buscando una palabra en un iPhone.

## Referentes observados en móvil

Revisión del 27 de diciembre de 2026 en Chromium, ventana de 390 × 844 píxeles CSS con emulación móvil y táctil. Inspeccioné la primera pantalla y otra tras desplazar la página. Las observaciones describen esas vistas, incluidas las barreras que aparecieron. Los tres dibujos SVG, los iconos y la maquetación son propios.

| Página abierta | Idea que aprovecharía | Qué evitaría |
|---|---|---|
| [Bible Hub · interlineal](https://biblehub.com/interlinear/genesis/1.htm) | Mantener juntos el hebreo y su glosa al cambiar de renglón, como en B. | Los códigos de análisis siempre visibles compiten con la traducción y son diminutos. |
| [Blue Letter Bible · Gn 1:1](https://www.blueletterbible.org/kjv/gen/1/1/t_conc_1001) | Una fila por palabra con el hebreo a la derecha. La mirada puede bajar por la columna de significados, como en A. | La columna intermedia de códigos estrecha ambos textos. Hay que pasar muchas herramientas para llegar a la tabla. |
| [Bible Gateway · Génesis 1](https://www.biblegateway.com/passage/?search=Genesis%201&version=RVR1960) | Dejar juntos el capítulo y la edición y mantener una jerarquía clara entre número y prosa. | Las barras de búsqueda, pestañas y acciones apiladas retrasan la lectura. |
| [Sefaria · Genesis 1](https://www.sefaria.org/Genesis.1?lang=bi) | Emparejar los idiomas por pasaje, con la edición próxima al título. | La solicitud de donación y el aviso de cookies tapaban el texto. La observación del lector fue parcial. |
| [STEP Bible · Genesis 1](https://www.stepbible.org/?q=version=ESV%7Creference=Gen.1) | Los números discretos permiten seguir el capítulo de corrido. | La visita guiada inicial bloqueaba el pasaje. Limitaría los iconos que requieren explicación. |
| [Standard Ebooks · Pride and Prejudice](https://standardebooks.org/ebooks/jane-austen/pride-and-prejudice/text/chapter-1) | La sangría y el interlineado distinguen párrafos sin encajonarlos. | El espacio alrededor del número de capítulo consume varias líneas en una pantalla pequeña. |
| [A List Apart · Responsive Web Design](https://alistapart.com/article/responsive-web-design/) | Diferenciar la prosa y los metadatos mediante familia y peso, como en A y C. | Una ilustración alta seguida de una cita tan grande desplaza el cuerpo del artículo. |
| [Project Gutenberg · Pride and Prejudice](https://www.gutenberg.org/files/1342/1342-h/1342-h.htm) | Dar acceso a los capítulos desde el principio. | La sucesión de portadas y facsímiles antes del texto y los enlaces muy juntos del índice. |
| [Wikipedia · Don Quijote de la Mancha](https://es.wikipedia.org/wiki/Don_Quijote_de_la_Mancha) | Separar el índice de la columna de lectura cuando hay suficiente espacio, como en C. | En esta visita se escaló la vista de escritorio con dos laterales y letra muy pequeña. |
| [Scripture4All · Hebrew Interlinear Bible](https://www.scripture4all.org/OnlineInterlinear/Hebrew_Index.htm) | Selección directa de capítulo por número. Solo se evaluó el índice. | Una cuadrícula de enlaces tan densa obliga a ampliar para acertar. |

Otros intentos excluidos de la comparación. [YouVersion](https://www.bible.com/es/bible/149/GEN.1.RVR1960) se quedó en «Client Challenge», [BibliaTodo](https://www.bibliatodo.com/interlineal/genesis-1-1) devolvió 403 y las rutas de [Bíblia On](https://www.bibliaon.com/es/genesis_1/) y [BibleTools](https://www.bibletools.org/index.cfm/fuseaction/Interlinear.showVerse/bibleBook/Gen/bibleChapter/1/verse/1) mostraron páginas de error. [Bible.is](https://www.bible.is) redirigió a la promoción de la aplicación. La [vista de 1:1 de Bible Hub](https://biblehub.com/interlinear/genesis/1-1.htm) pertenece al mismo sitio que su interlineal del capítulo.

## Contenido y procedencia

- Base de comparación y generación en `main` a `349f03f`. Las 15 páginas son estáticas y quedan aisladas de Astro. No requieren JavaScript ni tienen llamadas externas.
- Los 138 versículos proceden de [RV1909](../../data/ediciones/rv1909/meta.json), dominio público, eBible.org vía seven1m/open-bibles. Se aplica [textoVisible](../../src/contratos/texto.ts) con la política del repo, incluida la sustitución «crió» por «creó». La edición se puede desplegar para consultar la nota de 1:1.
- La línea completa usa [tokensGraficos](../../src/contratos/interlineal.ts). Se mantienen vocales, acentos, signos visibles y maqaf. Las 52 palabras conservan su orden y se analizan individualmente. Cada uno de los 76 segmentos se asocia con su [glosa en borrador](../../content/glosas) por ID e índice. La [transliteración](../../src/dominio/derivacion/transliteracion.ts) y el [análisis](../../src/dominio/derivacion/morfologia.ts) se derivan con F2b.
- [Open Scriptures Hebrew Bible](https://github.com/openscriptures/morphhb) aporta el texto WLC de dominio público y los lemas y la morfología bajo [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Se usa la [revisión importada y corregida por el proyecto](../../data/original/oshb/meta.json).
- [Comentario](comentario.html) extraído del cuerpo del comentario de 1:1 en el archivo de UX-001 enlazado arriba. Se mantienen las notas y referencias, con el rótulo «Borrador». El cambio de nivel del encabezado conserva el texto. Ninguna glosa ni comentario se da por aprobado.

## Peso por página

Bytes locales de cada documento abierto desde cero en Chromium a 360 px. Se suma cada recurso una vez, incluidos HTML, CSS, SVG y fuentes solicitadas, sin compresión HTTP. Las capturas, los scripts, el fragmento de comentario y las licencias no se descargan al leer.

| Diseño | Gn 1 cerrado | Gn 1 con hebreo | Gn 2 | Gn 3 | Gn 4 | Gn 5 |
|---|---:|---:|---:|---:|---:|---:|
| A | 174 961 | 241 893 | 118 808 | 118 966 | 119 281 | 120 182 |
| B | 93 553 | 167 761 | 47 384 | 47 542 | 47 857 | 48 758 |
| C | 206 595 | 280 803 | 155 338 | 155 496 | 155 811 | 156 712 |

[Fuentes locales y licencias SIL OFL 1.1](fonts/), archivos WOFF2 sin modificar de [Fontsource](https://fontsource.org/). A usa Newsreader y DM Sans, B Manrope y C Fraunces, Literata y DM Sans. Las tres usan Noto Serif Hebrew y Noto Sans para la transliteración. Paquetes variables 6.0.1 para Newsreader, Fraunces y Literata, 6.0.0 para DM Sans y Manrope. Paquetes estáticos 6.0.0 para Noto Serif Hebrew y 6.0.1 para Noto Sans.

## Capturas

Cada pareja muestra la primera pantalla al entrar y tras abrir 1:1. En B se abre el conjunto 1–5. Se conserva el mismo tamaño de ventana para comparar cuánto se alcanza a ver.

| Diseño | 360 × 800 · claro | 360 × 800 · oscuro | 1280 × 900 · claro | 1280 × 900 · oscuro |
|---|---|---|---|---|
| A | [cerrado](capturas/a-360-claro-cerrado.png) · [abierto](capturas/a-360-claro-abierto.png) | [cerrado](capturas/a-360-oscuro-cerrado.png) · [abierto](capturas/a-360-oscuro-abierto.png) | [cerrado](capturas/a-1280-claro-cerrado.png) · [abierto](capturas/a-1280-claro-abierto.png) | [cerrado](capturas/a-1280-oscuro-cerrado.png) · [abierto](capturas/a-1280-oscuro-abierto.png) |
| B | [cerrado](capturas/b-360-claro-cerrado.png) · [abierto](capturas/b-360-claro-abierto.png) | [cerrado](capturas/b-360-oscuro-cerrado.png) · [abierto](capturas/b-360-oscuro-abierto.png) | [cerrado](capturas/b-1280-claro-cerrado.png) · [abierto](capturas/b-1280-claro-abierto.png) | [cerrado](capturas/b-1280-oscuro-cerrado.png) · [abierto](capturas/b-1280-oscuro-abierto.png) |
| C | [cerrado](capturas/c-360-claro-cerrado.png) · [abierto](capturas/c-360-claro-abierto.png) | [cerrado](capturas/c-360-oscuro-cerrado.png) · [abierto](capturas/c-360-oscuro-abierto.png) | [cerrado](capturas/c-1280-claro-cerrado.png) · [abierto](capturas/c-1280-claro-abierto.png) | [cerrado](capturas/c-1280-oscuro-cerrado.png) · [abierto](capturas/c-1280-oscuro-abierto.png) |

| Sierra | Órbita | Ramo |
|---|---|---|
| ![A con filas bajo el versículo](capturas/a-360-claro-abierto.png) | ![B con mosaico en orden hebreo](capturas/b-360-claro-abierto.png) | ![C con la ficha de 1:1](capturas/c-360-claro-abierto.png) |

## Reproducción

Desde la raíz del repositorio con la versión de Node de `.nvmrc` y las dependencias del proyecto.

```sh
npm ci
npx playwright install chromium firefox
node prototipos/ux-002/generar.mjs
node prototipos/ux-002/verificar.mjs
```

El generador solo lee los datos, los contratos, las funciones de derivación y el fragmento local de UX-001. Regenera los 15 HTML y los formatea con Prettier. Las hojas de estilo, las fuentes y los SVG están versionados.

El verificador usa Chromium y Firefox con JavaScript desactivado a 320, 360, 768 y 1280 px en ambos temas. Comprueba textos, orden de palabras y glosas, análisis por teclado, navegación 1–5–1, cambio de tema, controles de al menos 44 × 44 px y desbordamiento horizontal. Guarda 24 PNG en Chromium y comprueba sus solicitudes de archivos locales. En una segunda pasada inyecta axe-core solo en el navegador de pruebas a 360 y 1280 px, con el hebreo cerrado y abierto. La auditoría automática no cubre toda la accesibilidad ni sustituye una prueba en Safari con VoiceOver.

Resultado local con Chromium 161 y Firefox 162. Pasaron las 48 combinaciones de motor, ancho, tema y diseño. Axe-core 4.14.1 no informó infracciones en las 24 vistas revisadas en Chromium. Se comparó además el texto del comentario con UX-001 ignorando espacios de maquetación. No se probó en un iPhone físico.
