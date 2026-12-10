# job-helper

Asistente personal para la búsqueda de empleo en IA: guarda las ofertas que mejor encajan con mi perfil, responde preguntas sobre ellas en lenguaje natural y prepara el CV y la carta de presentación de la oferta que elijo.

| | |
| --- | --- |
| Repositorio | [github.com/maria-osi/job-helper](https://github.com/maria-osi/job-helper) |
| Vídeo de la presentación | [youtu.be/h6NdGAAqfaA](https://youtu.be/h6NdGAAqfaA) |

## El problema

Buscar trabajo es repetitivo: leer decenas de ofertas, decidir cuáles encajan con mi stack y reescribir el CV y la carta para cada una. Las dos tareas se pueden delegar a un modelo, siempre que no invente nada sobre mí y mis datos personales no se pierdan por el camino.

## Qué hace

Dos funcionalidades, cada una en su notebook:

### 1. Chatbot de ofertas (`notebooks/offer_chat.ipynb`)

Pregunto en lenguaje natural sobre las ofertas ya guardadas y me responde con las mejores coincidencias.

> «Dame ofertas de este mes con N8N»

- El modelo solo **interpreta** la pregunta (periodo y términos). Filtrar, ordenar y contar lo hace código determinista, no el modelo.
- Devuelve como máximo 5 ofertas, ordenadas por puntuación, cada una con título, empresa, total, URL y una frase de por qué encaja.
- Añade un resumen con hechos calculados en local: número de ofertas, empresas, modalidades y rango salarial.
- Marca cada respuesta como «Texto generado por un modelo de IA».

### 2. CV y carta de presentación (`notebooks/cv_cover_letter.ipynb`)

Elijo una oferta del catálogo y genera mi CV y mi carta adaptados a ella, en LaTeX y en inglés, listos para pegar en Overleaf.

1. **Elegir.** El notebook lista las ofertas que superan mi umbral de encaje y escribo el identificador de una.
2. **Redactar.** Groq recibe la oferta, el cuerpo de mi CV maestro y mi perfil, y devuelve texto estructurado, nunca LaTeX. Una segunda llamada revisa el borrador contra mis reglas de estilo.
3. **Validar.** El código rechaza el texto si trae años o cifras que no están en mi CV maestro, mi perfil o los hechos fijados. Ese control es de código y solo cubre años y cifras. Para lo demás (tecnologías, cargos, datos de la empresa) el modelo recibe un límite explícito de lo que puede afirmar, y la segunda llamada de revisión lo comprueba, pero no hay una validación en código: por eso reviso los documentos antes de enviarlos.
4. **Montar.** El código rellena mis plantillas `.tex`. Mi email y mi teléfono se sustituyen en local y nunca pasan por el modelo.
5. **Aprender mi voz.** Edito los `.tex` y la última celda guarda el par (borrador, versión final). En las siguientes preparaciones, esas correcciones van como ejemplos de mi estilo.

Resultado en `output/<id>/`: `cv.tex`, `cover_letter.tex` y sus borradores.

## Cómo está hecho

| Pieza | Elección |
| --- | --- |
| Lenguaje y entorno | Python con `uv` |
| Modelo de lenguaje | Groq (API compatible con OpenAI) |
| Datos | Catálogo local en SQLite |
| Documentos | Plantillas LaTeX |
| Presentación | Notebooks de Jupyter |
| Calidad | `pytest`, `ruff` e `import-linter` |

**Arquitectura en capas** (`domain`, `application`, `infrastructure`, `bootstrap`): el dominio no hace entrada ni salida, la aplicación define puertos y la infraestructura los implementa. `import-linter` comprueba en cada ejecución que ninguna capa importa a otra que no debe. Detalle en [`docs/ARCHITECTURE.md`](https://github.com/maria-osi/job-helper/blob/main/docs/ARCHITECTURE.md).

**El modelo propone, el código decide.** El modelo redacta e interpreta; las reglas, los filtros, las puntuaciones y las comprobaciones de cifras son código determinista y con tests, sin red ni servicios reales.

**Desarrollo guiado por especificaciones.** Cada cambio fue una issue con su spec, su plan y sus tasks, con agentes de código y de tests y una pull request por tarea ([delivery-workflow](https://github.com/venturars/delivery-workflow)).

## Privacidad

Es un proyecto con datos personales reales, así que los límites están escritos en la [constitución](https://github.com/maria-osi/job-helper/blob/main/docs/CONSTITUTION.md):

- Mi perfil, mi CV, los criterios y los documentos generados viven solo en mi ordenador y fuera de git.
- En el chat y en el CV, Groq es el único servicio externo que recibe datos, y solo los campos que cada función necesita. El chat nunca envía descripciones, URL ni el perfil. El CV y la carta nunca envían mi email, mi teléfono ni la cabecera del CV.
- Ningún secreto ni dato personal aparece en logs ni en mensajes de error.
- El repositorio guarda solo plantillas con datos ficticios.

## Límites

- Las respuestas del chat las genera un modelo y pueden equivocarse: la oferta se comprueba en su URL.
- Los documentos generados son un borrador: los reviso y los corrijo antes de enviarlos.
- Es un uso personal, no multiusuario.

## Para probarlo

```bash
git clone https://github.com/maria-osi/job-helper.git
cd job-helper
uv sync
cp .env.example .env   # AI_API_KEY y AI_CHAT_MODEL (Groq), CV_EMAIL y CV_PHONE
uv run --env-file .env jupyter lab
```

Después abre `notebooks/offer_chat.ipynb` o `notebooks/cv_cover_letter.ipynb` y ejecuta las celdas en orden. Los datos personales y las plantillas se preparan como explica el [README del proyecto](https://github.com/maria-osi/job-helper#readme).
