# Auditoría final · Génesis 1:26

**Veredicto:** datos y fuentes, listos tras la segunda ronda. Falta que termine el segundo lector limpio; hasta entonces no está listo para el propietario
**Afirmaciones:** 43 comprobadas, 5 con error en la primera ronda y ninguna en la segunda, 0 sin comprobar (lo que se leyó solo en parte está en «Cómo se leyó»)
**Lector limpio:** lo hace otra sesión. Primera ronda: 8 obligatorias, ya corregidas. Segunda ronda: en marcha
**Fecha:** 2026-12-29 · **Rama:** borradores/gn-1-26-27, sobre 185a77b, con los archivos aún sin commit

## Máquina

- `npm run validar` **falla** (código 1) por una frase de este artículo: ver Obligatorio 1.
- Prettier: bien. Todo sigue en `borrador`, y los campos de revisión están en `null`.
- Extensión: 1.512 palabras. La afirmación más larga tiene 53. Título, 57 caracteres; descripción, 147.
- Los textos propuestos aquí se probaron juntos en una copia aparte: el validador pasa y ninguno supera las 55 palabras.

## Obligatorio

1. **traducciones.0.afirmaciones.0 («Todas hablan de gobernar»): el validador la rechaza (RE-013).** «También se dice del rey Salomón» contiene la fórmula vaga «se dice». El dato es correcto. Texto propuesto (52 palabras):

   > El hebreo dice [[tr:wəyirdû]], «y dominen». Brown, Driver y Briggs, un diccionario de hebreo, da tres sentidos: tener dominio, gobernar y dominar. En [[ref:1Kgs.4.24]], el mismo verbo habla del rey Salomón. «Señorear», en la Reina-Valera 1909, la Biblia que se cita en esta página, es mandar en algo como su dueño.

2. **contexto.3 («Una duda muy antigua»): añade quiénes son los herejes.** El artículo dice «quienes creen en varios dioses». Bereshit Rabá 8:8 dice solo «the heretics» y no aclara en qué creen. El brief (E5) lo decía bien. Además, «imagina» juzga el relato. Texto propuesto (36 palabras):

   > Bereshit Rabá, un antiguo comentario judío al Génesis, cuenta que Moisés, al escribir este versículo, preguntó a Dios por qué daba un argumento a los herejes. Dios respondió: escríbelo, y quien quiera equivocarse, que se equivoque.

3. **otrasLecturas.1 («A la asamblea del cielo»): quita dos matices de las fuentes.** Skinner escribe «probably the ultimate explanation has to be sought in a pre-Israelite stage»; el artículo dice «cree que la frase viene». La NABRE dice «in the ancient Near East, and sometimes in the Bible»; el artículo omite la Biblia y la idea parece solo pagana. Texto propuesto (54 palabras):

   > Para Skinner es la explicación más natural: Dios delibera con su corte, como en [[ref:1Kgs.22.19]]. Cree probable un origen más antiguo, con varios dioses. La NABRE, una Biblia católica en inglés, dice que en el antiguo Oriente Próximo, y a veces en la Biblia, se imaginaba a Dios al frente de una asamblea.

4. **otrasLecturas.3 («A su Palabra y su Sabiduría»): la razón está cambiada.** El artículo dice que hablar como si necesitara ayuda muestra la dignidad del ser humano. Teófilo (II, 18) dice que Dios indica esa dignidad con sus palabras, y la explica porque es la única obra que considera digna de sus manos. Lo de la ayuda es otro punto, que empieza con «Moreover». Texto propuesto (36 palabras):

   > Teófilo de Antioquía, obispo del siglo II, dice que estas palabras muestran la dignidad del ser humano. Dios habla como si necesitara ayuda, pero se lo dice solo a su propia Palabra y a su Sabiduría.

5. **otrasLecturas.14 («No: lo que se es y lo que se recibe»): Calvino no habla de autores antiguos.** Dice que distinguen las dos palabras «the greater part, and nearly all» los intérpretes. Quien habla de los primeros siglos es Skinner («patristic»). El error viene del brief (E34): hay que corregir los dos. Texto propuesto (45 palabras), con la misma idea en `atribucion`: «Autores cristianos antiguos, según John Skinner, y casi todos los intérpretes, según Juan Calvino; ninguno de los dos lo comparte».

   > Así las separaban autores cristianos antiguos, según Skinner, y casi todos los intérpretes, según Calvino: «imagen» es la naturaleza humana y «semejanza», lo que Dios añade como regalo. Ninguno de los dos lo comparte. Skinner dice que el hebreo no da base para esa diferencia.

## Opcional

1. **notasLinguisticas.4 («O gobernar también el suelo»):** «no ve ningún error» hace responder a Nahmánides a una duda que él no trata. Poner: «Nahmánides explica «toda la tierra» tal como está en el hebreo. Entiende que el encargo incluye el suelo mismo: arrancar, cavar y sacar cobre y hierro.»
2. **notasLinguisticas.0 («De «hagamos» a «creó»»):** Rashi habla de herejes y compara «creó» con «crearon». Más exacto: «Rashi dice que ese singular es la respuesta a los herejes que vean aquí a varios creadores.»
3. **otrasLecturas.0 («A los ángeles»):** la razón de Rashi queda encogida: el parecido podía dar celos a los ángeles, y la consulta enseña humildad. Poner: «Rashi dice que Dios los consultó por humildad: el ser humano se les parece y podían tener celos. No le ayudaron.» El resto queda igual (55 palabras en total).
4. **otrasLecturas.13, subtítulo:** para van Wolde, la imagen «hace presente» a Dios; representarlo con los actos es la semejanza (p. 47). Poner: «No: hacer presente a Dios y gobernar con él».
5. **preguntas.1 («¿Génesis 1:26 habla de la Trinidad?»):** Rashi responde a «los herejes», sin nombrar la Trinidad. Poner: «Rashi, frente a quienes vean aquí a varios creadores, señala que el versículo siguiente dice «creó», en singular.»
6. **contexto.1 («Una orden solo para él»):** en Nahmánides, la superioridad es la causa de la orden propia, no su consecuencia. Poner: «Tiene la suya propia, porque está muy por encima de ellos.»
7. **contexto.4 («Una versión distinta para un rey»):** la edición dice «multiple powers». Más cerca: «así nadie pensaría en varios poderes divinos». Y «el rey Ptolomeo de Egipto» ayuda a situarlo.
8. **otrasLecturas.6 («A sí mismo, con todos sus poderes»):** «no por cortesía» repite la palabra usada para Rashi. La fuente dice «not reverentiae causa»: «no por respeto».
9. **Extensión:** 1.512 palabras, algo por encima de las 1.500 de la guía. No obliga a cortar.

## Bien, no tocar

- **Hebreo y recuentos** (`hebreo.ts --biblia`): «hagamos», 2.625 apariciones del verbo; dəmût, 25, de ellas 16 en Ezequiel (solo 23:15 queda fuera de las visiones); «dominen», yusivo plural; ʾādām, singular; dos partículas distintas y sin «y» entre ellas; el mismo verbo en 1 Reyes 5:4 hebreo (4:24 en español).
- **Citas de la RV1909** (`pasaje.ts`): exactas todas las que van entre comillas, y los números de versículo.
- **Las siete Biblias** dicen la expresión citada. Las notas de la NVI y la NTV sobre la versión siríaca son ciertas.
- **Neutralidad:** las nueve lecturas de la primera pregunta llevan su razón, y las objeciones van juntas y con nombre. La pregunta de la Trinidad pone dos voces a cada lado.
- **Cuadro:** cada autor está en la lectura que sigue. Gesenius no entra, porque es obra de consulta.
- **Presentaciones:** todas aparecen la primera vez. **Referencias cruzadas:** las diez notas son ciertas.
- **Filón, Gesenius, Saadia, Rabí Ami, Henry, y Keil y Delitzsch** están bien contados.

## Cómo se leyó

- **Pasaje entero, en navegador:** Rashi, Ibn Ezra, Nahmánides, Rashbam, Bereshit Rabá 8:1-8 y Meguilá 9a:10-13 (API de Sefaria, edición del registro); Skinner, sobre 1:26-27 (Gutenberg); Filón, §§ 69 y 72-75 (Perseids); van Wolde, pp. 42-45 y 47-48 (visor del PDF).
- **Citas literales cortas (WebFetch):** Calvino, Henry, Keil y Delitzsch, Teófilo II, 18, notas de la NABRE, Gesenius § 124 g, nota (Wikisource), las cinco Biblias de Bible Gateway, El libro del Pueblo de Dios y el DLE.
- **En local:** BDB (pp. 9, 198, 793, 853, 921 y 943), OSHB y RV1909.
- **No comprobado directamente:** la p. 46 de van Wolde y la frase de Calvino sobre «imagen» sin «semejanza» en 1:27 (se aceptan por la auditoría del brief, que leyó el pasaje entero); los cortes de página impresa de Skinner; el texto griego de los Setenta, que el artículo cita a través de Skinner. No se repitieron las búsquedas de Ubersuggest.

## Presentaciones nuevas

- **Saadia Gaón, «rabino de los siglos IX y X»:** correcto. Nació probablemente en 882 y murió en 942; fue gaón de Sura ([Stanford Encyclopedia of Philosophy](https://plato.stanford.edu/entrieS/saadya/)).
- **Rabí Ami, «maestro judío del siglo III»:** correcto. Tercera generación de maestros de Palestina, siglo III ([Jewish Encyclopedia](https://jewishencyclopedia.com/articles/1395-ami)). Seguía activo después del año 279 ([Wikipedia](https://en.wikipedia.org/wiki/Rabbi_Ammi)); ninguna de las dos da año de muerte.
- La tradición «judía» encaja en los dos.

## Para el propietario

- **Qué leer primero:** «Lo más discutido» y las lecturas de «¿A quién le dice Dios «hagamos»?».
- **Fuentes nuevas:** ninguna. Las 25 siguen sin verificar por una persona.
- **Decisión:** aprobar o cambiar las filas de Saadia Gaón y Rabí Ami. Sin eso, la pieza no se puede aprobar.

## Segunda ronda

**Fecha:** 2026-12-29. Se comprobó solo lo cambiado desde la primera ronda, abriendo otra vez las fuentes. La numeración de arriba es la de la primera ronda. El lector limpio lo hace otra sesión: la primera ronda dejó 8 obligatorias, ya corregidas, y la segunda está en marcha.

**Máquina:** `npm run validar` pasa. Prettier, bien (sin el complemento de Astro, que aquí no está instalado y no afecta a estos archivos). Todo sigue en `borrador`. 1.569 palabras; la afirmación más larga tiene 55.

**Obligatorio de la primera ronda:** los cinco puntos están resueltos, y también el extracto E34 del brief.

**Obligatorio nuevo:** ninguno.

**Comprobado contra la fuente:**

- **otrasLecturas.0 («A los ángeles»):** Rashi dice que el ser humano se parece a los ángeles, que podían envidiarlo, que por eso Dios los consultó, que eso enseña humildad y que no ayudaron. Ibn Ezra: «We, rather than the earth and water». Rashbam cita 1 Reyes 22, Isaías 6:8 y Job 1:6.
- **otrasLecturas.6 («A sí mismo, con todos sus poderes»):** Keil y Delitzsch dicen que el plural no es «reverentiae causa», sino por la plenitud de los poderes. Añaden que contiene «the truth that lies at the foundation of the trinitarian view», y que esos poderes aparecen cada vez más claros como personas. «Tienen algo de razón» y «se muestran más tarde como personas» lo cuentan bien.
- **otrasLecturas.9 («Qué se responde a estas lecturas»):** Skinner dice que la Trinidad es «entirely unknown to the Old Testament», y que ni el plural de los edictos reales ni el de deliberación encajan con el hebreo. Se apoya en Dillmann, pero lo hace suyo («has shown»).
- **otrasLecturas.14 («No: lo que se es y lo que se recibe»):** cada nombre dice ya lo suyo. Skinner habla de lo «patristic»; Calvino, de «the greater part, and nearly all». Skinner: «The Hebrew affords no basis».
- **contexto.3 («Una duda muy antigua»):** «con ese plural» es correcto y ya no se dice quiénes son los herejes.
- **contexto.4 («Una versión distinta para un rey»):** «King Ptolemy of Egypt» y «multiple powers», correctos.
- **otrasLecturas.1, otrasLecturas.3, notasLinguisticas.0 y 4, contexto.1 y preguntas.1:** recogen los matices pedidos.
- **Notas:** en Isaías 6 los serafines están ante Dios y en Job 1:6 se presentan los «hijos de Dios». Las dos son ciertas.

**Opcional (probado en una copia: el validador pasa):**

1. **contexto.4:** la explicación no es una nota. Va intercalada en la traducción del Talmud. Poner (50 palabras en total): «La edición moderna que se cita explica que así nadie pensaría en varios poderes divinos.»
2. **otrasLecturas.14:** «Ninguno de los dos» puede referirse a los autores antiguos y a los intérpretes. Poner: «Ni Skinner ni Calvino lo comparten.» (45 palabras en total)
3. **contexto.3, solo `atribucion`:** en 8:8, Rabí Shmuel bar Najmán habla en nombre de Rabí Yonatán. Poner: «Rabí Shmuel bar Najmán, en nombre de Rabí Yonatán, en Bereshit Rabá».
4. **Extensión:** 1.569 palabras, por encima de las 1.500 de la guía. No obliga a cortar.

**Cómo se leyó:** Skinner, los párrafos enteros sobre 1:26-27, en navegador. Rashi, Rashbam, Ibn Ezra, Nahmánides, Bereshit Rabá 8, Meguilá 9a, Keil y Delitzsch, Calvino y la NABRE, con citas literales cortas.

## Respuesta de quien redactó (2026-12-29)

Se aplicó lo obligatorio y casi todo lo opcional de las dos rondas y de los dos lectores limpios. No se cambió la `atribucion` de contexto.3 para no sumar otro nombre sin presentación.

Después de la segunda ronda se reescribió «A su Palabra y su Sabiduría», porque el lector no supo qué son. El dato nuevo (Teófilo II, 10) lo leyó quien redactó, en cita literal; falta que otra sesión lo compruebe.

## Contraste de las frases retocadas (2026-12-29)

Otra sesión, que no redactó, comparó con sus fuentes las frases cambiadas después de la segunda ronda. Cinco estaban bien. Se corrigieron dos, sin fuentes nuevas:

- **«A los ángeles»:** Ibn Ezra nombra la tierra y el agua, no solo la tierra.
- **«Una versión distinta para un rey»:** la edición da dos motivos. Faltaba el segundo: que nadie pensara en un Dios con forma humana.
