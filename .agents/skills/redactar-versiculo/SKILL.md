---
name: redactar-versiculo
description: Redacta el comentario de un versículo de Versículo Interlineal a partir de un brief ya auditado y entrega los datos del repo en borrador (comentario YAML, ficha, fuentes, referencias cruzadas y, si faltan, glosas y léxico). Úsala cuando pidan escribir, redactar o convertir en datos un versículo o un rango. No audita ni aprueba.
---

# Redactar un versículo

Lee antes el [flujo editorial](../references/flujo-editorial.md) y la [guía editorial](../../../docs/guia-editorial.md). Modelo de tono y estructura: `content/comentarios/genesis/1/versiculos/1.yaml`.

## 1. Entrada

- `editorial/<OSIS>/brief.md` con `auditoria-brief.md` sin nada obligatorio pendiente. Si falta la auditoría, para y pídela.
- **Solo se afirma lo que sostiene un extracto auditado.** Si al escribir hace falta algo más, no lo añadas: anótalo y devuélvelo al brief.

## 2. Escribir

- Sigue las secciones, la extensión y el tono de la guía. Empieza por «En pocas palabras»: si no puedes decirlo en dos o tres frases, todavía no está claro.
- El subtítulo adelanta la respuesta. Al leer solo los subtítulos se tiene que entender el artículo.
- En «Otras lecturas», agrupa con `pregunta` y nombra en `autores` a quienes siguen cada lectura. La página numera y arma sola el cuadro «Quién lo lee cómo». El orden no sugiere cuál es mejor.
- «Por qué tu Biblia dice eso» lleva solo las Biblias que comprobó la auditoría. Explica el hebreo; no juzgues traducciones ni supongas motivos.
- No copies frases del brief: sus notas le hablan a quien redacta, no al lector.
- Al resumir un extracto no pierdas el matiz ni añadas nada: ni un número («da dos razones»), ni un motivo, ni un «siempre».
- Si una frase interpreta un pasaje, lleva autor. Con solo `refs` se cuenta lo que el pasaje dice, no lo que significa.
- Presenta a cada autor la primera vez con el texto de [presentaciones](../references/presentaciones.md).
- Reparte las afirmaciones entre las fuentes que las sostienen. Cita solo las que comprobó la auditoría.

## 3. Archivos

Formato y ejemplos en [formato-datos.md](formato-datos.md).

| Archivo | Cuándo |
|---|---|
| `content/comentarios/genesis/1/versiculos/6.yaml` | siempre |
| `content/fichas/Gen.1.6.json` | siempre |
| `data/referencias/Gen.1.6--<destino>.json` | una por referencia, con `nota` |
| `data/fuentes/<id>.json` | solo fuentes nuevas |
| `content/glosas/Gen.1.6.json` y `data/lexico/<lema>.json` | si `hebreo.ts` dice que faltan |

Todo en `borrador`, con los campos de revisión y verificación en `null`. No toques otros versículos.

## 4. Comprobar

```bash
npm run validar && npm run format:check
node .agents/skills/references/scripts/lectura.ts Gen.1.6 --medidas
node .agents/skills/references/scripts/lectura.ts Gen.1.6
```

- Lee la salida del último comando de arriba abajo, como en el celular, y reescribe lo que no se entienda a la primera.
- Entrega diciendo qué ejecutaste y qué salió, las medidas, las fuentes nuevas y lo que dejaste fuera. Lo audita otra sesión con `auditar-versiculo`.
