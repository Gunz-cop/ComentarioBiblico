---
name: preparar-brief-versiculo
description: Prepara el brief de un versículo de Versículo Interlineal antes de redactar su comentario. Reúne palabras clave y preguntas reales de Ubersuggest, los datos hebreos del repo, las fuentes con localizador, las lecturas que hay que presentar y las referencias cruzadas. Úsala cuando pidan un brief, empezar un versículo nuevo o investigar un pasaje. No redacta el artículo.
---

# Preparar el brief de un versículo

Lee antes el [flujo editorial](../references/flujo-editorial.md). El resultado es `editorial/<OSIS>/brief.md`, con la [plantilla](plantilla-brief.md). El brief da datos e instrucciones; no trae párrafos terminados.

## 1. Comprobar el estado

- Mira si el versículo ya tiene comentario, ficha, glosas o un rango que lo contenga (`content/`), y si hay un PR abierto que lo toque.
- Lee los artículos de los versículos vecinos. Anota qué explican ya, para enlazarlo y no repetirlo.

## 2. Hebreo

```bash
node .agents/skills/references/scripts/hebreo.ts Gen.1.6
```

- Pega la tabla en el brief. Si dice que faltan el interlineal, las glosas o el léxico, anótalo en «Bloqueos»: sin interlineal no se pueden analizar palabras.
- Para recuentos de toda la Biblia, clona `openscriptures/morphhb` en el commit de `data/fuentes/oshb.json` y añade `--biblia <carpeta>/wlc`.
- Marca las tres a seis palabras o construcciones que cambian cómo se entiende la frase.

## 3. Búsquedas

Con Ubersuggest, en español y México (`locId` 2484), como en las tablas anteriores:

1. `google_suggestions` con la cita («genesis 1 6») y la palabra clave del versículo. De ahí salen las preguntas.
2. `match_keywords` o `keyword_overview` para el volumen y la dificultad de las que sirven.
3. `serp_analysis` de la cita, sin `refresh`, para ver qué ofrecen los tres primeros resultados.

- Busca también el sinónimo popular. La gente puede escribir una palabra que la RV1909 no usa.
- Descarta lo que tiene otra intención: canciones, dibujos para colorear, marcas.
- Elige una palabra principal, de dos a cuatro secundarias y de tres a cinco preguntas. Cada pregunta indica si trae volumen o si solo aparece en el autocompletado.

## 4. Fuentes

Orden de preferencia: verificada por el propietario, registrada en `data/fuentes/`, nueva. En [fuentes habituales](../references/fuentes-habituales.md) está cómo abrir cada una.

- Abre cada fuente y lee el pasaje. Copia un extracto corto que sostenga la idea y su localizador exacto.
- Anota cómo la leíste: pasaje entero, extracto, traducción o a través de otra obra. Si solo la conoces por otro autor, la fuente es ese autor.
- **Una fuente nueva le cuesta tiempo al propietario.** Entra solo si aporta una lectura o un dato que ninguna registrada tiene. Lo normal es ninguna y el tope orientativo es tres. Escribe por qué hace falta.
- Antes de buscar fuera, mira qué otras fuentes registradas comentan el versículo.
- Si una lectura conocida no tiene fuente que puedas abrir, queda en «Lo que falta». No se rellena.

## 5. Lecturas y referencias

- Formula las preguntas que el versículo deja abiertas. Para cada una, quién responde qué. **Cada autor lleva su propia razón:** dos autores pueden llegar a lo mismo por caminos distintos, y juntarlos bajo una razón común es el error más fácil. Incluye lecturas judías, cristianas antiguas, de la Reforma y académicas cuando existan, y también las que se contradicen.
- Propón de seis a doce referencias cruzadas, cada una con tipo (`cita`, `alusion`, `paralelo`, `tematica`) y una nota de una frase que diga por qué está.

- Cada pregunta del cuadro «Quién lo lee cómo» necesita dos lecturas con autores. Mira la tradición de cada autor en [presentaciones](../references/presentaciones.md). Si falta su fila o no encaja en una sola tradición, propónlo en «Bloqueos».

## 6. Por qué tu Biblia dice eso

- Abre el versículo en varias Biblias en español, una por una, en la página de cada una ([cómo llegar](../references/fuentes-habituales.md)). Anota la palabra o expresión que cambia, hasta 6 palabras, nunca el versículo.
- Elige la palabra que más cambia y busca en los extractos qué dice el hebreo que lo explica.
- Si no cambia nada que ayude al lector, escribe «Se omite» y el motivo.

## 7. Cerrar

- Propón título, descripción y final de la dirección según [docs/seo.md](../../../docs/seo.md).
- Comprueba que cada afirmación prevista y cada pregunta apunta a un extracto que de verdad la responde, y que ningún extracto sobra.
- Comprueba que el plan cumple lo que prometen el título y la descripción.
- Entrega el brief y para. Lo audita otra sesión con `auditar-brief-versiculo`.
