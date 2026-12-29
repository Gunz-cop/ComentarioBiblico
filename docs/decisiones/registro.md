# Decisiones compartidas

Última actualización: 2026-12-28.

| ID | Tema | Decisión | Estado | Autoridad / origen | Referencia |
|---|---|---|---|---|---|
| DEC-001 | Alcance | MVP Génesis 1–5; evolución gradual | Aprobada | Propietario | `docs/requisitos.md` |
| DEC-002 | Enfoque | Neutral, didáctico, con atribución de lecturas diferentes | Aprobada | Propietario | `docs/requisitos.md` |
| DEC-003 | Texto base | Reina-Valera 1909; edición y licencia digital por verificar | Aprobada con verificación pendiente | Propietario | RL-001 a RL-003 |
| DEC-004 | Interlineal | Hebreo, tokens, morfología, transliteración, glosas revisadas | Aprobada | Propietario | Sección 6 |
| DEC-005 | Lectura | Capítulo como experiencia principal; versículos individuales con contenido sustancial | Aprobada | Propietario | RF-024 a RF-032 |
| DEC-006 | Arquitectura | Astro SSG, contenido versionado en Git, validación tipada, sin base de datos en MVP | Aprobada conceptualmente | Propietario | Secciones 2, 7 y 10 |
| DEC-007 | Revisión | IA propone borradores; propietario aprueba antes de publicar | Aprobada | Propietario | Secciones 8 y 9 |
| DEC-008 | Roles | Propietario decide; ChatGPT consulta/audita; Codex y Claude Code implementan y aportan arquitectura | Aprobada | Propietario | `README.md` de este directorio |
| DEC-009 | SDI | Integración desde el inicio del proyecto | Intención aprobada; diseño pendiente | Propietario | `docs/arquitectura-y-referencias.md` |
| DEC-010 | Agent-native | Diseño para agentes desde el inicio | Intención aprobada; contratos pendientes | Propietario | `docs/arquitectura-y-referencias.md` |
| DEC-011 | Stack MVP | Astro 7 estático, Node 24 LTS, TS 6 compatible, Zod, Tailwind 4 para UI + CSS nativo editorial, sin islas, Vitest/Playwright/axe, GitHub Actions, Cloudflare Workers Static Assets sin SSR ni BD | Aprobada | Propietario, 2026-10-13 | [ADR-001 / Issue #2](https://github.com/Gunz-cop/ComentarioBiblico/issues/2) |
| DEC-012 | Persistencia SDI | Usar el SDI externo oficial, ejecutado tras deploy; estado persistente en rama dedicada, con serialización y controles de integridad; detalles operativos en SDD | Aprobada en principio; detalles pendientes | Propietario, 2026-10-13 | [ADR-001 / Issue #2](https://github.com/Gunz-cop/ComentarioBiblico/issues/2), [SDI](https://github.com/Gunz-cop/SDI) |
| DEC-013 | Interlineal: maqaf | Cada palabra es la unidad de análisis morfológico; la unión por maqaf (`־`) se conserva visible en la lectura hebrea (p. ej. `עַל־הָאָרֶץ`). El contrato de datos distinguirá palabra analizable, token gráfico y segmentos morfológicos. No autoriza resegmentar ni modificar el corpus fuente; los detalles técnicos se especifican y validan aparte | Aprobada (regla conceptual); contrato de datos pendiente | Propietario, 2026-10-13 | [PR #12, comentario 6157488991](https://github.com/Gunz-cop/ComentarioBiblico/pull/12#issuecomment-6157488991), [Issue #8](https://github.com/Gunz-cop/ComentarioBiblico/issues/8) |
| DEC-014 | Arquitectura del MVP | SDD-001 aprobada para F0 y F1a. El despliegue requiere autorización aparte | Aprobada | Propietario, 2026-12-27 | [SDD-001](../sdd/SDD-001-arquitectura-mvp.md), [Issue #6](https://github.com/Gunz-cop/ComentarioBiblico/issues/6) |
| <a id="dec-015"></a>DEC-015 | Corpus hebreo | Texto hebreo y morfología de OSHB, con parches documentados. TAHOT se usa exclusivamente como control externo y queda fuera del repositorio. | Aprobada | Propietario, 2026-12-27 | [INV-001](../investigaciones/INV-001-fuentes.md), [#7](https://github.com/Gunz-cop/ComentarioBiblico/issues/7) |
| <a id="dec-016"></a>DEC-016 | Transliteración | SBL académica, separada de la guía de lectura. El nombre divino se translitera YHWH. | Aprobada | Propietario, 2026-12-27 | [INV-001](../investigaciones/INV-001-fuentes.md), [#7](https://github.com/Gunz-cop/ComentarioBiblico/issues/7) |
| <a id="dec-017"></a>DEC-017 | Edición RV1909 | RV1909 de eBible.org con ortografía actualizada y el original intacto. «Criar» pasa a «crear» en contextos de creación, con nota en Gn 1:1. Se conservan los nombres propios de 1909. Nombre visible «Reina-Valera 1909, ortografía actualizada». | Aprobada | Propietario, 2026-12-27 | [INV-001](../investigaciones/INV-001-fuentes.md), [#7](https://github.com/Gunz-cop/ComentarioBiblico/issues/7) |
| <a id="dec-018"></a>DEC-018 | Diseño | Base visual de la rama `diseno/ux-002-alternativas` en `final-capitulo.html` y `final-comentario.html`. El capítulo reúne texto, ficha de hebreo y enlaces. El comentario tiene página propia. Los datos conservan los acentos de cantilación y la vista los oculta. Cierra PEND-04. El propietario aprueba también las portadas de Inicio, Antiguo Testamento y Génesis de UX-002 y autoriza F3b, parte 1 (páginas del silo). El 2026-12-28 autoriza F3b, parte 2 desde 4869e16 (#27), con portadas por afirmaciones, artículos, institucionales y datos de Génesis 1:1 en borrador. Sin aprobación editorial, publicación ni despliegue. | Aprobada | Propietario, 2026-12-27 | [UX-002, #23](https://github.com/Gunz-cop/ComentarioBiblico/pull/23) |
| <a id="dec-019"></a>DEC-019 | Silo | Inicio, testamento, libro, capítulo y versículo son clusters. Primero los enlaces y debajo el texto editorial neutral con fuentes. Las direcciones siguen la jerarquía y terminan con palabras que la gente busca. | Aprobada | Propietario, 2026-12-27 | [Reglas SEO](../seo.md), [requisitos §4](../requisitos.md#4-arquitectura-de-información-y-urls) |
| <a id="dec-020"></a>DEC-020 | Identidad del sitio | Versículo Interlineal. Dominio adquirido `versiculointerlineal.com`, con dirección canónica https://versiculointerlineal.com sin www. Cierra PEND-10. | Aprobada | Propietario, 2026-12-28 | [Requisitos §12](../requisitos.md#12-decisiones-pendientes) |
| <a id="dec-021"></a>DEC-021 | Estilo editorial | Se aprueban la guía editorial y la tabla de presentaciones. Cada fila nueva requiere aprobación del propietario. El mismo día, el propietario aprobó por escrito 17 filas nuevas de la tabla y, después, la fila «Biblia hebrea». El 2026-12-29 aprobó las filas de Saadia Gaón y Rabí Ami, y después la de Julius Wellhausen. La guía cumple RE-040 y resuelve esa parte de BL-05. PEND-08 se cierra después con DEC-022. Los comentarios, las glosas y las fuentes siguen en borrador y sin verificar. | Aprobada | Propietario, por escrito el 2026-12-28 (hora de Costa Rica) | [Guía editorial](../guia-editorial.md), [presentaciones](../../.agents/skills/references/presentaciones.md), [RE-040](../requisitos.md#85-estilo), [BL-05](../sdd/SDD-001-arquitectura-mvp.md#10-bloqueantes) |
| <a id="dec-022"></a>DEC-022 | Agrupación de Génesis 1–5 | 77 artículos para los 138 versículos: uno por versículo cuando da para uno solo y, si no, un rango con sus vecinos. Génesis 2:4 queda entero al inicio del segundo relato, sin afirmar que esa lectura sea la correcta. Cierra PEND-08 y BL-05. | Aprobada | Propietario, por escrito el 2026-12-28 (hora de Costa Rica) | [Agrupación](../agrupacion-genesis-1-5.md) |
| <a id="dec-023"></a>DEC-023 | Secciones que diferencian al sitio | Cada artículo puede sumar dos secciones. «Por qué tu Biblia dice eso»: una palabra del versículo, cómo la ponen varias Biblias en español y qué dice el hebreo que explica la diferencia, sin decir cuál traduce mejor. «Quién lo lee cómo»: un cuadro corto arriba del artículo con la lectura de cada autor y su tradición. Las dos son opcionales. No aprueba ningún texto, autor ni fuente. | Aprobada; implementada en [#42](https://github.com/Gunz-cop/ComentarioBiblico/pull/42) | Propietario, por escrito el 2026-12-28 (hora de Costa Rica) | [Guía editorial](../guia-editorial.md) |
| <a id="dec-024"></a>DEC-024 | Agentes y buscadores | Para las IA: cada artículo también en Markdown, un índice para buscar por cita y la señal de uso para IA en `robots.txt`. El MCP queda para después del lanzamiento. Para Google: el sitemap se envía por Search Console, con la fecha real de cada cambio, y se mide cuánto tarda en indexar. No se usa la Indexing API, que [Google limita](https://developers.google.com/search/apis/indexing-api/v3/using-api) a ofertas de empleo y transmisiones en vivo. | Aprobada; parte de los agentes en [#41](https://github.com/Gunz-cop/ComentarioBiblico/pull/41); el envío a Google, tras el lanzamiento | Propietario, por escrito el 2026-12-28 (hora de Costa Rica) | [SDD-001 §7.4](../sdd/SDD-001-arquitectura-mvp.md#74-google-search-console-dec-024) |
| <a id="dec-025"></a>DEC-025 | Tradición de autores y obras | John Skinner, Paul H. Seely, Vern S. Poythress, Ellen van Wolde y Robert Holmstedt llevan la etiqueta «académica» en «Quién lo lee cómo». La etiqueta describe el tipo de obra citada, no la fe del autor. NABRE figura como cristiana. JPS, Bereshit Rabá y Targum Neofiti, como judías. No verifica sus fuentes ni aprueba los artículos que los citan. | Aprobada | Propietario, por escrito el 2026-12-28 (hora de Costa Rica) | [Presentaciones](../../.agents/skills/references/presentaciones.md), [DEC-023](#dec-023) |
| <a id="dec-026"></a>DEC-026 | Opciones de glosa en Génesis 1 | (1) 1:27, «macho» y no «varón». (2) 1:26 y 1:27, «ser humano» y no «hombre». (3) 1:21, «monstruos marinos» y no «ballenas». (4) 1:30, «aliento vivo» y no «vida». (5) 1:9 y 1:10, «lo seco» y no «tierra seca». (6) 1:24 a 1:26, «animal rastrero» y no «reptil». (7) Desde 1:11, «según clase suya» y no «especie». (8) 1:22, 1:28 y 1:29, «vosotros», como la Reina-Valera 1909. (9) 1:26, «a imagen nuestra», aunque también cabe «en». Aprueba estas opciones, no la revisión de los 31 versículos: las glosas siguen en borrador y sin revisor. | Aprobada | Propietario, por escrito el 2026-12-28 (hora de Costa Rica) | [Glosas](../../content/glosas) |
| <a id="dec-027"></a>DEC-027 | Panel privado y contador propio | (1) Las personas se cuentan con una cookie propia sin identificador y sin aviso al entrar, explicada en la página de privacidad. (2) Se cuentan las lecturas de la copia para IA, que se junta bajo `/agentes/` antes del lanzamiento. (3) El panel vive en un Worker aparte con su base D1, y el sitio sigue estático. Es la única excepción a DEC-006 y a SDD-001 §12. (4) Se construye con F5. Incluye la tarjeta «¿Qué día conviene publicar?» y no usa estadísticas de Cloudflare. No autoriza a crear recursos, implementar ni desplegar. | Aprobada; especificación por revisar | Propietario, por escrito el 2026-12-28 (hora de Costa Rica) | [SDD-002](../sdd/SDD-002-panel.md) |

## Propuestas abiertas

| ID | Propuesta | Estado | Siguiente acción |
|---|---|---|---|
| PROP-001 | Tailwind CSS 4, CSS moderno y TypeScript estricto | Aprobada en DEC-011 | Concretar versiones y configuración en SDD |
| PROP-002 | HTML sin JS como superficie primaria; JSON estructurado y posible MCP/WebMCP | Aprobada en DEC-024, salvo el MCP, que se valora después del lanzamiento | Especificar contratos y pruebas agent-native |
| PROP-003 | Integrar SDI tras despliegue confirmado | Aprobada en DEC-012 | Diseñar recuperación, escritura y fallos de estado en SDD |
| PROP-004 | UI editorial con modos de lectura y estudio | Propuesta de UX | Benchmark y prototipo antes de aprobar |

## Plantilla para nuevas decisiones

```md
### DEC-XXX — Título
- Fecha:
- Estado: propuesta | aprobada | rechazada | supersedida
- Proponente:
- Contexto y problema:
- Opciones evaluadas:
- Recomendación y desacuerdos:
- Decisión del propietario:
- Consecuencias y riesgos:
- Evidencia / enlaces:
- Sustituye a (si aplica):
```
