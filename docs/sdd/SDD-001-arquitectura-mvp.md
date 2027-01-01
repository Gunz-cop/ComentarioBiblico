# SDD-001 — Arquitectura del MVP y plan de fases F0–F6

| Campo | Valor |
|---|---|
| Issue | [#6](https://github.com/Gunz-cop/ComentarioBiblico/issues/6) |
| Estado | **Aprobada por el propietario el 2026-12-27**. Autoriza F0 y F1a. El despliegue requiere autorización aparte. |
| Alcance | MVP Génesis 1–5, 138 versículos (DEC-001). No amplía alcance. |
| Base | `main` en `676ec3a` (tras fusionar PR #5) |
| Autor | Claude Code · 2026-10-13 |
| Investigaciones relacionadas | INV-001 [#7](https://github.com/Gunz-cop/ComentarioBiblico/issues/7) · UX-001 [#8](https://github.com/Gunz-cop/ComentarioBiblico/issues/8) / PR [#10](https://github.com/Gunz-cop/ComentarioBiblico/pull/10) · INFRA-001 [#9](https://github.com/Gunz-cop/ComentarioBiblico/issues/9) |

> **Jerarquía.** Esta SDD está subordinada a las decisiones del propietario, a `docs/decisiones/registro.md` y a `docs/requisitos.md` (AGENTS.md §2). No modifica requisitos. Donde los requisitos dejan un hueco o admiten dos lecturas, la SDD lo marca como **[Q-nn]** (pregunta al propietario) hasta que el propietario lo resuelve.
>
> **Investigaciones abiertas.** Esta SDD **no anticipa** los resultados de #7, #8 ni #9. Define contratos que funcionan con cualquier resultado razonable de esas investigaciones, y marca con **⟂ INV-001**, **⟂ UX-001** o **⟂ INFRA-001** cada punto que queda abierto hasta su resolución.

---

## 0. Resumen

- **Producto:** sitio Astro estático (DEC-011) con contenido versionado en Git, validación tipada y cero JavaScript obligatorio.
- **Arquitectura en capas:** canon → textos → original → léxico → comentario → fuentes → referencias → presentación (requisitos §7.1). Cada capa tiene un esquema Zod versionado y un directorio propio.
- **Una sola función decide qué pieza editorial se publica** (`esPublicable`): comentarios, glosas, léxico y textos de portada, testamento, libro y páginas institucionales, entre otras piezas. La consumen el HTML, las rutas, el sitemap, el JSON-LD y `llms.txt`. En producción se omite el interlineal entero si alguna glosa del versículo falta o está sin aprobar (§3.7).
- **Un solo artefacto `dist/`** se construye una vez, se prueba, se despliega y se entrega a SDI.
- **Siete fases (F0–F6).** F0 y F1a no dependen de ninguna investigación abierta y pueden empezar en cuanto se apruebe esta SDD. F1b y F2 esperan a INV-001; F3 se divide en contratos (F3a) y presentación (F3b); F5 espera a INFRA-001 y a la autorización de recursos en Cloudflare.
- **Paralelismo:** carriles con propiedad de directorios explícita, y contratos que se congelan antes de que dependan de ellos otros carriles (§9).

---

## 1. Insumos y trazabilidad

| Fuente | Qué aporta a esta SDD |
|---|---|
| `AGENTS.md` | Flujo SDD → auditoría → aprobación → implementación; reglas de ingeniería y editoriales |
| `docs/requisitos.md` (v0.1) | Base oficial (Q-01). RF/RNF/RE/RL/RD, PEND-01…10, CA-01…15 |
| `docs/decisiones/registro.md` | DEC-001…012; PROP-002 y PROP-004 siguen como propuestas |
| DEC-018 y DEC-019 | Diseño de UX-002, artículos independientes y rutas del silo (F3a y F3b) |
| DEC-013 ([PR #13](https://github.com/Gunz-cop/ComentarioBiblico/pull/13)) | Palabra como unidad de análisis; token gráfico con maqaf; conservación de la segmentación del corpus (CT-05) |
| ADR-001 (#2) | Stack aprobado; vistas previas no indexables; estado SDI en rama dedicada; ruta de datos reservada para después del MVP (Q-08) |
| Repositorio [Gunz-cop/SDI](https://github.com/Gunz-cop/SDI) | Contrato de `sdi-cli@0.1.0`: `output: "static"`, mismo `dist/`, `baseline --confirm`, `run`, persistencia de `.sdi/state.json`, entrypoint directo |
| `docs/arquitectura-y-referencias.md` | Notas no vinculantes |

### 1.1 Versiones verificadas (npm, 2026-10-13)

| Paquete | Versión actual | Uso propuesto | Nota |
|---|---|---|---|
| `astro` | 7.3.8 (`latest`) | `~7.3` fijado por lockfile | La 7.4 está en beta: no usarla |
| `typescript` | 7.0.2 (`latest`) / 6.0.3 | **6.0.x** | `@astrojs/check` 0.9.10 declara `typescript: ^5 \|\| ^6` |
| `@astrojs/check` | 0.9.10 | `astro check` en CI | |
| `zod` | 4.6.7 | Vía `astro/zod` (sin dependencia directa) | Evita dos copias de Zod |
| `tailwindcss`, `@tailwindcss/vite` | 4.3.3 | Disponible si hace falta (DEC-011), sin instalar | |
| `@astrojs/sitemap` | 3.7.4 | Sitemap filtrado | Genera `sitemap-0.xml`, el nombre que espera SDI |
| `vitest` | 5.0.4 | Pruebas unitarias y de integración | |
| `@playwright/test` / `@axe-core/playwright` | 1.64.0 / 4.13.0 | E2E, JS desactivado, axe | |
| `wrangler` | 4.177.0 | Static Assets local y despliegue (F5) | Fijada en F5a |
| `sdi-cli` | 0.1.0 | Paso posterior al despliegue (F5) | Entrypoint `node node_modules/sdi-cli/dist/cli.js` |
| Node | 24 LTS | `.nvmrc` + `engines` | Astro exige `>=22.12` |

**Regla:** en F0 se fijan las versiones exactas en `package-lock.json`. Cada cambio de versión mayor va en su propio PR (política de ADR-001). Esta tabla es evidencia de factibilidad, no una orden de fijar esos parches.

---

## 2. Arquitectura

### 2.1 Vista general

```
           data/ (importado, editorial)          content/ (editorial)
                   │                                    │
                   ▼                                    ▼
      scripts/importar (offline, determinista) ─► data/**/normalizado
                   │
                   ▼
    src/content.config.ts  (Content Layer: file()/glob() + esquemas Zod)
                   │
                   ▼
    src/dominio/  ── osis · canon · publicacion (esPublicable) · derivacion
                   │       (morfología→es, transliteración, guía)
                   ▼
    src/validacion/  (integridad referencial, RE-011, RE-030, RE-051/052)
                   │
       ┌───────────┼────────────────┐
       ▼           ▼                ▼
   páginas HTML  JSON-LD      sitemap · llms.txt
   (src/pages)                · robots · build.json
                   │
                   ▼
                 dist/  ──►  pruebas sobre dist  ──►  despliegue  ──►  SDI
```

### 2.2 Principios técnicos de esta SDD

1. **Derivar, no duplicar.** Lo derivado (morfología en español, transliteración, guía de lectura, referencias inversas) se calcula al compilar y nunca se guarda a mano (requisitos §6.2, RD-014).
2. **El build es determinista.** No hay fechas de compilación, aleatoriedad ni orden dependiente del sistema de archivos en el HTML. SDI compara huellas: un HTML no determinista provoca notificaciones falsas.
3. **Un único punto de decisión de publicación.** `esPublicable(entrada, modo)` en `src/dominio/publicacion.ts`. Ninguna página, endpoint o integración filtra por su cuenta.
4. **La compilación falla ante cualquier dato inválido** (RD-013, RF-042, RE-011). Las advertencias no bastan para reglas DEBE.
5. **Sin dependencias por anticipación.** Cada dependencia nueva se justifica en el PR que la introduce (AGENTS.md §8).

### 2.3 Estructura del repositorio (contrato CT-02)

```
/
├── astro.config.ts           # output: "static", trailingSlash: "always", site por entorno
├── package.json · package-lock.json · .nvmrc · tsconfig.json (strict)
├── wrangler.jsonc            # F5a
├── sdi.config.mjs            # F5a
├── data/                     # RNF-040: datos
│   ├── canon/                # libros.json (66 libros), versificacion/ ⟂ INV-001 (Q-06)
│   ├── ediciones/<id>/       # meta.json + texto normalizado por libro ⟂ INV-001 (PEND-05)
│   ├── original/<corpus>/    # origen/ (intacto, RD-003) · parches/ · normalizado/  ⟂ INV-001
│   ├── morfologia/<sistema>/ # tabla etiqueta→español (RF-042) ⟂ INV-001
│   ├── lexico/               # glosas por lema y sentido (RD-020)
│   ├── fuentes/              # registro de fuentes (RD-021, RE-021)
│   └── referencias/          # referencias cruzadas directas (RD-014)
├── content/                  # RNF-040: contenido editorial
│   ├── fichas/               # una ficha editorial por página del silo (CT-10)
│   └── comentarios/genesis/  # libro · capitulos · pericopas · versiculos
├── scripts/                  # importar/, verificar/ (Node, sin red en CI salvo indicación)
├── src/
│   ├── contratos/            # esquemas Zod y tipos exportados (CT-03…CT-09)
│   ├── dominio/              # osis, canon, publicacion, derivacion/, referencias
│   ├── validacion/           # reglas de integridad y editoriales
│   ├── content.config.ts
│   ├── pages/ · layouts/ · components/   # F3b
│   └── styles/               # CSS nativo de UX-002
├── public/                   # fuentes tipográficas, robots, clave IndexNow (F5)
├── tests/
│   ├── unit/ · integracion/ · dist/ · e2e/
│   └── fixtures/             # Anexos A y B como fixtures de prueba, nunca contenido publicable
└── docs/sdd/
```

**Separación (RNF-040):** `data/` (importado y léxico), `content/` (redacción editorial) y `src/` (código y presentación) no se mezclan. Las fixtures de prueba viven en `tests/fixtures/` y el build de producción no las carga.

### 2.4 Modos de compilación (contrato CT-14)

| Variable | Valores | Efecto |
|---|---|---|
| `SITIO_MODO` | `produccion` (por defecto) · `preview` · `test` | Decide qué estados se renderizan, la indexabilidad y el sitemap |
| `SITIO_URL` | https://versiculointerlineal.com en producción ([DEC-020](../decisiones/registro.md#dec-020)) | `site` de Astro, canónicas y `siteUrl` de SDI. La compilación de producción rechaza otra dirección. CI (`test`) y `preview` usan `https://example.invalid` |

| Comportamiento | `produccion` | `preview` | `test` |
|---|---|---|---|
| Estados renderizados | `publicado`; glosas revisadas según §3.7 | `publicado` + `aprobado` + `borrador`, con banda visible «No publicado» y acceso restringido (Q-02) | todo el contenido del repositorio |
| `<meta name="robots" content="noindex">` y `X-Robots-Tag` | **prohibido** (prueba CI) | obligatorio | n/a |
| Sitemap y `llms.txt` | sí | no | sí |
| SDI | sí (F5) | **nunca** | nunca |

---

## 3. Contratos compartidos

Los contratos son los puntos de encuentro entre carriles (§9). Cada uno tiene un **propietario de carril**, un archivo fuente de verdad y un criterio de congelación. Un contrato congelado solo cambia mediante un PR propio etiquetado `contrato`, que incrementa `versionEsquema` cuando el cambio no es compatible.

| ID | Contrato | Fuente de verdad | Carril dueño | Se congela en | Abierto por |
|---|---|---|---|---|---|
| CT-01 | Identificadores OSIS y rangos | `src/dominio/osis.ts` | B | F1a | — |
| CT-02 | Estructura del repositorio | §2.3 | A | F0 | — |
| CT-03 | Canon (66 libros, slugs) | `src/contratos/canon.ts` + `data/canon/` | B | F1a (contrato) / F2 (recuentos de la edición) | ⟂ INV-001 solo para los recuentos reales |
| CT-04 | Edición y texto bíblico | `src/contratos/texto.ts` | B | F1b | ⟂ INV-001 (PEND-05) |
| CT-05 | Interlineal: palabra y segmento | `src/contratos/interlineal.ts` | B | F1b | ⟂ INV-001 (PEND-01, -02) |
| CT-06 | Comentario y afirmaciones | `src/contratos/comentario.ts` | B | F1a | — |
| CT-07 | Fuentes, léxico y referencias cruzadas | `src/contratos/{fuentes,lexico,referencias}.ts` | B | F1a | — |
| CT-08 | Estados editoriales y `esPublicable` | `src/dominio/publicacion.ts` | B | F1a | — |
| CT-09 | Huella de revisión (RE-051/052) | `src/dominio/huella.ts` | B | F1a | — |
| CT-10 | Rutas y slugs | §3.10 | D | F1a (tabla) / F3a (rutas) / F3b (páginas) | — |
| CT-11 | Ruta reservada `/datos/v1/` | — | — | Fuera del MVP | Q-08 |
| CT-12 | JSON-LD | `src/contratos/jsonld.ts` | E | F4 | — |
| CT-13 | `llms.txt`, índice y Markdown | §3.13 | E | F4 | — |
| CT-14 | Modos de compilación | §2.4 | A | F0 | — |
| CT-15 | Artefacto y manifiesto de build | §3.14 | A | F0 | — |
| CT-16 | Nombres de checks de CI | §6.2 | A | F0 | — |
| CT-17 | Integración SDI y rama de estado | §7.3 | F | F5 | ⟂ INFRA-001 |

### 3.1 CT-01 — OSIS

- Formatos admitidos: `Libro`, `Libro.C`, `Libro.C.V` y rangos `A-B` del mismo nivel (`Gen.1.1-Gen.2.3`). Los rangos que cruzan libros quedan fuera del MVP.
- API: `parsearOsis`, `formatearOsis`, `compararOsis`, `expandirRango(rango, canon)`, `contiene(rango, ref)`, `aSlug(ref, canon)` y `aUrl(ref, canon, publicados)`.
- La API valida contra el canon: un libro desconocido o un versículo fuera de rango es un error de compilación (RD-013).
- Pruebas: tabla dorada con casos límite (`Gen.1.31`, `Gen.2.4` en ambas mitades de un rango, `Gen.5.32`).

### 3.2 CT-03 — Canon

- `libros.json`: los 66 libros con `osis`, `slug` (RF-010), `nombre`, `nombreOriginal`, `testamento`, `seccion`, `orden` y `capitulos`. RD-016 exige los 66 desde el MVP.
- `data/canon/versificacion/mvp.json` contiene los recuentos por capítulo de la RV1909 en USFX (Q-06). F2a los genera para los 66 libros y comprueba que sumen 1.189 capítulos y 31.087 versículos. Los capítulos por libro deben coincidir con `libros.json`. Génesis 1–5 tiene 31, 25, 24, 26 y 32 versículos por capítulo.
- Pendiente de cotejo: Job 35 y 38–41, 2 Samuel 20 y Hechos 19. Los recuentos reproducen el USFX en esos capítulos.
- `deuterocanonico: false` previsto en el esquema, para no cambiar URLs al añadirlos (RD-016).

### 3.3 CT-04 — Edición y texto

```ts
Edicion = {
  id: string
  nombre: string
  esquemaVersificacion: string
  procedencia: Procedencia
  politicaOrtografica: CambioTexto[]
  politicaNormalizacion: string
  cotejo?: { referencia: string; fecha: string; alcance: string }
}
VersiculoTexto = { osis: OsisVersiculo; textoOriginal: string }
CambioTexto = { antes: string; despues: string; tipo: "ortografia" | "palabra"; versiculos?: OsisVersiculo[] }
Procedencia = { nombre, version, url, licencia, fechaObtencion, atribucion, sha256?, copia?, cambios? }
```

- [DEC-017](../decisiones/registro.md#dec-017) fija la edición de eBible.org y el nombre visible «Reina-Valera 1909, ortografía actualizada». Se guarda el original intacto. El texto visible se deriva por coincidencias de palabras completas en una lista cerrada de cambios, aplicada al texto original en una sola pasada. Los cambios contextuales declaran los versículos de aplicación. En Gn 2:5, «aun» pasa a «aún».
- F2a importa los 138 versículos de Génesis 1–5 de la copia USFX de eBible en `seven1m/open-bibles`, commit `3c3298f0e12b14f279c3080851e07745d8403d0a`. Se verifica el SHA-256 del XML antes de importarlo. El texto conserva la puntuación literal y el contenido de las etiquetas de palabra y de añadido (`w`, `add`).
- La lista de INV-001 §3.4 produce 159 cambios en 95 versículos. Incluye diez formas de «criar» que pasan a «crear» en contextos de creación. Gn 1:1 lleva una nota sobre la lectura original «crió» al presentar el texto. Se conservan los nombres propios de 1909, con la tilde de «Éufrates» prevista en la lista.
- Cada edición cubre el conjunto de versículos que declara. El recuento se contrasta con el canon al incorporar la edición completa (CA-01). Cambiar la edición por defecto requiere añadirla y actualizar `edicionPorDefecto` (RL-006).

### 3.4 CT-05 — Interlineal

[DEC-015](../decisiones/registro.md#dec-015) fija OSHB. DEC-013 distingue la palabra analizable, el token gráfico y el segmento morfológico.

```ts
Palabra = {
  id: string
  idOrigen: string
  osis: OsisVersiculo
  posicion: number
  superficie: string
  enlaceSiguiente: "espacio" | "maqaf" | "ninguno"
  signos: ("׀" | "׃" | "פ" | "ס")[]
  segmentos: Segmento[]
}
Segmento = {
  procedencia: { idPalabra: string; indice: number }
  superficie: string
  etiqueta: { sistema: "oshb"; valor: string }
  origen: { superficie: "importado"; lema?: "importado"; etiqueta: "importado"; codigoPrefijo?: "importado" }
} & ({ clase: "base"; lema: LemaImportado } |
     { clase: "prefijo"; codigoPrefijo: string } |
     { clase: "sufijo"; lema?: LemaImportado })
```

- El ID interno deriva de OSIS y posición. La procedencia de cada segmento lleva el ID de origen de la palabra y el índice del segmento OSHB a partir de cero. Se admiten palabras sin base y sufijos sin lema. `LemaImportado` conserva el código OSHB entero, incluida su letra (por ejemplo, `1254 a`) y el `+` final que señala la continuación de un nombre (por ejemplo, `8423+`). La clave `IdLema` del léxico se obtiene quitando únicamente ese `+` final. Los códigos de prefijos se conservan como datos importados y quedan fuera del léxico.
- `signos` guarda paseq (U+05C0), sof pasuq (U+05C3), pe (פ) y samekh (ס) en el orden de origen y es `[]` en su ausencia. Los tokens gráficos incluyen paseq y sof pasuq. Pe y samekh se reservan para delimitar párrafos. El maqaf se representa con `enlaceSiguiente`; permite derivar el token gráfico y conservar el signo visible. Se guardan las marcas y los teamim en el orden de origen, sin NFC. DEC-018 cierra PEND-04 y oculta los teamim en la presentación.
- El sistema de etiquetas es OSHB y conserva la distinción entre mayúsculas y minúsculas, incluidos los códigos verbales N, P y H. La tabla de análisis en español se incorpora en F2. La transliteración SBL académica usa YHWH ([DEC-016](../decisiones/registro.md#dec-016)); su generador se incorpora en F2. La guía de lectura se deriva por separado y depende de PEND-03.
- Si hay interlineales, se exige `data/original/oshb/meta.json` con `Procedencia`. Registra el commit, el SHA-256 de `wlc/Gen.xml`, la atribución de OSHB, CC BY 4.0 para lemas y morfología, dominio público para el texto WLC y la declaración de cambios. Se comprueba la huella antes de leer los datos.
- Se persiste un interlineal por versículo de Gn 1:1–5:32 (138). El importador lee, valida y persiste las 1.815 palabras de Gn 1–5 y omite las notas `note`. Para las diferencias de codificación u orden frente a los ejemplos de INV-001 mandan los bytes de OSHB. En Gn 4:13, conserva U+05BA. En Gn 2:10 y 4:18 se preservan las grafías del manuscrito transmitidas por OSHB.
- Parches RD-003 en `data/original/<corpus>/parches/*.yaml` con `{ idOrigen, campo, valorAnterior, valorNuevo, motivo, fuente }`. Se permite la ruta `segmentos.<índice>.etiqueta.valor`, con índice decimal a partir de cero. La importación falla ante un valor anterior distinto, una palabra o segmento ausente, o un destino repetido. F2a aplica los ocho parches de INV-001 §1.3 al segundo segmento en memoria.

### 3.5 CT-06 — Comentario y afirmaciones

Requisitos: RD-010…012, RE-010…013, RE-030, RE-032. Los comentarios se escriben en **YAML estructurado** (Q-04) para validar cada afirmación con Zod. El corte Gn 1:1–5 prueba el formato con un comentario real.

```yaml
# content/comentarios/genesis/1/versiculos/1.yaml
tipo: versiculo            # libro | capitulo | pericopa | versiculo  (RD-011)
ancla: Gen.1.1             # rango OSIS
estado: borrador           # CT-08
asistidoPorIA: true        # RE-032
revisadoPor: null
fechaRevision: null
huellaRevisada: null       # CT-09
versionEsquema: 1
fuentes: [bdb, gesenius-gkc]          # RD-012: unión calculada y verificada
secciones:
  explicacion:
    - texto: "…"           # sintaxis en línea restringida (abajo)
      tipo: literaria      # linguistica | historica | literaria | interpretativa (RE-010)
      refs: [Gen.1.1, Gen.2.1]
  preguntas:
    - subtitulo: "¿Por qué se dice…?"
      texto: "…"
      tipo: linguistica
      fuentes: [{ id: bdb, localizador: "s.v. ברא" }]
  palabras:
    - idOrigen: "01xeN"
      afirmaciones:
        - subtitulo: "…"
          texto: "…"
          tipo: literaria
          refs: [Gen.1.1]
  notasLinguisticas:
    - texto: "En Qal, [[tr:bārāʾ]] …"
      tipo: linguistica
      fuentes: [{ id: bdb, localizador: "s.v. ברא" }]   # RE-022
  otrasLecturas:
    - texto: "…"
      tipo: interpretativa
      atribucion: "la tradición rabínica (Rashi)"      # RE-013
      fuentes: [{ id: rashi-gen }]
```

- F3a amplía v1 con campos opcionales. Cada entrada de `palabras` enlaza por `idOrigen` a OSHB dentro del pasaje y lleva una o más afirmaciones. `sucesos` y `profecia` son listas de afirmaciones como `contexto`. Cada afirmación admite `subtitulo` para organizar hasta 6.000 palabras. Texto y subtítulo pasan por el mismo analizador. Las fuentes anidadas forman parte de la unión de RD-012.
- En F3c, `secciones.preguntas` es una lista opcional de afirmaciones de CT-06. En cada entrada, `subtitulo` es la pregunta obligatoria y `texto` es la respuesta. La respuesta cumple RE-011 según su tipo y sus fuentes cuentan para RD-012. Solo el subtítulo de esta sección queda exento de RE-013. Se mantienen las comprobaciones de marcas, referencias OSIS e incrustación en ambos campos.
- **Por qué tu Biblia dice eso** (DEC-023). `secciones.traducciones` es opcional y lleva una sola entrada, con la misma forma que `palabras` para que el resto del código recorra sus afirmaciones igual:

  ```yaml
  traducciones:
    - idOrigen: "01fsu"            # palabra hebrea del pasaje
      versiones:                   # dos o más, cada expresión una vez
        - expresion: "expansión"   # hasta 6 palabras, nunca el versículo
          biblias: [{ id: rv1909, localizador: "Génesis 1:6" }]
        - expresion: "bóveda"
          biblias: [{ id: dhh-1996, localizador: "Génesis 1:6" }]
      afirmaciones: [{ … }]        # qué dice el hebreo que explica la diferencia
  ```

  Cada Biblia es una fuente `edicion-del-texto` con `nombreCorto`. La página muestra ese nombre con el año del registro y ordena las versiones por año, para no sugerir cuál traduce mejor. Las Biblias cuentan para RD-012 y RE-021, y su llamada va antes que las de la explicación.
- **Quién lo lee cómo** (DEC-023). El cuadro no tiene datos propios. Cada entrada de `otrasLecturas` admite `pregunta` y `autores`. `src/dominio/cuadro.ts` reúne las lecturas por pregunta, las numera y toma la tradición de cada autor de la [tabla de presentaciones](../../.agents/skills/references/presentaciones.md), que es su única fuente. «Otras lecturas» usa la misma pregunta y el mismo número, y cada fila del cuadro enlaza a su texto.
  - `autores` nombra solo a quienes siguen esa lectura, tal como figuran en la tabla y en `atribucion`. Quien objeta queda en `atribucion`.
  - Una lectura con `pregunta` y sin `autores` se lee bajo su pregunta, sin número y fuera del cuadro. Una lectura sin `pregunta` conserva el formato anterior.
  - Una pregunta necesita dos lecturas con autores, escritas seguidas. Solo se admite en versículos y pasajes.
  - Un autor de «Pendientes de aprobación» o sin tradición decidida impide aprobar la pieza. En borrador figura como «Por decidir».
- **Sintaxis en línea restringida**, con analizador propio y probado, sin HTML crudo: `*cursiva*`, `[[he:…]]` (→ `<span lang="he" dir="rtl">`, RNF-001), `[[tr:…]]` (→ `lang="he-Latn"`) y `[[ref:Gen.1.1]]` (→ enlace según RF-014 si hay destino en el sitio, o texto sin enlace según Q-05). Cualquier otro marcado es un error. Así se evita la inyección de HTML y se cumple RNF-001 de forma verificable.
- **Validaciones (todas bloqueantes):**
  - RE-011: `linguistica`, `historica` e `interpretativa` sin `fuentes` → error. `literaria` exige `refs` o `fuentes`.
  - RE-013: `interpretativa` exige `atribucion`, y una lista de fórmulas prohibidas («algunos dicen», «se dice», «hay quienes»…) hace fallar la validación. La lista es configurable.
  - RD-010: heurística de incrustación. Se comprueba que el `texto` no contenga una secuencia de ≥ N palabras consecutivas del versículo de la edición (N propuesto: 8). Es una heurística: un falso positivo se resuelve ajustando el texto, no desactivando la regla.
  - RE-021: todo `id` de fuente existe en el registro.
  - RE-030 (1–2): `esSustancial(c)` = `explicacion` propia no vacía ∧ (`notasLinguisticas` ≥ 1 ∨ una afirmación de contexto específica). Para la ruta propia, `esPublicable` aplica el estado editorial según el modo (§3.7). El punto 4 es revisión humana.

### 3.6 CT-07 — Fuentes, léxico y referencias cruzadas

- **Fuente:** `{ id, tipo (RD-021), autor, titulo, edicion, anio, editorial?, nombreCorto?, url?, licencia?, verificadaPor, fechaVerificacion }`. RE-021: `verificadaPor` es obligatorio para que una fuente pueda citarse en contenido `aprobado` o `publicado`.
- Al recorrer las afirmaciones visibles en orden de lectura, la primera cita de cada obra determina su número. La bibliografía agrupa las llamadas por obra y localizador en orden de aparición, con un grupo para las que carecen de localizador. Cada llamada mantiene su enlace de regreso. En OSHB y su léxico el hash de la revisión se conserva en `edicion` y en el enlace al original, pero se omite del texto visible.
- **Léxico (RD-020):** `{ lema: IdLema, forma, sentidos: [{ id, glosa, notas?, fuentes }], estado }`. El `IdLema` depende del corpus ⟂ INV-001; el contrato exige que sea estable y que se resuelva. La entrada de léxico es una pieza editorial y pasa por `esPublicable` antes de exponerse; resolver un ID en el corpus no publica su entrada editorial.
- **Referencia cruzada (RD-014):** `{ origen: Osis, destino: Osis, tipo: cita|alusion|paralelo|tematica, procedencia: editorial|importada, fuentes?, nota? }`. Las referencias inversas se calculan en `src/dominio/referencias.ts` y nunca se escriben (CA-07).
- **Q-05.** Una referencia a un pasaje que aún no está disponible en el sitio se muestra como texto sin enlace (p. ej., Jn 1:1). Cuando el pasaje está disponible en un capítulo y carece de página propia, se enlaza a su ancla (RF-014).

### 3.7 CT-08 — Estados y publicación

**Portadas e institucionales.** Una pieza por clave fija de CT-10 en `content/portadas/`, independiente de la ficha. Incluye `pagina`, los cuatro campos de revisión, `afirmaciones` (una o más con esquemaAfirmacion de CT-06, subtítulos y marcas en línea) y `fuentes` (unión sin duplicados de las citas por afirmación). Comparte la validación de comentarios, incluidas RD-013 y la verificación de fuentes para aprobar.

**Excepción a RE-011.** El contrato de portada distingue la clave `pagina`. Solo `metodologia`, `fuentes` y `acercaDe` admiten `tipo: institucional` para describir el propio sitio sin `fuentes` ni `refs` en la afirmación. La lista global de fuentes puede quedar vacía. Los cuatro tipos de CT-06 siguen sujetos a RE-011 en todas las páginas. El esquema rechaza el tipo institucional en las demás portadas y en cualquier comentario.

La huella común protege todo el contenido y la CLI registra la revisión. Libro y capítulo conservan CT-06. En las cuatro portadas la pieza es opcional y sin texto visible solo se indica «Texto pendiente» en preview.


```ts
esPublicable(pieza: PiezaEditorial, modo: Modo, palabras?: readonly Palabra[]): boolean
tieneRutaPropia(v: Versiculo, modo): boolean     // RF-029 + RE-030
```

- `PiezaEditorial` abarca toda pieza con estado editorial, incluidos los comentarios, los conjuntos de glosas, el léxico y los textos de portada, testamento, libro y páginas institucionales.
- `produccion`: exige `publicado` (RE-050, RNF-022), con la excepción de las glosas del interlineal, que admiten `aprobado` o `publicado`. Para evaluar un conjunto, se pasan a `esPublicable` las palabras de su versículo. El interlineal se emite completo cuando el conjunto cumple el estado exigido y cubre todos sus segmentos. Si falta una glosa o el conjunto está en borrador, se ofrece el texto bíblico solo. La misma regla se aplica a todas las salidas.
- `preview`: los borradores se muestran exclusivamente en la vista previa privada del sitio, con aviso visible, `noindex` y acceso restringido (§2.4, §7.2). La visibilidad del repositorio se rige por Q-10.
- Una traducción puede declarar `flexion: true` para una forma flexionada de la glosa de su sentido. La flexión exige un sentido y es incompatible con `desvio`. El desvío identifica una elección léxica distinta y exige un motivo.
- Transición: `aprobado → publicado` se hace en el PR de publicación que revisa y fusiona el propietario. El despliegue posterior materializa el estado.

### 3.8 CT-09 — Huella de revisión (RE-051, RE-052)

La regla de revisión se aplica a toda `PiezaEditorial`, incluidos los comentarios, las glosas, las entradas de léxico y los textos de página (RE-051, RE-052).

- `huella(pieza)` es el SHA-256 de la forma canónica de sus campos sustanciales, según el tipo de pieza. Se excluyen los metadatos editoriales y las variaciones tipográficas que define el código.
- Cada archivo de `content/glosas/` guarda un conjunto editorial por versículo con `osis`, `glosas` y un solo registro de estado, revisor, fecha y huella. Cada glosa lleva `idPalabra` de origen e `indice` del segmento, `tipo` (`traduccion` o `funcion`), `texto` y, cuando corresponde, `sentido` del lema y, para una traducción, `flexion: true` o `desvio` con motivo. La revisión calcula la huella sobre las glosas en orden y sus anclajes. Cambiar una glosa invalida la huella del conjunto.
- Para cada pieza en `aprobado` o `publicado`, CI exige que la huella registrada coincida con la calculada y que consten `revisadoPor` y `fechaRevision`. Si el contenido cambia mientras conserva ese estado, CI falla hasta que se vuelva a revisar y se actualice el registro. El cambio sustancial devuelve la pieza a `borrador` antes de una nueva aprobación (RE-051). La huella detecta cambios y la revisión humana queda registrada por separado.
- Tras la revisión, el propietario, o un agente en el PR que revisa el propietario, registra `estado`, `revisadoPor`, `fechaRevision` y `huellaRevisada` con `npm run editorial:aprobar -- <archivo>`.

- `main` requiere PR y checks verdes (§6.2), bloquea el push directo y el force push, y exige cero aprobaciones de PR. GitHub no permite al autor aprobar su propio PR. El propietario revisa y expresa su aprobación al fusionar. Los agentes no fusionan. Después, el environment `production` espera un clic del propietario antes de desplegar. Un agente con sus credenciales podría fusionar y autorizar el despliegue (R-03).

### 3.9 Inventario de reglas de validación (RNF-041)

Las reglas bloquean la fusión en CI. El job `datos` ejecuta `npm run validar` para las colecciones y `npm run importar -- --check` para la regeneración del corpus y la vigencia de los parches.

| Regla | Requisito | Fase |
|---|---|---|
| Esquemas Zod de todas las colecciones | RD-012, §7 | F1a/F1b |
| Resolución de OSIS, fuentes y lemas | RD-013, CA-04 | F1a |
| Texto del corte completo según el canon (138 versículos en el MVP) | CA-01 | F2a |
| Grafías antiguas en el texto visible de RV1909. Se comprueban vocales aisladas con tilde antigua, monosílabos, palabras enteramente en mayúsculas y tildes indebidas en llanas. Se admiten tildes diacríticas, interrogativos, hiatos e «idónea». | CT-04, INV-001 §3.4 | F2a |
| Glosa de cada segmento de Gn 1–5, también en borrador. Todo archivo de glosas cubre su versículo entero | CA-02 | F2b (forma) / F6 (glosas aprobadas) |
| Transliteración y análisis en español de cada palabra versionada | CT-05, RF-042, CA-03 | F2b |
| Afirmaciones con fuente y atribución | RE-011, RE-013, CA-06 | F1a |
| No incrustar texto bíblico (heurística) | RD-010 | F1a |
| Traducciones: una palabra del pasaje, dos o más expresiones distintas de hasta 6 palabras y Biblias registradas con nombre y año | CT-06, DEC-023 | F6b |
| Cuadro de lecturas: autores en la tabla de presentaciones y en la atribución, preguntas seguidas y con dos o más lecturas. Sin autores pendientes en piezas aprobadas | CT-06, RE-013, RE-040, DEC-023 | F6b |
| Coherencia de referencias inversas | RD-014, CA-07 | F1a |
| Huella de revisión y metadatos completos | RE-051, RE-052, CA-13 | F1a |
| Desvío de glosa marcado y justificado | RD-020 | F2 |
| Parches de corpus vigentes | RD-003 | F2a |
| Fichas únicas por página, URL, título y descripción. Cobertura de portales, libros y capítulos con texto y artículos. Cita, palabras, límites y revisión según [SEO](../seo.md) | CT-08, CT-10, RNF-020 | F3a |
| Palabra dentro del pasaje, afirmaciones anidadas y ausencia de solapamiento entre perícopas publicadas | CT-06, RF-014 | F3a |
| Determinismo de la importación (`--check`) | §6.2 | F2a |

### 3.10 CT-10 — Rutas

Solo `src/dominio/rutas.ts` construye direcciones según requisitos §4.2. `content/fichas/` guarda una pieza CT-08 por página del silo ([contrato SEO](../seo.md)). Cada ficha de capítulo incluye un `rotulo` breve para las tarjetas, independiente del título SEO. La clave es la institucional, la portada o la cita OSIS canónica. La edición RV1909 determina la cobertura de capítulos. Una ficha puede reservar un artículo antes de redactarlo. Una perícopa cubre dos o más versículos. Si cruza capítulos, su cita incluye ambos números de capítulo.

En F3b, `getStaticPaths` usará las fichas validadas y visibles con `esPublicable`. Para generar una página se toma la ruta de su ficha. Para enlazar, `indexarRutas` añade alias de perícopa para cada versículo cubierto y da prioridad al individual. `aUrl` cae en el ancla del capítulo disponible o devuelve `undefined` fuera del sitio. Los alias nunca generan páginas.

| Página | Ruta | Existe si |
|---|---|---|
| Inicio y portales | `/`, `/antiguo-testamento/`, `/nuevo-testamento/`, `/libros-apocrifos/` | ficha visible |
| Libro | `/{portal}/{slug}/` | ficha visible y texto disponible |
| Capítulo | `/{portal}/{slug}/{finalCapitulo}/` | ficha visible y texto disponible |
| Versículo o perícopa | `/{portal}/{slug}/{finalCapitulo}/{finalArticulo}/` | fichas visibles del capítulo inicial y artículo, comentario sustancial y visible |
| Institucionales | `/metodologia/`, `/fuentes/`, `/acerca-de/` | ficha y pieza visibles según CT-08 |
| Glosario gramatical | `/glosario/` (RF-044, PUEDE) | se propone en F3 |
| 404 | `/404.html` | siempre |

`trailingSlash: "always"` en Astro, igual que `normalization.trailingSlash` en SDI y que el manejo de barras de Workers ⟂ INFRA-001.

### 3.11 CT-11 — Ruta reservada `/datos/v1/`

La ruta queda reservada para después del MVP (Q-08).

### 3.12 CT-12 — JSON-LD

- `BreadcrumbList` en todas las páginas (RNF-021). `Article` en libro, capítulo y versículo, con `dateModified` = la `fechaRevision` publicada más reciente de la página (nunca la fecha de compilación), `inLanguage: "es"`, `isBasedOn` (la edición) y `citation` (las fuentes).
- `src/contratos/jsonld.ts` fija un bloque por página con `@graph`: las migas y, cuando corresponde, el artículo. Cada miga lleva dirección. Un nivel sin página visible se omite y la última miga es la propia página. En Inicio la lista tiene un solo elemento.
- Una página sin revisión registrada, como un borrador en `preview` o `test`, omite `dateModified`. Las obras de `isBasedOn` y `citation` son `CreativeWork` con `name`, `creditText` (la autoría tal como consta en el registro) y `url`.
- El contrato rechaza cualquier otro campo. Quedan fuera `FAQPage` y los nombres de personas del proyecto.
- Se valida contra un esquema propio en `tests/dist/` (CA-11). La validación con herramientas externas de Google es manual y opcional.

### 3.13 CT-13 — `llms.txt`

Formato Markdown: propósito, metodología resumida (enlace a `/metodologia/`), lista de libros y capítulos publicados y licencia (DEC-034). Se genera a partir de los mismos datos y no aparece en el modo `preview`.

- `src/pages/llms.txt.ts` toma los textos de las fichas visibles: el propósito es la descripción de Inicio y cada enlace lleva la de su página. Un nivel sin página visible queda como texto. Al final enlaza el mapa del sitio, donde están los comentarios por versículo.
- Sin Inicio publicado no se genera el archivo.
- La licencia del contenido propio usa la misma frase que Acerca de, `LICENCIA_PROPIA` en `src/dominio/identidad.ts` ([DEC-034](../decisiones/registro.md#dec-034)).
- `src/pages/robots.txt.ts` permite rastrear todo el sitio y anuncia `sitemap-index.xml` solo si hay páginas publicadas. En `preview` tampoco bloquea: un buscador necesita leer la página para obedecer `noindex`, y el acceso ya está restringido (§7.2).

#### Lectura estática por cita

- En la misma compilación, cada comentario visible con ruta propia genera su Markdown en `/agentes` + la ruta del artículo + `index.md` (DEC-027). El HTML lo anuncia en `head` con `rel="alternate" type="text/markdown"`. Se usan las mismas rutas, `esPublicable`, versos, secciones y notas que en el HTML, sin analizar el HTML ni mantener otra lista de secciones. Primero va la URL canónica, luego cita, RV1909, hebreo visible con transliteración y glosas, comentario con atribuciones, referencias y fuentes numeradas con localizadores y enlaces disponibles.
- El Markdown conserva la estructura del artículo: los mismos encabezados con su nivel, el cuadro «Quién lo lee cómo», las Biblias de «Por qué tu Biblia dice eso» y la pregunta y el número de cada lectura. `tests/dist/seo.test.ts` lo compara con el HTML.
- `/agentes/v1/indice.json` contiene un array con un objeto por artículo. Campos de texto: `osis`, `cita` en español, `titulo`, `descripcion`, `html` y `markdown` (URL absolutas). Además incluye `versiculos` (array OSIS expandido) y `fechaRevision` (AAAA-MM-DD o `null`). Para Génesis 1:13 se busca `Gen.1.13` en `osis` y, si no hay artículo individual, en `versiculos`. CT-11 permanece reservado.
- Sin artículos visibles o en `preview` se omiten ambas salidas y sus enlaces. Cuando existen, `llms.txt` explica la consulta y enlaza el índice y un Markdown de ejemplo. `robots.txt` declara `Content-Signal: search=yes, ai-input=yes, ai-train=no`.
- El sitemap excluye Markdown e índice. Cada página usa para `lastmod` la última revisión visible de su ficha, redacción y glosas, compartida con CT-12. Se omite sin revisión y nunca se toma del reloj de compilación.
- F5a configura `_headers` para cada Markdown con `Content-Type: text/markdown; charset=utf-8`, `X-Robots-Tag: noindex` y `Link: <URL canónica HTML>; rel="canonical"`. Véase el [recorrido de consulta](../seo.md#buscar-leer-y-citar).
- Probado con Wrangler local en F5a: como todos están bajo `/agentes/` y conservan la ruta del artículo, una sola regla `/agentes/*index.md` forma la canónica con `:splat`. `_headers` admite 100 reglas, y una por artículo casi las agota ([SDD-002 §6](SDD-002-panel.md#6-copia-para-ia-bajo-agentes)).

### 3.14 CT-15 — Artefacto y manifiesto

- `npm run build` produce `dist/` y `dist/build.json`: `{ commit, modo, versionEsquema, huellaDist }`, donde `huellaDist` es el SHA-256 del árbol de `dist/` sin contar `build.json`.
- CI sube `dist/` como artefacto **una vez**. Las pruebas sobre `dist/`, el despliegue y SDI usan **ese** artefacto, sin recompilar (requisito de SDI).
- «Despliegue confirmado» = `GET {SITIO_URL}/build.json` devuelve el `commit` y la `huellaDist` esperados. Hasta entonces no se ejecuta SDI (AGENTS.md §7). ⟂ INFRA-001 decide los reintentos y el tiempo máximo de espera.

---

## 4. Presentación (F3b)

DEC-018 adopta las portadas de Inicio, Antiguo Testamento y Génesis y los dos HTML finales de [UX-002](https://github.com/Gunz-cop/ComentarioBiblico/pull/23). Se ocultan los teamim solo en presentación.

- HTML semántico (RNF-012), `popover` nativo y `<details>`/`<summary>` para la ficha de hebreo (RF-026), sin islas ni frameworks (DEC-011).
- CSS nativo de UX-002 también para layout y componentes. DEC-011 mantiene Tailwind 4 disponible cuando haga falta. En esta parte no se instala.
- Interlineal: DOM en orden lógico, `lang="he" dir="rtl"`, transliteración con `lang="he-Latn"` (RNF-001, RNF-004).
- Tipografía hebrea OFL servida desde el propio sitio (RNF-002), subconjunto y `font-display: swap`. La selección corresponde a F3b.
- «Quién lo lee cómo» va antes del índice del artículo. Cada pregunta es un `<details>` con una tabla de tres columnas: lectura, quién y tradición. La primera está abierta. Cabe a 320 px sin desplazamiento horizontal. «Por qué tu Biblia dice eso» va entre «Preguntas frecuentes» y «Palabra por palabra» (DEC-023).
- Procedencia distinguible sin depender del color (RF-040; WCAG 1.4.1).
- Presupuesto de 200 KB transferidos por capítulo con el interlineal plegado y sin fuentes (RNF-032), medido en CI.
- JS: ninguno obligatorio. Cualquier script progresivo necesita justificación en su PR.

---

## 5. Estrategia de pruebas

### 5.1 Niveles

| Nivel | Herramienta | Qué cubre |
|---|---|---|
| Unitario | Vitest | OSIS, canon, `esPublicable`, huella, analizador en línea, derivaciones (morfología, transliteración, guía) con casos dorados, referencias inversas |
| Integración de datos | Vitest + loaders | Colecciones completas: esquemas, integridad, reglas editoriales (§3.9) |
| Sobre `dist/` | Vitest/Node | Enlaces internos (CA-08), sitemap = rutas publicadas (CA-05), ausencia de borradores (búsqueda de marcadores de prueba), `noindex` ausente en producción, JSON-LD (CA-11), presupuesto de peso, determinismo (dos builds → misma `huellaDist`) |
| E2E | Playwright (Chromium, WebKit y Firefox) | JS desactivado: Inicio → versículos publicados en producción y los 138 en modo de prueba (CA-10); axe en todas las páginas (CA-09); RTL y caracteres combinados (RNF-005); 320 px sin scroll horizontal |
| Manual documentada | Plantilla en `docs/` | CA-12 (cotejo RV1909 por capítulo), CA-14 (licencias), CA-15 (Anexos A/B), lectores de pantalla (⟂ UX-001) |

### 5.2 Fixtures de seguridad editorial

`tests/fixtures/` incluye un comentario `borrador`, otro `aprobado` y una glosa `borrador` con marcadores únicos (`CENTINELA-BORRADOR-…`). La prueba sobre `dist/` de producción falla si aparece cualquiera de ellos en algún archivo, incluidos el HTML con JSON-LD, el Markdown, el índice de artículos, `llms.txt` y el sitemap (CA-05, RE-050). La fixture de interlineal comprueba que una sola glosa en borrador oculta todo el interlineal de ese versículo y conserva su texto bíblico, y que el interlineal aparece cuando todas las glosas están aprobadas. El build de prueba carga las fixtures **junto con** el contenido real.

### 5.3 Matriz CA → prueba → fase

| CA | Prueba | Fase en que pasa a verde |
|---|---|---|
| CA-01 | integración: recuento de texto = canon | F2 |
| CA-02 | integración: interlineal completo; glosas aprobadas por capítulo antes de publicarlo | F2 (estructura) · F6 (aprobación) |
| CA-03 | integración: cobertura de la tabla de morfología | F2 |
| CA-04 | integración: resolución de referencias | F1a |
| CA-05 | dist: centinelas + sitemap | F4 |
| CA-06 | integración: RE-011 | F1a |
| CA-07 | unitario + integración: referencias inversas | F1a |
| CA-08 | dist: enlaces | F3 |
| CA-09 | e2e: axe | F3 |
| CA-10 | e2e: sin JS, 31 versículos en el primer lanzamiento de producción y 138 en modo de prueba | F3 |
| CA-11 | dist: metadatos + JSON-LD | F4 |
| CA-12 | manual: cotejo por capítulo antes de publicarlo | F6 |
| CA-13 | integración: huella + metadatos; manual: revisión | F1a (regla) · F6 (datos) |
| CA-14 | manual: licencias | F6 |
| CA-15 | manual + fixtures A/B validan | F1b |

---

## 6. CI, seguridad y dependencias

### 6.1 Principios

- GitHub Actions con `permissions: contents: read` por defecto. Los permisos de escritura solo se conceden por job (SDI: `contents: write` sobre la rama de estado ⟂ INFRA-001).
- Acciones de terceros fijadas por SHA, con Dependabot o Renovate agrupado mensualmente (ADR-001).
- `npm ci` con lockfile. Se audita qué paquetes ejecutan scripts de instalación y se documenta cualquier excepción.
- Los secretos (token de Cloudflare, `INDEXNOW_KEY`) solo existen en el environment `production` de GitHub, con el propietario como revisor obligatorio y habilitado para autorizar el despliegue aunque su fusión haya iniciado el workflow. **Nunca** están disponibles para PR de forks.
- CSP estricta en `_headers`: sin JS de terceros, `default-src 'self'`. Cabeceras verificadas en local en F5a (§7.1).

### 6.2 Checks requeridos (contrato CT-16)

Nombres estables para la protección de rama: `calidad` (formato, lint, `astro check`), `datos` (`npm run validar`), `unit`, `build`, `dist`, `e2e`. F5 añade los workflows `preview` y `deploy`, que no son checks requeridos.

Flujo en un PR: `calidad`, `datos` y `unit` en paralelo → `build` (sube `dist`) → `dist` y `e2e` en paralelo.
Flujo en `main` (F5): el mismo flujo → `deploy` (environment `production`, **aprobación manual del propietario**) → confirmación (`build.json`) → `sdi`.

---

## 7. Infraestructura ⟂ INFRA-001

**Resuelto en F5a en local** ([#9](https://github.com/Gunz-cop/ComentarioBiblico/issues/9)). Static Assets, barra final, 404, CSP con tema externo síncrono, cabeceras de seguridad, caché, canónicas Markdown y `noindex` de preview. SDI detecta las 12 URL del lanzamiento simulado con `run --dry-run`, sin clave ni estado. Los dos workflows son manuales. Preview solo prueba la rama interna. Deploy valida y prueba un único artefacto de main, sin solicitar el entorno. El trabajo inhabilitado volvería a comprobar Inicio, modo, SHA y huella antes de desplegar y compararía el manifiesto público antes de SDI.

**Abierto para F5b y lanzamiento.** Autorización, recursos y permisos, aislamiento y acceso a previews por PR, protección de production con Gonzalo, ensayo remoto, confirmación y reintentos, persistencia, recuperación y primer aviso. Véase la [propuesta operativa](../infraestructura.md). El issue sigue abierto.

### 7.1 Cloudflare Workers Static Assets (DEC-011)

- Worker solo con assets: sin `main`, sin adaptador `@astrojs/cloudflare`, sin `run_worker_first` (evita coste y respeta «sin SSR»).
- **Excepción:** el panel privado y su contador son otro Worker, con código y una base D1, aparte del sitio (DEC-027, [SDD-002](SDD-002-panel.md)). El Worker del sitio no cambia.
- `_headers` (caché inmutable en `/_astro/*`, seguridad y CSP) en `public/`. Se añadirá `_redirects` solo si cambia una URL publicada (RF-012). HSTS espera a la puesta en línea.
- 404 propia. El manejo de barras finales debe coincidir con `trailingSlash: "always"`.
- **Invariantes:** solo se despliega `main` con la aprobación del propietario. Es posible volver atrás a la versión anterior. ⟂ INFRA-001 decide el procedimiento y su efecto sobre el estado de SDI.

### 7.2 Vistas previas por PR

Invariantes de ADR-001: `SITIO_MODO=preview`, `noindex` en meta y cabecera, sin sitemap, sin SDI y con acceso protegido. Solo para PR de ramas del propio repositorio. Mecanismo (`wrangler versions upload`, alias, Cloudflare Access) ⟂ INFRA-001. Los borradores llevan una banda visible «No publicado» (Q-02).

### 7.3 SDI (DEC-012) — CT-17

Invariantes, tomadas del repositorio oficial de SDI y de ADR-001:

1. `sdi-cli` como `devDependency` fijada. Se invoca con `node node_modules/sdi-cli/dist/cli.js` mientras no se verifique la 0.1.1.
2. Se ejecuta **solo** tras un despliegue de producción confirmado (CT-15), contra el **mismo** `dist/` del artefacto.
3. `sdi.config.mjs`: `source.distDir: "./dist"`, `sitemapPath: "./dist/sitemap-0.xml"` con `fallbackToHtmlScan: false`, `trailingSlash: "always"`, `keyEnv: "INDEXNOW_KEY"` y `siteUrl` = `SITIO_URL` de producción (DEC-020).
4. Estado en una **rama dedicada**, que según la propuesta de ADR-001 debe ser huérfana, quedar fuera de los disparadores de CI y no contener secretos. El job se serializa con `concurrency` sin cancelar ejecuciones en curso. El push se hace sin `--force`. Se comprueba que `.sdi/state.json` existe en disco, nunca mediante `cache-hit`.
5. Orden: primero un `baseline --confirm` único (sin notificar), autorizado por el propietario. Después, `run` en cada despliegue. El estado solo se guarda si la ejecución termina bien.
6. ⟂ INFRA-001: el nombre de la rama, el manejo de conflictos, los fallos parciales, los reintentos, la política tras volver atrás y la retención de los reportes.

### 7.4 Google Search Console (DEC-024)

Es un paso propio del lanzamiento (F6b), independiente de SDI. SDI avisa a Bing y a los demás buscadores de IndexNow, y ese aviso no llega a Google.

1. **Alta:** el propietario da de alta `versiculointerlineal.com` en Search Console, una sola vez, con el despliegue de producción confirmado (CT-15).
2. **Envío:** se envía `https://versiculointerlineal.com/sitemap-index.xml` en el informe de sitemaps. El archivo también se anuncia en `robots.txt`. Un despliegue posterior no exige enviarlo de nuevo.
3. **Fechas:** `lastmod` lleva la `fechaRevision` real de cada página, nunca la fecha de compilación. Una página sin revisión registrada va sin `lastmod`. Google [solo usa ese dato](https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap) si es exacto de forma constante.
4. **Medición:** para cada artículo se anotan la fecha de publicación, la del primer rastreo y la primera en que figura indexado, según Search Console. Se revisa a los 7 y a los 30 días del lanzamiento.
5. **Sin plazos prometidos:** enviar un sitemap es una sugerencia para Google y no garantiza ni el rastreo ni la indexación.
6. **Indexing API descartada:** Google la [limita](https://developers.google.com/search/apis/indexing-api/v3/using-api) a páginas con `JobPosting` o con `BroadcastEvent` dentro de un `VideoObject`.

---

## 8. Plan de fases F0–F6

### 8.1 Grafo de dependencias

```
F0 → F1a → F1b (PEND-01, PEND-02, PEND-05) → F2 → F3a → F3b → F4
       └→ F6a ────────────────────────────────────────────────────┐
F0 → F5a → F5b (INFRA-001 + autorización) ──────────────────────────┤
                                                                  ▼
                       F4 + F6a + F5b → F6b para Gn 1:1–5 → verificar en vista previa
                       → completar Gn 1 → primer lanzamiento → completar y publicar Gn 2–5 por etapas
```

### 8.2 Fases

Las fases F0–F6 se aplican primero al corte vertical de **Génesis 1:1–5**, con importación, presentación, salidas del sitio, revisión editorial y verificación de punta a punta en la vista previa privada. Para completar ese corte se deben resolver antes **PEND-01, PEND-02 y PEND-05** (INV-001, entrada a F1b). Tras verificarlo, se amplía a **Génesis 1 completo** y se lanza el capítulo con texto, hebreo y glosas revisadas de los 31 versículos y los artículos de 1:1 a 1:5 ([DEC-033](../decisiones/registro.md#dec-033)). Génesis 2–5 y los artículos restantes se publican después, con sus respectivas aprobaciones. El MVP conserva los 138 versículos.

#### F0 — Fundación técnica

- **Depende de:** aprobación de esta SDD.
- **Entregables:** proyecto Astro 7 estático; TS 6 `strict`; Node 24 (`.nvmrc`, `engines`); estructura de CT-02; formato y lint; Vitest y Playwright configurados con un smoke test; workflow de CI con los checks de CT-16 (los que aún no tengan pruebas pasan sin contenido, sin marcarse como «saltados»); `build.json` (CT-15); modos de compilación (CT-14); determinismo comprobado; `sitemap-0.xml` confirmado.
- **Aceptación F0:**
  - F0-CA1: `npm ci && npm run build` en Node 24 limpio produce `dist/index.html` y `dist/build.json`.
  - F0-CA2: dos builds seguidos dan la misma `huellaDist`.
  - F0-CA3: `astro check` sin errores con TS 6; versiones exactas en el lockfile.
  - F0-CA4: CI verde en el PR, con los seis checks presentes.
  - F0-CA5: el build de producción no contiene `noindex`; el de `preview` sí.
- **No incluye:** estilos, contenido ni Cloudflare.

#### F1a — Contratos y validadores independientes del corpus

- **Depende de:** F0.
- **Entregables:** CT-01, CT-03 (66 libros), CT-06, CT-07, CT-08, CT-09; analizador de la sintaxis en línea; reglas de §3.9 marcadas F1a; fixtures A/B parciales (sin capas importadas); `npm run validar`; CLI `editorial:aprobar`.
- **Aceptación F1a:**
  - F1a-CA1: CA-04, CA-06, CA-07 y CA-13 (regla) automatizados y en verde con las fixtures.
  - F1a-CA2: cada regla tiene una fixture válida y otra inválida que demuestran que la regla salta.
  - F1a-CA3: `esPublicable` rechaza las piezas centinela en `borrador` y las piezas en `aprobado` sujetas a la regla general de §3.7.
  - F1a-CA4: cambiar una pieza `aprobada` o `publicada` con una huella anterior hace fallar `validar`. Las fixtures cubren comentarios, léxico y el conjunto de glosas de un versículo.

#### F1b — Contratos dependientes del corpus

Autorizada por el propietario el 2026-12-27 con DEC-015, DEC-016 y DEC-017.

- **Depende de:** F1a + **resolución del propietario sobre PEND-01, PEND-02 y PEND-05** (INV-001 #7).
- **Entregables:** CT-04 y CT-05 congelados; sistema de etiquetas declarado; esquema de parches; fixtures A/B completas.
- **Aceptación F1b:** CA-15 (los Anexos A y B se representan sin campos ad hoc), revisada a mano por el propietario o el auditor.

#### F2 — Importación y derivación

- **Depende de:** F1b. PEND-03 solo bloquea la guía de lectura.
- **F2a, importación:** `npm run importar` ejecuta los importadores offline y deterministas de `scripts/importar/` con los XML fijados. Un elemento XML no previsto detiene la importación. `npm run importar -- --check` regenera en memoria la versificación, los interlineales versionados y los 138 versículos RV1909 y falla ante archivos diferentes, ausentes o sobrantes. El léxico del corte de cinco versículos se completa con 20 entradas en borrador. Sus formas proceden de `AugIndex.xml` y `LexicalIndex.xml` de HebrewLexicon en el commit registrado.
- **F2b, derivación y glosas:** transliteración SBL según INV-001 §2.3–2.6 y análisis en español a partir de tablas de componentes OSHB. Se calculan en compilación sin guardar las derivaciones en `data/`. Los fixtures fijan los 138 versículos y las 134 etiquetas de segmento del corte. Gn 1:1–5 mantiene los cinco interlineales versionados y añade cobertura íntegra de glosas en borrador.
- **Léxico F2b:** las 29 formas habituales proceden de [HebrewStrong.xml](https://github.com/openscriptures/HebrewLexicon/blob/21c9add13bc727d3a951361778e97e3ff7afd1ce/HebrewStrong.xml) en el commit registrado, sin U+05AB. Para 3915 se usa la forma editorial `לַיְלָה` indicada por el propietario. Las glosas de los sentidos usan formas de diccionario.
- **Ampliación a Gn 1:** `data/original/oshb/normalizado/` pasa de 5 a 31 versículos y el léxico de 29 a 97 entradas en borrador. Cinco formas nuevas salen de `LexicalIndex.xml` del mismo commit, porque `HebrewStrong.xml` trae la de otro homónimo o la escribe distinta (413, 2416 c, 6212, 6996 b y 8141). Las glosas de Gn 1:6–31 están en borrador y el validador exige las de los 31 versículos.
- **Ampliación a Gn 2:** `data/original/oshb/normalizado/` pasa de 31 a 56 versículos y el léxico de 97 a 186 entradas en borrador. Cuatro formas nuevas salen de `LexicalIndex.xml` del mismo commit (954, 2416 e, 3068 y 8435) y tres entradas suman un sentido (1961, 3588 a y 8478). Las glosas de Gn 2:1–25 están en borrador y el validador exige las de los 56 versículos.
- **Ampliación a Gn 3:** los 24 versículos añaden 347 palabras y 545 segmentos con sus glosas en borrador. Con este capítulo el corte llegó a 80 versículos. De los 131 lemas de Gn 3, 68 son nuevos y el léxico pasa de 186 a 254 entradas en borrador. Las formas nuevas proceden de `HebrewStrong.xml` sin U+05AB, salvo 2032, 2290 b y 8384, que proceden de `LexicalIndex.xml` del mismo commit. Se añade un sentido a 639, 1980, 2233, 6440 y 7235 a.
- **Ampliación a Gn 4:** los 26 versículos añaden 341 palabras y 501 segmentos con sus glosas en borrador. Con este capítulo el corte llegó a 106 versículos. De los 141 lemas de Gn 4, 73 son nuevos y el léxico pasa de 254 a 327 entradas en borrador. Las formas nuevas proceden de `HebrewStrong.xml` sin U+05AB, salvo 1062 y 2403 b, que proceden de `LexicalIndex.xml` del mismo commit. Se amplían los sentidos de 413, 1961, 3205, 3588 a y 7121. En 4:22, cada aparición de Tubal-Caín ocupa dos palabras (`8423+` y `8423`) con una sola entrada léxica.
- **Ampliación a Gn 5:** los 32 versículos añaden 365 palabras y 505 segmentos con sus glosas en borrador. De los 69 lemas de Gn 5, 27 son nuevos y el léxico pasa de 327 a 354 entradas en borrador. Las formas nuevas proceden de `HebrewStrong.xml` sin U+05AB, salvo 7969 y 7970, que proceden de `LexicalIndex.xml` del mismo commit. El validador exige las glosas de los 138 versículos de Gn 1–5 y las pruebas comprueban la consistencia de las fórmulas repetidas por forma vocalizada, etiqueta y lema, sin alterar la codificación del corpus.
- **Fases posteriores:** guía de lectura sujeta a PEND-03 y revisión humana de las glosas del interlineal completo del MVP.
- **Aceptación F2:** CA-01, CA-03 y CA-02 (estructura) comprobados para cada corte. La regeneración debe coincidir con los datos versionados y los casos RNF-005 de dagesh, maqaf, sof pasuq y normalización deben pasar. Las glosas pueden estar en borrador hasta su revisión.

#### F3a — Contratos y rutas del silo

- Tras F2, el propietario autoriza CT-06, CT-08 y CT-10 con DEC-018 y DEC-019. Incluye fichas en borrador, validación, aprobación por CLI y pruebas unitarias. Se excluyen páginas, presentación y despliegue.
- Aceptación mediante las reglas de §3.9 y pruebas de prioridad de enlaces, publicación y cobertura de Génesis 1–5.

#### F3b — Presentación

- El propietario autoriza la parte 1 tras F3a (DEC-018). También autoriza la parte 2 (artículos, institucionales, portadas por afirmaciones y borradores de Génesis 1:1). Primer corte Gn 1:1–5 (Q-07).
- Layouts, páginas de CT-10, ficha de hebreo accesible, artículos independientes, CSS nativo, tipografías OFL locales, migas y navegación.
- Aceptación mediante CA-08, CA-09 y CA-10, medición de RNF-032 y E2E de RF-014 y RF-031.

#### F3c — Preguntas de lectores y fuentes

- Cuando hay preguntas, el artículo y su índice incluyen «Preguntas frecuentes» después de «Explicación». Cada pregunta se presenta como un `h3` seguido de la respuesta en HTML inicial, sin desplegables ni marcado `FAQPage`. La respuesta nombra a sus autores en la prosa. Se conserva y valida `atribucion` en los datos, pero solo se muestra en una línea aparte en las demás secciones.
- La aceptación incluye pruebas de RE-011 y RE-013, orden de las fuentes, enlaces de regreso y E2E con axe a 360 y 1280 px. Se mantiene el límite de 200 000 bytes por página para HTML y CSS comprimidos con gzip.

#### F4 — SEO y agent-native

- **Depende de:** F3b (HTML) y F1a (contratos).
- **Entregables:** metadatos (RNF-020), JSON-LD (CT-12), sitemap filtrado, `robots.txt` y `llms.txt` (CT-13).
- La 404 no tiene dirección propia: lleva `title` y `lang`, y queda fuera de canónica, Open Graph, JSON-LD y sitemap.
- Open Graph básico: `og:site_name`, `og:locale`, `og:type`, `og:title`, `og:description` y `og:url`. Falta `og:image` porque el sitio todavía no tiene imágenes.
- **Aceptación F4:** CA-05 y CA-11 en verde; pruebas de recuperación en HTML con preguntas reales sobre Gn 1:1 y 1:3 (cita exacta, análisis morfológico y fuente), documentadas en [F4-recuperacion.md](../pruebas/F4-recuperacion.md).

#### F5 — Infraestructura

- El despliegue debe rechazar cualquier artefacto sin Inicio (`dist/index.html`), aunque la compilación sea válida.

- **F5a (sin recursos):** incluye `wrangler.jsonc`, `_headers`, workflows `preview` y `deploy` desactivados o en modo de prueba, `sdi.config.mjs` y `sdi run --dry-run` local contra `dist/`.
- **F5b (con recursos):** **depende de la resolución de INFRA-001 y de una autorización explícita del propietario** para crear el token, el Worker, Access y los secretos. Incluye la primera vista previa y el ensayo de despliegue fuera de producción si INFRA-001 lo define.
- **Aceptación F5:** una vista previa protegida y `noindex`; despliegue confirmado por `build.json`; vuelta atrás ensayada; `sdi run --dry-run` correcto contra el artefacto; ningún secreto en logs ni en la rama de estado. **El despliegue de producción y el `baseline --confirm` no forman parte de F5**, sino del lanzamiento (F6b).
- **Panel (DEC-027):** el contador y las pantallas se construyen en esta fase, en PR propios y con sus propias autorizaciones ([SDD-002 §9](SDD-002-panel.md#9-fases)). Deben estar listos al lanzar, porque las visitas que no se cuentan no se recuperan.

#### F6 — Contenido editorial y lanzamiento

- **F6a (puede empezar tras F1a):** [guía editorial](../guia-editorial.md) aprobada (RE-040 cumplido), [agrupación en artículos](../agrupacion-genesis-1-5.md) aprobada (PEND-08 cerrado), registro de fuentes verificadas y páginas institucionales en borrador.
- **F6b:** contenido y verificación por corte, en el orden de §8.2. Incluye borradores asistidos por IA (RE-031: nunca datos importados o derivados), verificación automática, revisión del propietario por capítulo (RE-053), cotejo RV1909 antes de publicar cada capítulo (CA-12), licencias y atribuciones (CA-14, RL-004). El primer corte verifica en la vista previa un comentario real en YAML (Q-04). PEND-06 está cerrado (DEC-034).
- **Lanzamiento** (requiere autorización explícita): PR de publicación → fusión por el propietario → clic del propietario en `production` → despliegue → confirmación → `baseline --confirm` (primera vez) → `run` en los siguientes despliegues. Con el sitio ya en línea, se envía el sitemap a Google (§7.4).
- **Aceptación F6:** CA-01 a CA-15 con el alcance de DEC-033, con evidencia enlazada en el PR de lanzamiento.

### 8.3 Camino crítico

`SDD aprobada → F0 → F1a → [INV-001] → F1b → F2 → F3a → F3b → F4 → F6b (con F5b para la vista previa) → verificar Gn 1:1–5 → completar Gn 1 → primer lanzamiento → completar y publicar Gn 2–5 por etapas`. INV-001 es la espera más larga y más incierta: conviene que avance ya, en paralelo con esta SDD, como prevé #7.

---

## 9. Paralelismo seguro entre agentes

### 9.1 Carriles y propiedad

| Carril | Ámbito | Directorios propios | Fases |
|---|---|---|---|
| **A — Plataforma** | Configuración, CI, build, dependencias | `package*.json`, `astro.config.ts`, `tsconfig.json`, `.github/`, `tests/dist/` | F0, mantenimiento |
| **B — Contratos y dominio** | Esquemas, OSIS, publicación, validaciones | `src/contratos/`, `src/dominio/` (salvo `derivacion/`), `src/validacion/`, `src/content.config.ts`, `tests/unit/`, `tests/integracion/`, `tests/fixtures/` | F1a, F1b |
| **C — Corpus y derivación** | Importadores, parches, derivaciones | `scripts/importar/`, `data/original/`, `data/ediciones/`, `data/morfologia/`, `src/dominio/derivacion/` | F2 |
| **D — Presentación** | Páginas, componentes, estilos | `src/pages/` (salvo `llms.txt.ts` y `robots.txt.ts`), `src/layouts/`, `src/components/`, `src/styles/`, `public/fonts/`, `tests/e2e/` | F3 |
| **E — Agent-native y SEO** | JSON-LD, `llms.txt`, sitemap | `src/seo/`, `src/pages/llms.txt.ts`, `src/pages/robots.txt.ts` | F4 |
| **F — Infraestructura** | Cloudflare, SDI | `wrangler.jsonc`, `sdi.config.mjs`, `public/_headers`, `public/_redirects`, `.github/workflows/{preview,deploy}.yml` | F5 |
| **G — Editorial** | Contenido y fuentes (IA + propietario) | `content/`, `data/lexico/`, `data/fuentes/`, `data/referencias/` | F6 |

### 9.2 Reglas

1. **Un agente por carril y por tarea; un PR por tarea.** Cada PR declara su carril y los contratos que usa (y su versión).
2. **Contratos primero.** Un cambio en `src/contratos/` va en un PR propio (`contrato`), revisado por el carril B, y se fusiona **antes** que los PR que dependen de él. Los demás carriles se ponen al día con un merge, sin reescribir historia ajena.
3. **Archivos compartidos serializados.** `package.json`, el lockfile, `astro.config.ts` y los workflows son del carril A. Otro carril que necesite una dependencia la pide en su PR y el cambio se aplica en un PR de A, o en el suyo con aprobación de A. El lockfile se regenera con `npm install`; nunca se resuelve a mano.
4. **Sin trabajo especulativo sobre contratos abiertos.** Mientras haya un ⟂, nadie implementa contra una suposición. Se usan fixtures marcadas como provisionales y no se fusiona nada que dependa de ellas en `main`.
5. **Editorial y técnica separados (RE-053).** Los PR de `content/` no tocan código, y al revés. Así la revisión del propietario puede centrarse en el contenido.
6. **Auditoría independiente.** Quien escribe un PR no lo audita. Si dos agentes discrepan, se documenta y decide el propietario (AGENTS.md §3).

### 9.3 Matriz de paralelismo

✅ en paralelo · ⚠️ en paralelo con un contrato congelado previamente · ⛔ secuencial

| | F0 | F1a | F1b | F2 | F3 | F4 | F5a | F6a |
|---|---|---|---|---|---|---|---|---|
| **INV-001 (#7)** | ✅ | ✅ | ⛔ (lo necesita) | ⛔ | ✅ | ✅ | ✅ | ✅ |
| **UX-002 (DEC-018)** | ✅ | ✅ | ✅ | ✅ | ✅ (base de F3b) | ✅ | ✅ | ✅ |
| **INFRA-001 (#9)** | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ⚠️ propuesta | ✅ |
| **F1a** | ⛔ | — | | | | | | |
| **F2** | ⛔ | ⛔ | ⛔ | — | | | | |
| **F3** | ⛔ | ⚠️ CT-10 | ✅ (fixtures) | ✅ | — | | | |
| **F4** | ⛔ | ⚠️ CT-08 | ✅ | ✅ | ⛔ (HTML) | — | | |
| **F5a** | ⚠️ CT-15 | ✅ | ✅ | ✅ | ✅ | ✅ | — | |
| **F6a** | ✅ | ⚠️ CT-06 | ✅ | ✅ | ✅ | ✅ | ✅ | — |

Ejemplo seguro con tres agentes después de F1a: carril C (F2, si INV-001 está resuelto) + carril F (F5a) + carril G (F6a). No comparten directorios ni contratos abiertos.

---

## 10. Bloqueantes

| ID | Bloqueante | Bloquea | Quién lo resuelve |
|---|---|---|---|
| BL-01 | Resuelto. SDD aprobada el 2026-12-27 | — | Propietario |
| BL-02 | PEND-01, PEND-02 y PEND-05 (INV-001 #7) | F1b, F2 y todo lo que dependa | Propietario, con la investigación |
| BL-03 | Autorizadas las partes 1 y 2 con DEC-018 (propietario, 2026-12-28 para la parte 2) | F3b | Propietario |
| BL-04 | INFRA-001 (#9) + autorización para crear recursos en Cloudflare | F5b | Propietario |
| BL-05 | Resuelto. La [guía editorial](../guia-editorial.md) aprobada el 2026-12-28 cumple RE-040 ([DEC-021](../decisiones/registro.md#dec-021)). La [agrupación en artículos](../agrupacion-genesis-1-5.md) cierra PEND-08 ([DEC-022](../decisiones/registro.md#dec-022)). | — | Propietario |
| BL-06 | Resuelto. Todos los derechos reservados, con citas permitidas ([DEC-034](../decisiones/registro.md#dec-034)) | — | Propietario |

---

## 11. Riesgos

| ID | Riesgo | Prob. | Impacto | Mitigación |
|---|---|---|---|---|
| R-01 | La licencia del corpus o de la digitalización RV1909 no permite redistribuirlos | Media | Alto | INV-001; RL-002 |
| R-02 | La normalización Unicode altera el orden de las marcas hebreas (meteg, ḥolam) | Media | Medio | El hebreo importado se conserva byte a byte (CT-05); las comparaciones normalizan una copia; pruebas RNF-005 |
| R-03 | Un borrador llega a producción o se elude la revisión humana con las credenciales del propietario | Baja | Alto | `esPublicable`, centinelas, prueba de sitemap, PR con checks obligatorios y clic en `production`. Riesgo residual: un agente con las credenciales del propietario podría fusionar y autorizar el despliegue. |
| R-04 | Las vistas previas se indexan o se confunden con contenido publicado | Media | Medio | `noindex` + Access + sin sitemap/SDI; prueba de ausencia de `noindex` en producción |
| R-05 | El estado de SDI se corrompe o se pierde | Media | Medio | Rama dedicada, serialización, guardado solo tras éxito, comprobación de existencia ⟂ INFRA-001 |
| R-06 | Un build no determinista provoca notificaciones falsas de SDI | Media | Medio | F0-CA2; sin fechas de compilación en el HTML |
| R-07 | Incompatibilidades de versión (TS 7, Astro 7.4 beta, error de `npx sdi`) | Alta | Bajo | Versiones fijadas; TS 6; entrypoint directo; PR por versión mayor |
| R-08 | El presupuesto de 200 KB se supera por el interlineal o las tipografías | Media | Medio | Interlineal plegado; subconjuntos; medición en CI |
| R-09 | Varios agentes provocan conflictos en contratos o en el lockfile | Media | Medio | Carriles y reglas de §9 |
| R-10 | La heurística RD-010 da falsos positivos o negativos | Media | Bajo | Umbral configurable; revisión humana como respaldo |
| R-11 | Borradores legibles en el repositorio público de GitHub | Cierta | Medio | Exposición aceptada por el propietario (Q-10). |
| R-12 | Validación incompleta de referencias fuera de Gn 1–5 sin una tabla de versificación | Alta | Medio | Derivar los recuentos de la edición RV1909 elegida en INV-001 (Q-06). |
| R-13 | Independencia de la auditoría: esta SDD la redactó Claude Code, a quien #6 asignaba la auditoría independiente | Cierta | Medio | Auditorías completadas según la resolución del propietario (Q-03). |
| R-14 | Alcance desbordado (MCP, búsqueda, más libros) | Baja | Medio | Fuera de alcance explícito (§12) |

---

## 12. Fuera de alcance

Ampliar el MVP más allá de Gn 1–5; búsqueda; cuentas; MCP remoto y WebMCP (DEC-010: no son dependencia de la lectura humana); `/datos/v1/` (ruta reservada); base de datos, KV, D1 y R2; SSR o Worker con código (única excepción para la base D1 y el código: el panel privado, aparte del sitio, DEC-027 y [SDD-002](SDD-002-panel.md)); CMS; publicar contenido sin aprobación; desplegar a producción sin autorización; modificar el repositorio SDI.

---

## 13. Decisiones del propietario

| ID | Decisión del propietario |
|---|---|
| Q-01 | Los requisitos v0.1 son la base oficial. La cabecera de `docs/requisitos.md` se actualizará en otro PR. |
| Q-02 | En el sitio, los borradores se ven solo en una vista previa privada, con aviso visible, `noindex` y acceso restringido. Nunca se muestran en producción. |
| Q-03 | ChatGPT completó la auditoría arquitectónica y Claude completó la técnica. No habrá otra ronda para esta SDD. |
| Q-04 | Los comentarios se escriben en YAML. El formato se prueba con un comentario real en el corte Gn 1:1–5. |
| Q-05 | Las referencias a pasajes que aún no están disponibles en el sitio se muestran como texto sin enlace. |
| Q-06 | Los recuentos de versículos se obtienen de la edición digital de la RV1909 que se elija en PEND-05/INV-001. |
| Q-07 | El corte Gn 1:1–5 sustituye la propuesta de F3-0. |
| Q-08 | `/datos/v1/` queda fuera del MVP y la ruta se reserva. |
| Q-09 | El propietario revisa y fusiona el PR, y da un clic en el environment `production` antes de desplegar. Los agentes no fusionan. |
| Q-10 | El repositorio sigue público. El propietario acepta que los borradores se lean en GitHub. |
| Orden (§8) | Primero Génesis 1:1–5 de punta a punta, después Génesis 1 completo y primer lanzamiento (DEC-033). Luego se publica Génesis 2–5 por etapas. El primer corte requiere resolver PEND-01, PEND-02 y PEND-05. El MVP sigue siendo Génesis 1–5. |

---

## 14. Auditoría y aprobación

ChatGPT completó la auditoría arquitectónica y Claude completó la técnica. Con Q-03 queda cerrada la auditoría de esta SDD.

Tras la aprobación se registra la decisión en `docs/decisiones/registro.md` y se abren las tareas de F0.

## Resolución del propietario

Aprobada por el propietario el 2026-12-27

La aprobación autoriza F0 y F1a. El despliegue requiere autorización aparte.
