# INV-001 — Texto hebreo, transliteración y Reina-Valera 1909

- **Fecha:** 27-dic-2026
- **Resuelve (cuando lo apruebes):** PEND-01, PEND-02 y PEND-05. Aporta a PEND-03, PEND-04 y Q-06.
- **Alcance:** Génesis 1–5. Solo investigación: no cambié el repo ni comenté en GitHub.
- **Método:** bajé los corpus y los comparé con scripts, palabra por palabra. Todo el hebreo y la RV1909 de este documento salen de esos archivos.

## Resumen

| Decisión | Recomiendo | Ejemplo | A qué renuncias |
|---|---|---|---|
| PEND-01 · Hebreo | **OSHB**, con 8 correcciones documentadas | `בָּרָ֣א` · lema 1254 a · `HVqp3ms` | Viene con errores en algunos sufijos: hay que mantener los parches |
| PEND-02 · Transliteración | **SBL académica**, y la guía de lectura aparte | `bərēʾšît bārāʾ ʾĕlōhîm` | Un lector nuevo no la lee de corrido |
| PEND-05 · RV1909 | **eBible.org, con ortografía actual** y el original guardado | «En el principio creó Dios…» | No es la letra exacta de 1909 |

**Dónde es gusto tuyo y no técnica:**
- Si el verbo de la creación se muestra «crió», «crio» o «creó» (sección 3.3).
- Cómo se escribe el nombre divino: `YHWH` u otra forma (sección 2.4).
- Si modernizas los nombres propios: «Adam» o «Adán» (sección 3.4).

---

## 1. Texto hebreo y morfología (PEND-01)

**Morfología** es la ficha gramatical de cada palabra: verbo, tiempo, persona, etc. **Lema** es la forma de diccionario.

### 1.1 Opciones

| | OSHB | STEPBible TAHOT | MACULA Hebrew | BHSA (ETCBC) |
|---|---|---|---|---|
| Texto base | Códice de Leningrado (WLC 4.20) | El mismo, corregido por Tyndale House | El mismo | BHS |
| Licencia | Texto en dominio público; lemas y morfología **CC BY 4.0** | **CC BY 4.0**, con petición de no republicar el archivo | CC BY 4.0, con partes de terceros «used with permission» | **CC BY-NC 4.0** |
| ¿Sirve en repo público? | Sí | Con roce: pide que no haya copias | Sí, salvo revisar campo por campo | Sí, pero no en un sitio con ingresos |
| Segmentos (prefijo/base/sufijo) | Sí | Sí | Sí | Sí |
| ID propio por palabra | Sí (`01xeN`) | No: usa la posición (`Gen.1.1#01`) | Sí, por morfema | No comprobado |
| Lema | Número de Strong ampliado | Strong ampliado + forma hebrea | Strong + forma | Lexema propio |
| Morfología de Gn 1–5 | 8 sufijos mal etiquetados | Correcta en esos 8 | Los mismos 8 errores que OSHB | No comparada |
| Texto añadido | No | Sí: 2 palabras tomadas del griego en Gn 4:8 | No | No |

**Descartados sin comparar a fondo:**
- **UXLC (tanach.us):** el texto se puede copiar sin restricción, pero no trae morfología.
- **MAM (Miqra según la Masorá):** texto excelente, sin morfología y con licencia CC BY-SA. Sirve para comprobar, no como base.

### 1.2 Los mismos versículos

En Gn 1–5, OSHB y TAHOT tienen las mismas 1.815 palabras y las mismas consonantes y vocales, con una excepción (Gn 2:10, sección 1.3). En unas 25 palabras cambia un acento, casi siempre porque codifican el mismo signo de otra forma (`תֹ֨הוּ֙` y `תֹ֙הוּ֙` en Gn 1:2). Por eso lo que conviene comparar es el análisis.

**Gn 1:1** · `בְּ/רֵאשִׁ֖ית בָּרָ֣א אֱלֹהִ֑ים אֵ֥ת הַ/שָּׁמַ֖יִם וְ/אֵ֥ת הָ/אָֽרֶץ`
**Gn 1:2 (con maqaf)** · `… עַל־פְּנֵ֣י תְה֑וֹם … עַל־פְּנֵ֥י הַ/מָּֽיִם`
**Gn 1:3 (con maqaf)** · `וַ/יֹּ֥אמֶר אֱלֹהִ֖ים יְהִ֣י א֑וֹר וַֽ/יְהִי־אֽוֹר`
**Gn 2:4 (nombre divino)** · `… עֲשׂ֛וֹת יְהוָ֥ה אֱלֹהִ֖ים אֶ֥רֶץ וְ/שָׁמָֽיִם`

| Palabra | OSHB | TAHOT |
|---|---|---|
| בְּ/רֵאשִׁ֖ית (1:1) | `b/7225` · `HR/Ncfsa` | `H9003/{H7225G}` · `HR/Ncfsa` |
| בָּרָ֣א (1:1) | `1254 a` · `HVqp3ms` | `{H1254A}` · `HVqp3ms` |
| הָ/אָֽרֶץ (1:1) | `d/776` · `HTd/Ncbsa` (género común) | `H9009/{H0776G}` · `HTd/Ncfsa` (femenino) |
| וַֽ/יְהִי־ (1:3) | `c/1961` · `HC/Vqw3ms`; maqaf como signo aparte | `H9001/{H1961}` · `Hc/Vqw3ms`; maqaf dentro del campo |
| יְהוָ֥ה (2:4) | `3068` · `HNp` | `{H3068G}` · `HNpt` |
| ט֑וֹב (1:4) | adjetivo, `HAamsa` | verbo, `HVqp3ms` |

La última fila no es un error de nadie: «era buena» se puede analizar de las dos formas.

### 1.3 El hallazgo que importa: 8 errores de OSHB

Son sufijos de persona mal elegidos, porque la misma forma escrita sirve para dos. El sitio diría algo falso en la columna «Análisis».

| Versículo | ID | Palabra | OSHB dice | Debe decir | Por qué |
|---|---|---|---|---|---|
| 2:17 (dos veces) | `019Yh`, `01PuA` | מִמֶּנּוּ | «de nosotros» | «de él» | Es el árbol: «no comerás **de él**» |
| 3:3 | `01K78` | מִמֶּנּוּ | «de nosotros» | «de él» | El fruto |
| 3:11 | `01don` | מִמֶּנּוּ | «de nosotros» | «de él» | El árbol |
| 3:17 | `01ctR` | מִמֶּנּוּ | «de nosotros» | «de él» | El árbol |
| 3:18 | `01YJk` | לָךְ | «a ti» (mujer) | «a ti» (hombre) | Dios habla al hombre |
| 4:6 | `01MnD` | לָךְ | «a ti» (mujer) | «a ti» (hombre) | Dios habla a Caín |
| 4:12 | `01fZr` | לָךְ | «a ti» (mujer) | «a ti» (hombre) | Dios habla a Caín |

- OSHB se contradice a sí mismo: en 3:5 etiqueta bien la misma palabra.
- En 3:22, «como uno **de nosotros**», la etiqueta de OSHB sí es correcta.
- TAHOT acierta en los ocho. Lo comprobé además por el contexto de cada versículo.

Hay otros desacuerdos entre ambos, sobre todo de criterio (género de los números, preposición o sustantivo, matiz de algunos verbos). No son erratas claras y no los corregiría.

**Dos rarezas del manuscrito**, que OSHB copia tal cual:
- Gn 2:10 `וְנָהָרּ` lleva un punto anómalo. TAHOT y MAM escriben `וְנָהָר`.
- Gn 4:18 `וּמְחִיּיָאֵל` es un nombre con vocalización irregular.

No se tocan en el texto. Solo necesitan una excepción en la transliteración.

### 1.4 Recomendación: OSHB

1. **Licencia limpia** para un repo público y para un sitio que algún día tenga ingresos.
2. **ID estable por palabra**, que es lo que pide tu contrato CT-05.
3. **Es lo que ya usa el prototipo** y encaja con el maqaf como lo definiste en DEC-013.
4. **Sus errores se arreglan** con los parches que ya prevé RD-003. Son ocho en todo el MVP.

**TAHOT queda como control externo:** se descarga para comparar al añadir capítulos y no se sube al repo.

**Lo que pierdes frente a TAHOT:** una morfología más revisada en los sufijos. Al ampliar a otros libros habrá que repetir la comparación.

**Atribución obligatoria** (texto literal de su licencia):
> Original work of the Open Scriptures Hebrew Bible available at https://github.com/openscriptures/morphhb

Hay que añadir el enlace a CC BY 4.0 y avisar de que hiciste cambios, porque habrá parches.

### 1.5 Efecto en los contratos (F1b)

- **El lema de OSHB es un número, no una palabra.** `1254 a` no muestra ברא. Hace falta el léxico hermano, `openscriptures/HebrewLexicon` (CC BY 4.0, misma atribución). Los 355 lemas numéricos de Gn 1–5 tienen su forma ahí. `IdLema` debe ser el código completo con letra, porque 54 de ellos la llevan.
- **Los prefijos** traen una letra (`b`, `c`, `d`, `k`, `l`, `m`, `i`), no un número. **180 segmentos** (sufijos) no traen lema.
- **Etiquetas por traducir al español:** 134 distintas en Gn 1–5.
- **Sin NFC:** cambiaría 819 de las 1.815 palabras. OSHB pide no usarlo.
- **Importa siempre los acentos (teamim), aunque decidas no mostrarlos** (PEND-04). El generador los necesita para saber qué sílaba es tónica.

---

## 2. Transliteración (PEND-02)

Transliterar es escribir el hebreo con letras latinas. Tu diseño ya tiene dos campos, y eso resuelve casi todo el dilema:

- **Transliteración:** exacta. Cada signo hebreo tiene su letra.
- **Guía de lectura (PEND-03):** fácil. Dice cómo suena, más o menos.

### 2.1 Opciones, con los mismos versículos

| Sistema | Gn 1:1 | Gn 1:3 | Gn 2:4, final |
|---|---|---|---|
| **A. SBL académica** | bərēʾšît bārāʾ ʾĕlōhîm ʾēt haššāmayim wəʾēt hāʾāreṣ | wayyōʾmer ʾĕlōhîm yəhî ʾôr wayəhî-ʾôr | ʿăśôt YHWH ʾĕlōhîm ʾereṣ wəšāmāyim |
| **B. SBL general** | bereshit bara elohim et hashamayim veet haarets | vayyomer elohim yehi or vayehi-or | asot YHWH elohim erets veshamayim |
| **C. Solo guía** | be-re-SHIT ba-RÁ e-lo-HIM et ha-sha-MA-yim ve-ET ha-A-rets | va-YÓ-mer e-lo-HIM ye-HÍ or va-ye-HÍ or | — |

Gn 1:2, con maqaf: A `ʿal-pənê təhôm` · B `al-pene tehom`.

| | Gana | Cuesta |
|---|---|---|
| **A** | Es reversible, la usan los comentarios académicos y se genera con reglas. Tus anexos ya están escritos así | Símbolos raros para un lector nuevo |
| **B** | Se lee sin aprender nada | Pierde información (`et` puede ser varias palabras) y sus dígrafos son ingleses: `sh`, `ts`. Repite lo que ya hace la guía |
| **C** | Un campo menos | No permite citar palabras con precisión en las notas |

Miré también **ISO 259**, que recomienda el tipógrafo Javier Bezos en su guía en español. Es tan técnica como A y marca además `b`/`ḇ`, `k`/`ḵ`. No aporta nada que el sitio necesite. La revista *Sefarad* (CSIC) pide a sus autores usar «alguno de los sistemas internacionalmente admitidos», así que no hay una norma española que obligue a otra cosa.

### 2.2 Recomendación: A, con la guía siempre al lado

La guía baja la barrera y la transliteración da la precisión. Si en móvil molesta ver las dos, eso se resuelve en diseño: se muestra la guía y la académica queda en el análisis.

### 2.3 Reglas

| Tema | Qué es | Regla | Ejemplo |
|---|---|---|---|
| **Consonantes** | — | Tabla SBL: ʾ b g d h w z ḥ ṭ y k l m n s ʿ p ṣ q r ś š t | — |
| **Shewa** | Los dos puntos bajo una letra: a veces «e» muy breve, a veces nada | Suena (`ə`) al empezar palabra, bajo consonante doble, tras otro shewa mudo, tras vocal larga, tras el artículo o *wa-* sin dagesh y entre dos letras iguales. Ante un dagesh suave se escribe únicamente al inicio de palabra. En los demás casos no se escribe | `bərēʾšît`; `wayyabdēl` |
| **Shewa compuesto** | Shewa con vocal | `ă`, `ĕ`, `ŏ` | `ʾĕlōhîm` |
| **Dagesh** | El punto dentro de una letra | Si duplica, letra doble. Si solo cambia el sonido, no se marca. Al inicio de palabra no duplica. En ב ג ד כ פ ת tras una consonante con shewa, el dagesh es suave | `haššāmayim`; `lô` (2:18) |
| **Letras vocálicas** | Consonantes que hacen de vocal | Circunflejo: `î ê ô û`. Por convención del proyecto, segol con yod muda se escribe `ê`, igual que tsere con yod muda. La *he* final: `â` tras qamets, `h` tras otra vocal, `āh` si lleva punto | `ʾôr`; `hāyətâ`; `yihyeh` |
| **Álef muda** | Se escribe y no suena | Se conserva | `wayyōʾmer` |
| **Pátaj furtiva** | «a» que se cuela al final | Antes de la consonante | `rûaḥ` |
| **Qamets** | Un mismo signo: «ā» o «o» | `o` en sílaba cerrada sin acento | `kol-`; `ləʾoklâ` (1:29) |
| **Maqaf** | Guion hebreo | Guion | `ʿal-pənê` |
| **Hireq y qibbuts sin letra vocálica** | «i» y «u» | Siempre `i`, `u`. SBL distingue largas y breves, pero el texto no lo indica | `wayəbiʾehā` (2:22) |

La hoja de SBL que pude leer no dice qué hacer con la *he* final tras `e` u `o`. La regla de escribir `h` es mía y es la costumbre habitual.

**Caracteres:** `ə` U+0259, `ʾ` U+02BE, `ʿ` U+02BF. La Source Serif del prototipo los tiene todos. La hoja de SBL usa otra e invertida (U+01DD) que esa fuente **no** tiene.

### 2.4 Nombre divino

El texto hebreo pone a YHWH las vocales de otra palabra, porque la tradición judía lee «Adonay». Una transliteración mecánica daría `yəhwâ`, que no es una pronunciación real.

- **Recomiendo `YHWH`**, sin vocales. Se activa por el lema 3068, no por la forma escrita.
- El manual de SBL admite YHWH o Yahweh y solo pide usar siempre la misma. **Aquí decides tú.**
- La RV1909 dirá «Jehová» en la línea de arriba. Conviene una nota corta en Metodología que explique las dos formas.
- En la guía de lectura propongo «se lee *Adonay* en la tradición judía», no una pronunciación.

### 2.5 Prueba completa en Gn 1:1–5

Escribí un generador de prueba con estas reglas y lo pasé por los 138 versículos.

> **1:1** bərēʾšît bārāʾ ʾĕlōhîm ʾēt haššāmayim wəʾēt hāʾāreṣ
> **1:2** wəhāʾāreṣ hāyətâ tōhû wābōhû wəḥōšek ʿal-pənê təhôm wərûaḥ ʾĕlōhîm məraḥepet ʿal-pənê hammāyim
> **1:3** wayyōʾmer ʾĕlōhîm yəhî ʾôr wayəhî-ʾôr
> **1:4** wayyarʾ ʾĕlōhîm ʾet-hāʾôr kî-ṭôb wayyabdēl ʾĕlōhîm bên hāʾôr ûbên haḥōšek
> **1:5** wayyiqrāʾ ʾĕlōhîm lāʾôr yôm wəlaḥōšek qārāʾ lāylâ wayəhî-ʿereb wayəhî-bōqer yôm ʾeḥād

**Resultado:**
- Coincide con los Anexos A y B de tus requisitos.
- **Qamets:** acertó las 53 veces en que se lee «o». Lo comprobé contra MAM, que usa un signo distinto para ese caso.
- **Vocales:** coincide con la transliteración de STEPBible en 1.802 de 1.815 palabras. Revisé las 13 restantes: cinco son qamets que STEPBible lee mal y las demás son diferencias de convención o rarezas suyas.

### 2.6 Lo que el código no puede decidir solo

| Caso | En Gn 1:1–5 | Cómo se resuelve |
|---|---|---|
| **¿Qamets «ā» u «o»?** | `hāyətâ` (1:2) y `ləʾoklâ` (1:29) se escriben con el mismo patrón | Mirar también la etiqueta: si es verbo en perfecto 3.ª persona, es `ā`. Funciona en todo Gn 1–5 |
| **Qamets en sílaba final** | No aparece. En 4:8, `wayyāqom` | Usar el acento del texto |
| **Shewa tras *û-* inicial** (`ûləyāmîm` o `ûlyāmîm`) | No aparece. 25 formas en Gn 1–5 | Convención. Propongo escribirlo: `ûləyāmîm` |
| **Shewa tras vocal larga** | `hāyətâ` | Convención tradicional: se escribe |
| **Shewa dudoso tras vocal breve** (`bidgat` 1:26, `tadšēʾ` 1:11, `wəḥaytô` 1:24, `ûmēḥelbēhen` 4:4…) | No aparece. 10 formas en Gn 1–5 | Convención: mudo |
| **Sílaba tónica**, para la guía | `lāʾôr` (1:5) | 118 palabras llevan el acento fuera de la sílaba tónica y sin otra marca. Hay que dar por hecha la última sílaba y tener lista de excepciones |
| **Grafías raras del manuscrito** | No aparece. 2:10 y 4:18 | Dos excepciones escritas a mano: `wənāhār` y `ûməḥiyyāʾēl` |

**Conclusión:** es viable generarla por código. Las reglas dudosas son convenciones que se fijan una vez; no hay que revisar cada palabra.

Propuesta para F2: aprobar Gn 1:1–5 como casos dorados, más `ləʾoklâ`, `wayyāqom`, `ûləyāmîm`, `lô` y `yihyeh`.

### 2.7 Qué aporta a la guía de lectura (PEND-03)

- Base: pronunciación israelí moderna, sílabas con guion y tónica en mayúsculas, como en tus anexos.
- STEPBible publica una guía parecida (`be./re.Shit`). Sirve para comparar, no para copiar, porque se equivoca en los qamets «o».
- No bloquea F1b.

---

## 3. Reina-Valera 1909 (PEND-05)

### 3.1 Qué edición digital

| Edición | Licencia declarada | Gn 1–5 |
|---|---|---|
| **eBible.org** (`spaRV1909`) | **Dominio público** | 138 versículos |
| Copia de eBible en `open-bibles` | Dominio público | Mismo texto |
| Copia de eBible en el corpus BibleNLP | Dominio público | Mismo texto |
| Módulo `SpaRV`, en la copia de `scrollmapper` | No la comprobé | Mismo texto |
| Reina Valera Libre | CC0 el repo | Mismo texto, sin las mayúsculas iniciales |

El módulo RV1909 con números de Strong de **CrossWire** queda descartado: su ficha dice «Copyrighted; Permission to distribute granted to CrossWire». No comparé su archivo.

**¿Coincide más de una?** Sí. Las cinco tienen las mismas palabras, tildes y puntuación en los 138 versículos. Solo cambian dos cosas:
- Las palabras iniciales en mayúsculas («EN el principio»).
- Los corchetes que marcan palabras añadidas por los traductores («que [están] debajo»), en 10 versículos.

**Cuidado con esa coincidencia:** es tan exacta que lo más probable es que todas vengan de la misma digitalización. No prueba que el texto sea igual al impreso.

**Para el cotejo con papel (CA-12)** encontré un escaneo de una impresión de **Madrid, 1914**, en Internet Archive: https://archive.org/details/lasantabibliaque00unse. No hice el cotejo; es un paso de antes de publicar.

**Recomiendo eBible.org**, descargada directamente de su sitio y con la huella SHA-256 anotada. No exige atribución. Por RL-001 citaría: «Santa Biblia — Reina Valera 1909. Dominio público. Texto digital de eBible.org».

### 3.2 Ortografía: los mismos versículos

| | Gn 1:1 | Gn 1:3 | Gn 2:4 (inicio) |
|---|---|---|---|
| **A. Tal cual, 1909** | EN el principio **crió** Dios los cielos y la tierra. | Y dijo Dios: Sea la luz: y **fué** la luz. | Estos son los orígenes de los cielos y de la tierra cuando fueron **criados**… |
| **B. Ortografía actual, estricta** | En el principio **crio** Dios los cielos y la tierra. | Y dijo Dios: Sea la luz: y **fue** la luz. | …cuando fueron **criados**… |
| **C. Ortografía actual y «crear»** | En el principio **creó** Dios los cielos y la tierra. | Y dijo Dios: Sea la luz: y **fue** la luz. | …cuando fueron **creados**… |
| **D. Edición Sonido de Vida** | En el principio creó Dios los cielos y la tierra. | Y dijo Dios: Sea la luz**;** y fue la luz. | …cuando fueron creados… |

- **A** es la más fiel y la más incómoda: dos de cada tres versículos tienen alguna grafía antigua.
- **B** existe ya hecha: `RomuloCSR/reina-valera-1909-ortografia-actualizada`, CC0. Publica sus reglas y pruebas. También cambia nombres propios.
- **D** (CC BY 4.0) **cambia palabras**, no solo ortografía: «simiente» pasa a «semilla» y «lumbreras» a «luces». No cumple tu regla. La descarto.

### 3.3 El caso «crió»: esta es decisión tuya

«Crió» no es una errata ni una tilde vieja de «creó». Es el verbo **criar**, que antes también significaba crear. Los dos vienen del mismo verbo latino, *creāre*.

| Opción | A favor | En contra |
|---|---|---|
| **crió** | Es lo que imprimieron en 1909 | Queda suelto si todo lo demás se moderniza |
| **crio** | Es lo correcto según la RAE. Su diccionario trae el ejemplo «Dios crio el mundo» | Hoy se entiende «lo alimentó» o parece un error |
| **creó** | Se entiende a la primera y coincide con la glosa del interlineal | Cambia el verbo en 10 lugares: 1:1, 1:21, 1:27 (tres veces), 2:3, 2:4, 5:1 y 5:2 (dos veces) |

**Recomiendo «creó»** como única excepción de palabra, declarada en Metodología y con una nota en 1:1: «La edición de 1909 dice *crió*». Es el primer versículo del sitio y el verbo que más vas a comentar. Si prefieres no tocar ninguna palabra, la opción coherente es **«crio»**, con la misma nota.

### 3.4 Lista completa de cambios en Gn 1–5

**Ortografía pura: 159 cambios en 95 de los 138 versículos,** contando las 10 formas de «criar».

| Antes | Ahora | Veces |
|---|---|---|
| á | a | 84 |
| fué | fue | 23 |
| é (conjunción) | e | 10 |
| vió | vio | 8 |
| dió | dio | 2 |
| crió / criado / criados | según 3.3 | 7 + 1 + 2 |
| santificólo, escondióse, vistiólos, sacólo, ensañóse, respondióle, haréle, escondíme | santificolo, escondiose, vistiolos, sacolo, ensañose, respondiole, harele, escondime | 1 cada una |
| éste, ésta | este, esta | 5 |
| sustituído | sustituido | 1 |
| oid | oíd | 1 |
| aun (2:5, «todavía») | aún | 1 |
| Eufrates | Éufrates | 1 |
| EN, FUERON, EMPERO, CONOCIÓ, ESTE | En, fueron, Empero, conoció, Este | 5 |

«Aun» necesita ojo humano: solo lleva tilde cuando significa «todavía».

**No se tocan** (son palabras, no ortografía): simiente, haz, henchid, empero, mas, señoree, «la mar». Tampoco la puntuación.

**Nombres propios:** Adam (14), Lamech (10), Henoch (9), Seth (7), Mathusalam (5), Châm, Japhet, Havilah, Hiddekel… **Recomiendo dejarlos como en 1909** en el versículo y usar la forma actual en tus comentarios. Cambiar «Adam» por «Adán» también cambia cómo suena, y obliga a decidir nombre por nombre en toda la Biblia. Es gusto: si te chirría «Adam», se puede hacer con una lista cerrada.

### 3.5 Cómo guardarlo

1. **El original de eBible** entra al repo sin tocar, con su SHA-256.
2. **Una lista cerrada** de cambios (`antes → ahora`), escrita a mano y revisada por ti.
3. **El texto que se muestra** lo genera el código. Si una palabra con ortografía antigua no está en la lista, la compilación falla.
4. **Nombre visible:** «Reina-Valera 1909, ortografía actualizada». No solo «Reina-Valera 1909».

Así puedes volver a «crió» cambiando una línea. En CT-04, `politicaOrtografica` apunta a esa lista.

### 3.6 Recuento de versículos de los 66 libros (Q-06)

**Sí, la edición lo puede dar,** con dos advertencias:

- La copia en formato USFX trae 66 libros, 1.189 capítulos y 31.087 versículos, sin saltos de numeración. Los capítulos por libro coinciden con tu `libros.json`.
- **No uses el formato VPL:** rellena con 18 versículos vacíos para imitar la numeración inglesa.
- **Job necesita revisión antes de usarse.** En esta digitalización, Job 39:30 contiene varios versículos pegados. Conviene cotejar Job 35 y 38 a 41, 2 Samuel 20 y Hechos 19, donde las copias no coinciden en el número de versículos.

Para Gn 1–5 no afecta: 31, 25, 24, 26 y 32.

---

## 4. Qué no pude comprobar

- **El texto contra una edición impresa.** Encontré el escaneo de 1914, pero no lo cotejé.
- **La descarga directa desde eBible.org.** Mi entorno no la permite. Leí su página de licencia y usé copias públicas de su archivo.
- **El manual de SBL completo.** Leí una hoja de la Universidad de Uppsala que reproduce sus tablas y una página oficial sobre el nombre divino.
- **Los cambios del Códice posteriores a WLC 4.20.** OSHB usa esa versión, de 2016; tanach.us va por la UXLC 2.6.
- **Todos los juicios gramaticales por un hebraísta.** Los ocho errores de OSHB son claros por contexto. Lo demás es comparación entre fuentes.
- **Las licencias** son lo que declara cada fuente, no asesoría legal.

## 5. Si las apruebas

1. Tres filas nuevas en `registro.md` y cierre de PEND-01, 02 y 05 en los requisitos.
2. Se congela CT-04 y CT-05 (F1b): OSHB, `IdLema` con letra, ocho parches y política de ortografía.
3. F2 con Gn 1:1–5: importadores, transliteración con casos dorados y lista de ortografía.

## 6. Versiones y fuentes

| Recurso | Versión usada | Enlace |
|---|---|---|
| OSHB | commit `db6c5c9`, 14-nov-2026 | https://github.com/openscriptures/morphhb |
| HebrewLexicon | `21c9add`, 2-sep-2019 | https://github.com/openscriptures/HebrewLexicon |
| STEPBible TAHOT | `5de0a47`, 2-nov-2026 | https://github.com/STEPBible/STEPBible-Data |
| MACULA Hebrew | `47db250`, 24-abr-2026 | https://github.com/Clear-Bible/macula-hebrew |
| BHSA | `f69b43c`, 25-nov-2026 | https://github.com/ETCBC/bhsa |
| MAM | incluida en OSHB, 3-nov-2026 | https://github.com/bdenckla/MAM-basics |
| UXLC, licencia | página web | https://tanach.us/License.html |
| RV1909, eBible | licencia y ficha | https://ebible.org/spaRV1909/copyright.htm |
| RV1909, copia USFX | `3c3298f`, 27-nov-2026 | https://github.com/seven1m/open-bibles |
| RV1909, corpus BibleNLP | `2bde52b`, 13-nov-2026 | https://github.com/BibleNLP/ebible |
| RV1909, módulo `SpaRV` | `59b18c5`, 24-oct-2026 | https://github.com/scrollmapper/bible_databases |
| RV1909, licencia de CrossWire | ficha del módulo | http://www.crosswire.org/ftpmirror/pub/sword/raw/mods.d/sparv1909.conf |
| Reina Valera Libre | `cb7368a`, 24-ene-2026 | https://github.com/biblia-del-pueblo/ReinaValeraLibre |
| Ortografía actualizada (CC0) | `9d71ea1`, 9-dic-2026 | https://github.com/RomuloCSR/reina-valera-1909-ortografia-actualizada |
| Sonido de Vida (CC BY 4.0) | `f53cb61`, 21-dic-2026 | https://github.com/sonidodevida/reina-valera-1909 |
| Tablas SBL | hoja de Uppsala | https://www.uu.se/download/18.5bbc4a9418f774ee94a32a04/1716369935454/c_821854-l_3-k_transliterations-hebrew-and-greek-ur-sbl-handbook-of-style-of-style.pdf |
| SBL, nombre divino | página oficial | https://sblhs2.com/2016/07/28/divine-figures/ |
| ISO 259 en español | J. Bezos, 2005 | http://www.texnia.com/archive/TransHebreo.pdf |
| *Sefarad*, normas | CSIC | https://sefarad.revistas.csic.es/index.php/sefarad/article/download/1066/1237/1735 |
| RAE, «criar» y tildes | DLE y Ortografía | https://dle.rae.es/criar · https://www.rae.es/ortograf%C3%ADa/palabras-con-diptongo |

SHA-256 de los archivos comparados:
- `wlc/Gen.xml` de OSHB: `0526e5c9a5fb4d907847645f954ed3d1268fa69decbd872056cedd2668d86449`
- `spa-rv1909.usfx.xml`: `b59592def67de45f223da447ea376627e586c6568531171019084117df503151`

## Correcciones (2026-12-27)

- §1.2: Gn 4:13 también difiere en codificación. OSHB usa U+05BA (jólam jaser para vav) y TAHOT usa U+05B9. Es la misma vocal.
- Los ejemplos hebreos son ilustrativos y pueden tener las marcas en otro orden. La fuente para las fixtures es [`wlc/Gen.xml` en el commit fijado](https://github.com/openscriptures/morphhb/blob/db6c5c9b46b8f39346f10915ddb1a70dcd429901/wlc/Gen.xml). En F2, la transliteración tratará U+05BA y U+05B9 como la misma vocal. Tras vav, U+05BA indica que la vav es consonante.
