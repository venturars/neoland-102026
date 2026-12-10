# job-finder (evolución de job-helper)

Documento de referencia para el bootcamp Neoland. Describe el proyecto **`job-finder`**: reimplementación propia de la idea de **job-helper** (ayuda personal de búsqueda de empleo), sin copiar código con licencias incompatibles (p. ej. GPL-3). Repositorio de producto: [github.com/josemii01/job-finder](https://github.com/josemii01/job-finder).

---

## Problema

Buscar empleo en LinkedIn genera muchas ofertas dispersas, criterios personales difíciles de aplicar de forma constante y fatiga al repetir el mismo filtrado cada día. Se necesita:

- Un criterio **estable y auditable** (rúbrica fija, no “vibe” del momento).
- Una **shortlist acotada** (hasta cinco candidatas al día) para decidir con calma.
- **Control humano** en login, revisión y candidatura (el software no aplica por el usuario).

job-finder resuelve esto en **un solo equipo**, sin servicio en red ni multiusuario.

---

## Qué hace

1. **Configuración local:** `profile.md` (narrativa, stack) y `criteria.yaml` (búsquedas AI job search, exclusiones, rúbrica, `limits.fit_threshold`).
2. **Chrome dedicado** con perfil propio (`data/chrome-profile/`): primer login **manual** en LinkedIn.
3. **Recolección** en la UI **AI job search** de LinkedIn (`/jobs/search-results/`), no la búsqueda clásica. Abre fichas, extrae título, empresa, ubicación y descripción, con límites de volumen (techo 3 búsquedas / 30 fichas por pasada).
4. **Puntuación** en dominio puro: subnotas (stack, seniority, modalidad, salario, empresa, tamaño) y total ponderado según el YAML.
5. **Shortlist:** hasta **5** ofertas con total ≥ umbral; estado `seen` en SQLite; log en `data/runs.jsonl`.
6. **Notebook** (`notebooks/daily_shortlist.ipynb`): solo `from job_finder import bootstrap` — comprobar ficheros, listar, ver resumen, marcar decisión (`rechazado` / `aplicado` / `pendiente`), exportar Markdown, abrir ficha en Chrome.
7. **Opcional — memoria semántica (fase 08):** embeddings OpenAI → Qdrant local (Mem0), purge a 30 días; **no** necesaria para listar.
8. **Opcional — documentos (fase 14):** tras listar, snapshots en `data/offer-snapshots/{id}.json`; carta y CV Markdown con **LLM local** (llama.cpp, p. ej. Qwen3.5-9B) → `data/applications/{id}/`. Sin candidaturas automáticas ni PDF.

Vídeo de apoyo (paso 7 del notebook): [https://youtu.be/TY9SIMJ8BPA](https://youtu.be/TY9SIMJ8BPA)

---

## Decisiones de diseño

| Decisión | Motivo |
| --- | --- |
| **Una persona, una máquina** | Datos y perfil del titular; sin cuentas ni API pública. |
| **El humano candidata** | Informar y ordenar; no Easy Apply ni mensajes automáticos. |
| **LinkedIn único portal real** | Fuente falsa en memoria solo para desarrollo (fase 04). |
| **Rúbrica fija en código/YAML** | Shortlist diaria sin depender de LLM para puntuar. |
| **Fachada `bootstrap`** | El notebook no importa dominio ni Playwright (fase 07b). |
| **Puertos y adaptadores** | Casos de uso con `Protocol`; infraestructura intercambiable y testeable. |
| **Fases documentadas** | Cada capacidad en `docs/NN-nombre/` con `SPEC.md`, `PLAN.md`, `TASKS.md`. |
| **Git a petición** | Flujo `phase/NN` → `staging` → `main` cuando la persona lo pide (`docs/CICLO.md`). |
| **Independencia de job-helper** | Reescritura inspirada en ideas públicas; no fork de código GPL. |
| **IA local separada de OpenAI embeddings** | Carta/CV usan `LOCAL_LLM_*`; fase 08 usa `OPENAI_API_KEY` solo para embeddings si se activa. |

---

## Arquitectura en capas

Paquete Python **`job_finder`** (Python 3.13). Un proceso local; no hay HTTP propio del producto.

```
notebooks/          → Presentación (solo bootstrap)
bootstrap/          → Composición: cablea adaptadores, carga .env, API pública
application/        → Casos de uso y puertos (Protocol)
domain/             → Modelos Pydantic, rúbrica, exclusiones, shortlist
infrastructure/     → browser/ (Playwright), storage/ (YAML, SQLite, JSON), ai/ (Mem0, chat local)
shared/             → PROJECT_ROOT, errores de dominio
tests/              → Espejo por capas
```

**Flujo típico de listado**

`bootstrap.list_daily_shortlist` → `ensure_chrome_open` → `LinkedInJobSearch.collect` → `build_daily_shortlist` (score + shortlist) → `save_shortlist_snapshots` → vista para el notebook.

**import-linter** (`uv run lint-imports`): capas ordenadas; Playwright solo en `browser/`; YAML solo en `storage/`; LangChain/LangGraph/Mem0 solo en `ai/`.

Casos de uso: fábricas que reciben dependencias y devuelven `execute()`.

---

## Stack

| Área | Tecnología |
| --- | --- |
| Runtime | Python 3.13, [uv](https://docs.astral.sh/uv/) |
| Modelos | Pydantic 2 |
| Navegador | Playwright → Chrome CDP (`data/chrome-port`, `data/chrome-profile/`) |
| Persistencia | SQLite (`offer-state`), JSONL (`runs`), JSON (snapshots, aplicaciones) |
| Criterios | YAML (`criteria.yaml`) |
| UI | Jupyter Lab, notebook de 7 pasos de código |
| Calidad | pytest, ruff, import-linter |
| Memoria opcional | Mem0 + Qdrant (Docker), OpenAI `text-embedding-3-small` |
| Documentos opcional | openai SDK contra llama.cpp (`/v1/chat/completions`), python-dotenv |

---

## Privacidad y cumplimiento

- Registro orientativo en **`docs/DATOS.md`** (no es DPIA formal). Responsable: titular del repo.
- **No en git:** `profile.md`, `criteria.yaml`, `cover-letter.md`, `cv.md`, `.env`, todo `data/` (sqlite, Chrome, snapshots, applications, export MD).
- **Sin fase 08:** el listado no envía perfil ni ofertas a APIs de embeddings; solo uso de LinkedIn con tu sesión en Chrome.
- **Con fase 08:** embeddings de `profile.md` y título+descripción de ofertas evaluadas a OpenAI; vectores en Qdrant local; purge ofertas >30 días con `bootstrap.purge_old_offers()`.
- **Con fase 14:** prompt (plantillas + perfil + snapshot) solo al **servidor LLM local**; revisión humana obligatoria antes de enviar candidaturas.
- No se persiste `hiring_contact` ni cookies en logs; errores al usuario sin secretos ni trazas.

---

## Uso local

```text
cd job-finder
uv sync --group dev
copy profile.example.md profile.md
copy criteria.example.yaml criteria.yaml
uv run jupyter lab
```

Abrir `notebooks/daily_shortlist.ipynb` desde la raíz del proyecto. Guía ampliada: `CONFIGURACION.md` y `README.md` en el repo.

**LLM local (fase 14):** arrancar `llama-server` con el GGUF; `.env` con `LOCAL_LLM_BASE_URL`, `LOCAL_LLM_MODEL`, `LOCAL_LLM_TIMEOUT_S`. Al importar `bootstrap` se carga `.env` (sin sobrescribir variables del sistema).

**Freno manual:** si LinkedIn muestra captcha o riesgo, puede crearse `data/run-block`; hay que borrarlo a mano cuando sea seguro continuar.

---

## Verificación

En el repositorio `job-finder`:

```text
uv run pytest
uv run ruff check
uv run ruff format --check
uv run lint-imports
```

El notebook versionado **no debe incluir salidas** (`tests/test_notebook_daily_shortlist.py`).

---

## Límites y fuera de alcance

- Sin login automático, candidaturas automáticas ni mensajes en portales.
- Sin otros portales de empleo además de LinkedIn (real).
- Sin producto multiusuario, API pública ni despliegue como SaaS.
- Sin certificación legal ni asesoramiento jurídico en el repo.
- Fase 14: sin PDF/DOCX ni envío automático; generar documentos solo con snapshot de la última shortlist listada.
- La UI de LinkedIn puede cambiar: riesgo de `collect.zero_cards` o `run-block`.
- Puntuación **no** usa LLM; no sustituye criterio humano en la decisión final.

---

## Fases implementadas (índice)

00 constitución · 01 esqueleto · 02 dominio · 03 datos locales · 04 shortlist falsa · 05 Chrome · 05b perfil/criterios · 06 recolección · 07 notebook · 07b bootstrap · 08 memoria · 09 datos personales · 10 listado real · 11 decisiones/resumen · 12 abrir/exportar · 13 export rico · **14 documentos de candidatura**.

Detalle: `docs/README.md` en [job-finder](https://github.com/josemii01/job-finder).