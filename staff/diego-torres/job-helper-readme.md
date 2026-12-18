# job-helper

Ayuda personal para buscar trabajo en LinkedIn, en tu ordenador. Cada día propone hasta 5 ofertas que encajan con tu perfil, explica su nota y, si quieres, redacta una carta y un CV para la oferta que eliges con un modelo de IA local.

Repositorio: [Dietor878/job-helper](https://github.com/Dietor878/job-helper), a partir de [venturars/job-helper](https://github.com/venturars/job-helper). Este resumen describe la versión que uso en local: el panel, el menú de consola y la carta y el CV todavía no están en el repositorio publicado.

## Vídeo

Demostración de 70 s, desde Windows: `job-helper.cmd` prepara el proyecto y abre el panel, el panel muestra la oferta que supera el umbral con sus seis notas y la tabla de ofertas guardadas, y «Buscar ofertas» abre el Chrome de job-helper, que busca en LinkedIn y aplica la ubicación, la fecha y el nivel de experiencia.

https://github.com/user-attachments/assets/2e142577-5d4b-463b-b844-bca2224dcb23

## Problema que resuelve

Buscar trabajo en LinkedIn lleva horas: leer ofertas que no encajan, volver a ver las mismas y reescribir el CV y la carta para cada una. job-helper lee las ofertas, las puntúa con tus criterios y te deja una lista corta. Tú decides, revisas y envías.

## Qué hace

1. **Lista diaria.** Busca en LinkedIn con Playwright conectado por CDP a un Chrome con perfil propio y la sesión iniciada a mano. Descarta las ofertas excluidas por tus criterios, no vuelve a abrir las ya vistas y muestra las 5 de mayor nota que pasan el umbral.
2. **Puntuación determinista.** Seis subnotas de 0 a 100 (stack, seniority, modalidad y ubicación, salario, confianza en la empresa y tamaño) con los pesos de `criteria.yaml`. No usa modelos ni azar.
3. **Filtro por años de experiencia.** Descarta las ofertas cuya descripción pide más años de los que indicas, aunque el título no diga «senior».
4. **Panel en el navegador.** Una página local para buscar, ver las ofertas en tarjetas, marcarlas como pendiente, aplicado o rechazado, y generar la carta y el CV. También se puede usar desde un notebook de Jupyter. En Windows, el menú de consola se abre con doble clic en `job-helper.cmd`.
5. **Carta y CV con IA local.** Un modelo servido por Ollama o llama.cpp parte de tu `cover-letter.md` y tu `cv.md` y los adapta a la oferta. Si el texto trae un email o un teléfono que no estaba en tus datos ni en la oferta, no se guarda.
6. **Memoria semántica, opcional.** Mem0 con Qdrant guarda el perfil y las ofertas evaluadas. No interviene en la nota.
7. **Freno de riesgo.** Ante un captcha, una actividad inusual o la sesión cerrada, para, deja Chrome abierto en esa página y crea un bloqueo que solo quita la persona.

## Decisiones de diseño

- **La IA no decide qué oferta encaja.** La nota es una función del dominio, reproducible y con tests.
- **La carta y el CV no salen del ordenador.** El modelo solo puede estar en la propia máquina: con otra dirección, la generación falla antes de enviar nada.
- **La app no envía nada.** No escribe mensajes, no solicita ofertas y no teclea contraseñas.
- **Volumen bajo en LinkedIn.** Como máximo, 3 búsquedas y 30 ofertas abiertas por ejecución, con Chrome visible y pausas.
- **Una sola lógica para todo.** El panel, el menú y el notebook usan las mismas funciones de entrada.

## Arquitectura

Arquitectura en capas en `src/job_helper/`:

| Capa | Contenido |
| --- | --- |
| Dominio | Ofertas, criterios, exclusiones, puntuación, señales de riesgo y comprobación de contactos inventados. |
| Aplicación | Casos de uso con sus puertos, como `build_daily_shortlist`, `review_offers` y `generate_application_document`. |
| Infraestructura | `browser/` (Chrome y LinkedIn), `storage/` (YAML, plantillas y ficheros) y `ai/` (Mem0, estado de las ofertas y modelo local). |
| Bootstrap | Crea las dependencias concretas y ofrece las entradas del notebook, el menú y el panel. |

`uv run lint-imports` comprueba cinco contratos: el orden de las capas, la independencia de los adaptadores de infraestructura, LangChain y LangGraph solo en `ai`, Playwright solo en `browser` y PyYAML solo en `storage`.

## Stack

- Python 3.13 con uv
- Playwright, conectado por CDP a Google Chrome
- Pydantic y PyYAML
- SQLite para el estado de las ofertas
- Ollama o llama.cpp para la carta y el CV
- Mem0 con Qdrant en Docker y la API de OpenCode, solo para la memoria opcional
- JupyterLab y un panel web servido con `http.server`
- pytest, Ruff e import-linter
- delivery-workflow en simple mode

## Privacidad

- `profile.md`, `criteria.yaml`, `cv.md`, `cover-letter.md`, `.env`, `.job-helper/` y `data/` quedan fuera de git. El proyecto trae plantillas con datos ficticios.
- El contacto de contratación de una oferta solo vive en memoria durante la ejecución.
- Sin OpenCode configurado, ningún texto va a una API de IA externa. Si se activa la memoria, el perfil y el título y la descripción de cada oferta evaluada sí se envían a esa API.

## Uso local

Con el proyecto en una carpeta fuera de OneDrive o similares:

```bash
uv sync
cp profile.example.md profile.md
cp criteria.example.yaml criteria.yaml
uv run python -m job_helper
```

En el menú, inicia sesión en LinkedIn la primera vez y después busca ofertas o abre el panel. Para la carta y el CV hacen falta además `cover-letter.md`, `cv.md` y un modelo local configurado en el `.env`.

## Verificación

```bash
uv run pytest
uv run ruff check
uv run ruff format --check
uv run lint-imports
```

Pasan 1013 tests. No usan red ni servicios reales.

## Límites

- Una persona, en su ordenador, lanzado a mano.
- Depende de la página de LinkedIn, con la interfaz en español: si cambia, hay que ajustar la lectura.
- Automatizar LinkedIn puede ir contra sus condiciones de uso. Quien lo ejecuta asume ese riesgo.
- La comprobación de datos inventados solo mira emails y teléfonos. Hay que revisar cada carta y cada CV antes de usarlos.
