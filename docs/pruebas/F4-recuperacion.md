# F4 · Recuperación en HTML con preguntas reales

Prueba de aceptación de F4 ([SDD-001 §8.2](../sdd/SDD-001-arquitectura-mvp.md#82-fases)). Comprueba que un asistente que solo lee HTML, sin ejecutar scripts, encuentra la respuesta, la cita exacta y la fuente.

## Cómo se hace

`tests/dist/recuperacion.test.ts` recorre `dist/` como lo haría un agente:

1. Abre `llms.txt` y sigue el enlace de Génesis 1.
2. En el capítulo, sigue el enlace «Comentario» del versículo.
3. Quita scripts y marcado, y busca la respuesta en el texto que queda.

Corre en el check `dist`, con la compilación de prueba, porque los comentarios siguen en borrador. El registro del check muestra cada pregunta con lo que encontró.

## Preguntas

Las preguntas de los lectores salen del estudio de búsquedas de Génesis 1:1–5. Las demás comprueban la cita y la gramática.

| Pregunta | Qué se exige | Fuente que se encuentra |
|---|---|---|
| ¿Qué dice Génesis 1:1? | El texto exacto y el nombre de la edición | Reina-Valera 1909, ortografía actualizada |
| ¿Qué dice Génesis 1:3? | El texto exacto y el nombre de la edición | Reina-Valera 1909, ortografía actualizada |
| ¿Qué forma verbal es «creó» en 1:1? | *bārāʾ*, verbo Qal perfecto, 3.ª m. sg. | OSHB, análisis derivado |
| ¿«Elohim» es singular o plural en 1:1? | *ʾĕlōhîm*, sustantivo masculino plural | OSHB, análisis derivado |
| ¿Qué forma verbal es «sea» en 1:3? | *yəhî*, verbo Qal yusivo, 3.ª m. sg. | OSHB, análisis derivado |
| ¿Quién creó a Dios? | La respuesta del comentario | Skinner, pp. 7 y 41-47; Teófilo, II, 4 y II, 10 |
| ¿Qué significa Elohim? | La respuesta del comentario | Brown, Driver y Briggs, s. v. אֱלֹהִים; Gesenius, § 124 g |
| ¿Qué significa Bereshit? | La respuesta del comentario | Brown, Driver y Briggs, s. v. רֵאשִׁית; Skinner, p. i |
| ¿A qué luz se refiere Génesis 1:3? | La respuesta del comentario | Keil y Delitzsch, sobre 1:3; Agustín, XI, 7 y XI, 9 |
| ¿Cómo había luz si el sol aparece el cuarto día? | La respuesta del comentario | Calvino, sobre 1:3; Scofield, nota a 1:3; Kline, «Temporal Recapitulation» |
| ¿Cómo es «sea la luz» en hebreo? | La respuesta del comentario | OSHB, Génesis 1:3; Gesenius, § 109 |

En las seis últimas la prueba compara la página con el YAML del comentario: mismo texto, mismas obras y mismos lugares. Un cambio editorial no la rompe si la página lo refleja. Quitar o reformular una de esas preguntas sí obliga a actualizar la prueba.

## Resultado

Las once pasan desde la primera ejecución, el 2026-12-28.

La prueba mostró un defecto que no se veía en pantalla. En la ficha de hebreo, el texto sin marcado salía pegado: «creóbārāʾAnálisis gramatical». Se añadieron espacios entre los campos, que no cambian el diseño, y la prueba ahora los exige.

## Límites

- No mide qué responde un asistente concreto ni si un buscador muestra la página. Eso solo se puede ver con el sitio publicado.
- Que la página coincida con el dato no dice que el dato sea correcto. Las fuentes siguen pendientes de verificación por una persona (RE-021).
- Repetir estas preguntas al ampliar a Génesis 1 completo.
