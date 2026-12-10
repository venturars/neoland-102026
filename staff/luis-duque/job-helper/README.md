# job-helper

Ayuda personal para la búsqueda de empleo: shortlist diaria de ofertas de LinkedIn con puntuación determinista, memoria semántica y Telegram opcionales, y borradores de CV y carta con Ollama chat. No envía candidaturas. Lo habitual es `notebooks/daily_shortlist.ipynb`; también hay CLIs en `job_helper.bootstrap`.

Video Youtube: https://www.youtube.com/watch?v=YxmxtCgx5HQ
GitHub: https://github.com/Papushy/job-helper/tree/staging

## Requisitos

- [uv](https://docs.astral.sh/uv/). Python **3.13**, fijado en `.python-version`.
- **Google Chrome** (no el Chromium de Playwright). En Windows, `open_chrome` busca el ejecutable en `Program Files`.
- **Docker**, solo si activas memoria semántica (Qdrant en `.mem0/docker-compose.yml`).
- **Ollama** en local, si usas memoria (`OLLAMA_BASE_URL`), redacción de candidatura (`OLLAMA_CHAT_MODEL`) o ambos.

No hace falta Node para ejecutar la shortlist.

## Arranque

Los ejemplos son de PowerShell en Windows; en macOS y Linux sustituye `Copy-Item` por `cp` (véase [USAGE.md](docs/USAGE.md)).

### 1. Entorno de desarrollo

```powershell
uv sync
```

### 2. Servicios locales

Solo si vas a usar memoria semántica:

```powershell
ollama pull nomic-embed-text
docker compose -f .mem0/docker-compose.yml up -d
```

Para CV y cartas adaptados, descarga también el modelo de `OLLAMA_CHAT_MODEL` en Ollama. Memoria y chat son independientes: puedes tener chat sin memoria.

### 3. Variables de entorno

```powershell
if (-not (Test-Path .env)) { Copy-Item .env.example .env }
```

| Variable | Valor de ejemplo | Para qué |
| --- | --- | --- |
| `OLLAMA_BASE_URL` | `http://127.0.0.1:11434` | Memoria semántica (opcional). |
| `OLLAMA_EMBEDDING_MODEL` | `nomic-embed-text` | Embeddings de memoria. |
| `OLLAMA_EMBEDDING_DIMS` | `768` | Dimensión del vector. |
| `OLLAMA_CHAT_MODEL` | *(tu modelo)* | Redacción de CV y carta. |
| `OLLAMA_CHAT_TEMPERATURE` | `0.2` | Temperatura del chat. |
| `TELEGRAM_BOT_TOKEN` | — | Aviso de shortlist (opcional). |
| `TELEGRAM_CHAT_ID` | — | Chat de destino. |

Tabla completa y reglas de prioridad en [docs/CONFIGURATION.md](docs/CONFIGURATION.md). `.env` no va a git.

### 4. Perfil, criterios y CV

```powershell
Copy-Item profile.example.md profile.md
Copy-Item criteria.example.yaml criteria.yaml
Copy-Item cv.example.md cv.md
```

Rellena los tres con tus datos. `profile.md`, `criteria.yaml` y `cv.md` no se suben a git. Las claves de `criteria.yaml` están comentadas en la plantilla y en [docs/CONFIGURATION.md](docs/CONFIGURATION.md).

### 5. Chrome y sesión de LinkedIn

```powershell
uv run python -m job_helper.infrastructure.browser.open_chrome
```

Inicia sesión en LinkedIn a mano en la ventana que se abre. Usa la **interfaz en inglés**. El adaptador solo escribe en la caja de búsqueda y en la del filtro de ubicación.

> **Aviso.** Automatizar LinkedIn puede infringir sus condiciones de uso. El volumen está acotado en `criteria.yaml`; el riesgo es de quien ejecuta la herramienta.

Primera vez sin cookie de sesión: en el notebook, ejecuta la celda de **primer login** antes del listado (detalle en [docs/USAGE.md](docs/USAGE.md#notebook-de-la-shortlist-diaria)).

## Lanzar el día

1. Arranca Jupyter desde la raíz:

   ```powershell
   uv run jupyter lab
   ```

   Con memoria, Telegram o chat en el mismo entorno:

   ```powershell
   uv run --env-file .env jupyter lab
   ```

2. Abre `notebooks/daily_shortlist.ipynb` y ejecuta las celdas en orden.
3. Con Chrome abierto (`open_chrome`), ejecuta el paso de listado.
4. Opcional: genera borradores con [docs/COMMANDS.md](docs/COMMANDS.md#ejecutar).

Pasos, celdas, artefactos en `data/` y generación de candidatura: [docs/USAGE.md](docs/USAGE.md).

## Cuando algo falla

| Situación | Qué hacer |
| --- | --- |
| Faltan plantillas locales | Paso 4 de arriba o [CONFIGURATION.md](docs/CONFIGURATION.md). |
| `criteria.yaml` inválido | Corrige el campo que nombra el error (`desired_seniority`, etc.). |
| Ollama / memoria / chat | Levanta el servicio y los modelos indicados en `.env`. |
| Chrome / CDP | `open_chrome`; no cierres la ventana durante el listado. |
| Login LinkedIn | Primer login en el notebook; interfaz en inglés. |
| `data/run-block` | Revisa LinkedIn a mano y borra el fichero. |
| Página sin tarjetas | Posible cambio de LinkedIn o idioma distinto de inglés. |

Lista ampliada y contexto: [docs/USAGE.md#errores](docs/USAGE.md#errores).

## Documentación

- [docs/CONSTITUTION.md](docs/CONSTITUTION.md): objetivo, alcance, principios y datos personales.
- [docs/CONFIGURATION.md](docs/CONFIGURATION.md): perfil, `criteria.yaml` y variables de entorno.
- [docs/USAGE.md](docs/USAGE.md): notebook, shortlist, memoria, Telegram, riesgo y borrado.
- [docs/COMMANDS.md](docs/COMMANDS.md): comandos de entorno, ejecución y calidad.
- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md): capas, fronteras y errores.
- [docs/security.md](docs/security.md): modelo de amenazas.
- [docs/dpia.md](docs/dpia.md): evaluación de impacto (RGPD).
- [docs/ai-act.md](docs/ai-act.md) y [docs/system-card.md](docs/system-card.md): clasificación y ficha del sistema.
- [AGENTS.md](AGENTS.md): reglas para agentes de IA.
- [docs/CONTRIBUTING.md](docs/CONTRIBUTING.md): issues, ramas y pull requests.

## Desarrollo con agentes

Los agentes leen [AGENTS.md](AGENTS.md). El flujo de entrega viene del paquete APM `venturars/delivery-workflow` en `apm.yml`; `apm install` deja skills y agentes en el repo. Rama de integración: **`staging`**. Comprobaciones antes de entregar: [docs/COMMANDS.md#calidad](docs/COMMANDS.md#calidad).

Este fork lo mantiene [Papushy](https://github.com/Papushy/job-helper). El proyecto original es de xFNighTMaRe en [venturars/job-helper](https://github.com/venturars/job-helper). Licencia GPLv3 ([LICENSE](LICENSE)); conserva [NOTICE](NOTICE) si reutilizas el código.
