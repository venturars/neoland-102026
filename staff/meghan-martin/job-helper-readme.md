# job-helper

Ayuda personal para buscar trabajo en LinkedIn, en tu ordenador. Cada día propone hasta 5 ofertas que encajan con tu perfil, muestra su salario y su antigüedad, y prepara un CV y una carta de presentación adaptados a las ofertas que eliges.

Repositorio: [meghanmartin995/job-helper](https://github.com/meghanmartin995/job-helper), copia de [venturars/job-helper](https://github.com/venturars/job-helper).

Sobre la base de Ventura añadí tres funcionalidades, cada una con su issue y su pull request revisada por Raúl y Sergio:

- [#7](https://github.com/meghanmartin995/job-helper/pull/7): salario ofrecido y antigüedad de cada oferta.
- [#9](https://github.com/meghanmartin995/job-helper/pull/9): CV y carta de presentación adaptados a cada oferta.
- [#11](https://github.com/meghanmartin995/job-helper/pull/11): elegir para qué ofertas se genera el CV y para cuáles la carta, y marcar ofertas como vistas o descartadas.

## Vídeos

**Salario y antigüedad en ofertas reales.** La app abre ofertas de LinkedIn y muestra lo que lee de cada una. El salario de la lista «Más empleos» pertenece a otra oferta y se ignora.

https://github.com/user-attachments/assets/e8cf1695-bfb9-473d-9196-801983fd81fc

**La misma lectura desde Jupyter.** Un notebook abre cuatro ofertas reales y muestra el salario y la antigüedad que lee la app.

https://github.com/user-attachments/assets/8de3ee6c-2e10-498d-b894-e2da1826b31c

## Problema que resuelve

Buscar trabajo en LinkedIn lleva horas: leer ofertas que no encajan, volver a ver las mismas y reescribir el CV y la carta para cada candidatura. job-helper lee las ofertas, las puntúa con tus criterios y te deja una lista corta. Después adapta tu CV y tu carta a las ofertas que eliges. Tú decides, revisas y envías.

## Qué hace

1. **Lista diaria.** Busca en LinkedIn con Playwright conectado por CDP a un Chrome con perfil propio y la sesión iniciada a mano. Descarta las ofertas ya vistas y las excluidas por los criterios, puntúa el resto y muestra las 5 de mayor total que pasan el umbral.
2. **Puntuación determinista.** Seis subpuntuaciones de 0 a 100 (stack, seniority, modalidad y ubicación, salario, confianza en la empresa y tamaño) con los pesos de `criteria.yaml`. No usa modelos ni azar.
3. **Salario y antigüedad.** Lee de la propia oferta el salario anual en euros («40.000 € - 50.000 €/año», «€45K/yr») y cuándo se publicó. La lista «Más empleos» de la misma página no cuenta.
4. **Ofertas guardadas.** Lista las ofertas de los últimos 30 días separadas en nuevas, vistas y descartadas, y dice si ya tienen CV o carta. Se marcan por ID sin perder sus datos.
5. **CV y carta adaptados.** En dos celdas separadas eliges para qué ofertas quieres CV y para cuáles carta. El modelo de chat de OpenCode parte de tu `cv.md` y tu `cover-letter.md` y reordena, destaca y reformula lo que ya está escrito. Los ficheros quedan en `data/applications/<id>/` para revisarlos.
6. **Comprobación contra invenciones.** Antes de guardar, el código busca en el texto generado cifras y términos técnicos que no estén en tus modelos. Si encuentra alguno, esa oferta falla y no se escribe nada. La carta admite además la empresa y el puesto de la oferta.
7. **Freno de emergencia.** Ante un captcha, una actividad inusual o la sesión cerrada, para, deja Chrome en esa página y crea un bloqueo que solo quita la persona.

## Decisiones de diseño

- **La IA no decide qué oferta encaja.** La puntuación es una función del dominio, reproducible y con tests.
- **La oferta no es fuente del CV.** El primer diseño aceptaba como fuente la descripción de la oferta, y el CV podía copiar requisitos que la persona no tiene. Sergio lo encontró en la revisión. Ahora el CV solo se comprueba contra `cv.md`, y la oferta solo sirve para decidir qué destacar.
- **La descripción de la oferta va delimitada como dato.** El prompt la marca y pide no seguir instrucciones que contenga. Reduce la inyección de prompt desde el texto de LinkedIn, no la impide.
- **Leer solo de la propia oferta.** El salario y la antigüedad se cortan en el encabezado de la lista de otras ofertas. Lo encontré probando en vivo: sin ese corte, la app leía el salario de otra oferta.
- **Comportamiento humano en LinkedIn.** Chrome visible, pausas al azar, escritura en la caja de búsqueda y en el filtro de ubicación, y límites duros de 3 búsquedas y 30 ofertas abiertas por ejecución.
- **La app no envía nada.** No escribe mensajes, no solicita ofertas y no teclea contraseñas.

## Arquitectura

Arquitectura en capas en `src/job_helper/`:

| Capa | Contenido |
| --- | --- |
| Dominio | Ofertas, criterios, exclusiones, puntuación, lectura del detalle (salario, antigüedad, señales), señales de riesgo, prompt de adaptación y comprobación contra invenciones. |
| Aplicación | Casos de uso con sus puertos: `build_daily_shortlist`, `list_saved_offers`, `mark_saved_offers` y `tailor_applications`, entre otros. |
| Infraestructura | `browser/` (Chrome por CDP y búsqueda en LinkedIn), `storage/` (YAML, SQLite y ficheros) y `ai/` (Mem0 y los adaptadores de OpenCode). |
| Bootstrap | Crea las dependencias concretas para el notebook y para scripts. |

`uv run lint-imports` comprueba cinco contratos: el orden de las capas, la independencia de los adaptadores de infraestructura, LangChain y LangGraph solo en `ai`, Playwright solo en `browser` y PyYAML solo en `storage`.

## Stack

- Python 3.13 con uv
- Playwright, conectado por CDP a Google Chrome
- Pydantic y PyYAML
- Mem0 con Qdrant en Docker
- API de OpenCode para los embeddings y para el modelo de chat que adapta el CV y la carta
- SQLite para el estado de las ofertas
- JupyterLab
- pytest, Ruff e import-linter
- delivery-workflow para las issues, las specs, los ciclos y las pull requests (empecé en simple mode y pasé a team mode para tener una PR por funcionalidad)

## Privacidad

- `profile.md`, `criteria.yaml`, `cv.md`, `cover-letter.md`, `.env`, `.job-helper/` y `data/` quedan fuera de git. El repositorio trae plantillas con datos inventados.
- A la API de OpenCode solo van el CV y la carta modelo, y el título, la empresa y la descripción de cada oferta elegida. El contacto de contratación no sale de la máquina.
- Los borradores no copian nombres de terceros de la oferta. Se borran quitando `data/applications/<id>/`.
- Al imprimir los objetos internos no aparece el texto del CV, de la carta ni de la oferta.
- `docs/CONSTITUTION.md`, `docs/dpia.md`, `docs/security.md`, `docs/system-card.md` y `docs/ai-act.md` recogen el tratamiento de datos.

## Uso local

```bash
uv sync
cp profile.example.md profile.md
cp criteria.example.yaml criteria.yaml
cp cv.example.md cv.md
cp cover-letter.example.md cover-letter.md
set -a; source .env; set +a
docker compose -f .mem0/docker-compose.yml up -d
uv run python -m job_helper.infrastructure.browser.open_chrome
uv run jupyter lab
```

Abre `notebooks/daily_shortlist.ipynb` y ejecuta los pasos en orden. El `.env` necesita `OPENCODE_BASE_URL`, `OPENCODE_API_KEY` y `OPENCODE_CHAT_MODEL`.

## Verificación

```bash
uv run pytest
uv run ruff check
uv run ruff format --check
uv run lint-imports
```

Pasan 1024 tests. El salario y la antigüedad se probaron también en vivo con ofertas reales de LinkedIn, comparando lo que lee la app con la cabecera de cada oferta.

## Límites

- El CV y la carta adaptados se probaron con tests y un modelo falso, no contra la API real de OpenCode.
- Solo cuenta el salario anual en euros; un sueldo por mes o por hora se ignora.
- La comprobación contra invenciones mira cifras y términos técnicos. Una frase reformulada que cambie el sentido sin añadir ninguno no la detecta: la persona revisa cada documento antes de usarlo.
- La lectura de LinkedIn depende del texto visible de la página. Si LinkedIn cambia sus encabezados, hay que ajustar los textos que reconoce.
