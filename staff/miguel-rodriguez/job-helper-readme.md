# job-helper

Ayuda personal para buscar trabajo, en tu ordenador. Cada día propone las 5 ofertas de LinkedIn que mejor encajan con tu perfil, lleva el seguimiento de las solicitudes y prepara cada candidatura con una hoja para la primera llamada, un CV adaptado y un borrador de carta de presentación.

Repositorio: [mglnglxx/job-helper](https://github.com/mglnglxx/job-helper).

Las dos funcionalidades de IA propias de esta versión son el seguimiento de las solicitudes y la hoja de preparación. Después llegaron los tres notebooks, el CV adaptado y la carta de presentación.

## Vídeo

[Demostración completa](https://github.com/mglnglxx/job-helper/pull/60#issuecomment-7584746582), de 2 min 25 s, con 5 ofertas:

1. La lista diaria busca en LinkedIn con el Chrome de la persona. La búsqueda va acelerada ×10.
2. De las 4 ofertas de la lista, una se rechaza y la de Docplanner se marca como solicitada. Al marcarla entra en el seguimiento y se genera su hoja de preparación.
3. En el seguimiento, un correo de ejemplo de un reclutador pasa la solicitud a «Entrevista».
4. En la preparación salen la hoja, el CV adaptado con su PDF y la carta de presentación, en el idioma de la oferta.

https://github.com/user-attachments/assets/6372d131-29cc-4ad1-8ca7-b129f7ae5df0

## Problema que resuelve

Buscar trabajo en LinkedIn se come horas: leer ofertas que no encajan, recordar en qué punto va cada solicitud y preparar cada candidatura desde cero. job-helper lee las ofertas del día, las puntúa con los criterios de la persona y le deja una lista corta. Después la acompaña en lo que viene tras solicitar. La persona decide, edita y envía.

## Qué hace

1. **Lista diaria.** Busca en LinkedIn con Playwright conectado por CDP al Chrome de la persona, con un perfil dedicado y la sesión iniciada a mano. Descarta las ofertas ya vistas y las que excluyen los criterios, puntúa el resto y muestra las 5 de mayor total que pasan el umbral.
2. **Puntuación determinista.** Seis subpuntuaciones de 0 a 100 (stack, seniority, modalidad y ubicación, salario, confianza en la empresa y tamaño) con los pesos de `criteria.yaml`. No usa modelo ni azar.
3. **Memoria semántica.** Guarda el perfil y cada oferta puntuada en Mem0, con Qdrant embebido y los modelos de Ollama. Las ofertas se olvidan a los 30 días cuando la persona lo pide.
4. **Seguimiento.** Una oferta marcada como solicitada entra en un tablero con las etapas Solicitada, Respondida, Entrevista, Oferta y Rechazada. La persona pega un correo o una nota y el modelo local devuelve la etapa y el siguiente paso. El tablero avisa de los seguimientos pendientes y resume los últimos 7 días.
5. **Hoja de preparación.** Al marcar una oferta como solicitada, el modelo escribe una hoja para la primera llamada en cuatro apartados: el puesto, cómo presentarte, entrevistas probables y qué preparar.
6. **CV adaptado.** El modelo selecciona y reformula puntos del CV maestro para la oferta. El código comprueba que cada punto sale del maestro y que las cifras no cambian. El CV sale en inglés, en HTML y en PDF.
7. **Carta de presentación.** Borrador en el idioma de la oferta, a partir de la oferta, el perfil y el CV adaptado. La persona lo revisa, lo edita y lo envía por su cuenta.
8. **Freno de emergencia.** Ante un captcha, una actividad inusual o la sesión cerrada, para, deja Chrome abierto en esa página y crea un bloqueo que solo la persona quita.

## Decisiones de diseño

- **La IA no decide qué oferta encaja.** La puntuación es una función determinista del dominio, reproducible y con tests.
- **Coste cero y todo en local.** Ollama con `qwen3:4b-instruct` y `nomic-embed-text`, sin APIs de pago ni servicios en la nube.
- **Respuestas del modelo con esquema cerrado.** Cada llamada pide JSON con esquema y el dominio valida el resultado. Si no lo cumple, el notebook muestra un motivo fijo.
- **Comportamiento humano en LinkedIn.** Chrome visible, pasos de uno en uno, pausas al azar, tiempo de lectura según la longitud de la oferta y escritura letra a letra. Por dirección solo abre `https://www.linkedin.com/jobs/`; el resto son clics y escritura en la caja de búsqueda y en el filtro de ubicación.
- **Límite diario.** Hay un límite de búsquedas, de ofertas abiertas y de perfiles visitados. La persona lo ajusta en `criteria.yaml`, pero no lo puede quitar.
- **La IA no escribe a otras personas.** La carta es un borrador que la persona revisa y envía.
- **Notebooks delgados.** Tres notebooks de Jupyter con ipywidgets, de tres celdas cada uno, que solo importan de `job_helper.composition`.

## Arquitectura

Arquitectura en capas en `src/job_helper/`:

| Capa | Contenido |
| --- | --- |
| Dominio | Ofertas y estados, criterios, filtro de exclusión, puntuación, presupuesto diario, pausas humanas, freno de emergencia, etapas y recordatorios del seguimiento, y reglas de la hoja, del CV adaptado y de la carta. |
| Aplicación | Casos de uso con sus puertos: `build_daily_shortlist`, `search_offers`, `mark_offer`, `update_application_stage`, `prepare_application_brief`, `build_application_board`, `prepare_application_cv` y `prepare_cover_letter`, entre otros. |
| Infraestructura | `browser/` (Chrome por CDP, búsqueda en LinkedIn e impresión del PDF), `storage/` (YAML, perfil, SQLite y ficheros) y `ai/` (Mem0 y los adaptadores de Ollama). |
| Presentación | Las interfaces de los notebooks y el HTML del CV. |
| Composición | `composition.py`, el único sitio que crea las dependencias concretas. |

`uv run lint-imports` comprueba siete contratos: el orden de las capas, la presentación sin dependencias de capas internas, ipywidgets solo en `presentation`, PyYAML solo en `storage`, Playwright solo en `browser`, LangGraph solo en `infrastructure`, y Mem0 y Ollama solo en `ai`.

## Stack

- Python 3.13 con uv
- Playwright, conectado por CDP a Google Chrome
- Pydantic y PyYAML
- Ollama con `qwen3:4b-instruct` y `nomic-embed-text`
- Mem0 con Qdrant embebido
- SQLite con `SqliteStore` de LangGraph para el estado de las ofertas, el seguimiento y las hojas
- JupyterLab e ipywidgets
- Chrome sin ventana para el PDF del CV
- pytest, Ruff e import-linter
- delivery-workflow 4.0.0 en simple mode para las issues, las specs, los ciclos y las pull requests

## Privacidad

- `profile.md`, `criteria.yaml`, `cv.md`, `.env`, `.job-helper/` y `data/` quedan fuera de git. El repositorio trae plantillas con datos inventados.
- Del equipo de contratación de una oferta solo lee el nombre visible de la primera persona. Vive en memoria durante la ejecución y no va a ficheros, logs, memoria semántica ni al modelo.
- El texto pegado para actualizar una solicitud solo llega al Ollama local y no se guarda.
- El seguimiento guarda de cada solicitud el ID de LinkedIn, el título, la empresa, la URL y los cambios de etapa, sin nombres ni correos de reclutadores.
- `docs/CONSTITUTION.md` recoge el tratamiento de datos personales y su base en el RGPD.

## Uso local

```sh
uv sync
cp .env.example .env
cp profile.example.md profile.md
cp criteria.example.yaml criteria.yaml
cp cv.example.md cv.md
ollama pull qwen3:4b-instruct
ollama pull nomic-embed-text
uv run python -c "from job_helper.composition import first_login; first_login()"
uv run jupyter lab
```

`first_login` abre Chrome en la página de inicio de sesión de LinkedIn: inicia sesión y cierra Chrome. Después, en JupyterLab, abre `notebooks/daily_shortlist.ipynb`, `notebooks/applications.ipynb` o `notebooks/prepare_application.ipynb` y ejecuta sus tres celdas.

## Verificación

```sh
uv run pytest
uv run ruff check
uv run ruff format --check
uv run lint-imports
uv lock --check
```

La batería tiene 1647 tests.

## Límites

- Una persona, en su ordenador, lanzado a mano. Sin ejecución programada ni otras webs de empleo.
- Depende del HTML de LinkedIn: si cambia, hay que ajustar la búsqueda.
- El modelo local de 4B tiende a copiar el CV maestro en su orden, así que dos ofertas pueden recibir CV muy parecidos.
