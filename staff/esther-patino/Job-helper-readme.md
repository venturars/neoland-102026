# Job-Helper


**Job-Helper** es una herramienta personal que se ejecuta en tu PC con **Windows**. Te ayuda a **reducir el ruido** en la búsqueda de empleo: recoge ofertas según tus criterios, las **puntúa con reglas locales** (sin depender de un modelo para la cifra) y te presenta cada día una **selección de hasta cinco** que mejor encajan con tu perfil. Opcionalmente, **Groq** redacta una explicación breve, fortalezas y requisitos no cubiertos; en el **notebook** puedes generar **cartas y currículums adaptados bajo demanda** para las ofertas de esa selección que superan el umbral. **Tú** decides a qué ofertas aplicar y qué enviar.

No hay comando CLI empaquetado: el uso habitual es el notebook Jupyter o llamadas Python a `build_app()` (ver inicio rápido).

## Enlaces
Youtube: https://www.youtube.com/watch?v=ZoIhChXLYHE

## Qué problema resuelve

Buscar empleo en portales implica revisar muchas ofertas repetidas, poco alineadas o ya vistas. Job-Helper centraliza en local:

- Criterios de búsqueda y exclusiones (`criteria.yaml`).
- Tu perfil profesional en texto libre (`profile.md`).
- Límites de volumen por ejecución (búsquedas y fichas abiertas).
- Un historial operativo en **SQLite** (qué ofertas ya se procesaron y con qué puntuación).

El resultado de cada pasada es una lista corta, ordenada por encaje, con detalle por dimensión y texto de apoyo si Groq está configurado.

## Funcionalidades (v1 implementadas)

| Área | Qué hace |
| --- | --- |
| Selección diaria | `build_app().run_daily_selection()` orquesta bloqueo, recogida, puntuación y tope de **5** ofertas por encima de `fit_threshold`. |
| Puntuación local | Entero 0–100 y seis dimensiones (`score_offer`); misma oferta y mismos datos → misma cifra. |
| Explicaciones (opcional) | Groq solo redacta; no altera la puntuación. Estados en informe y SQLite: `(sin evaluar)`, `(descartada por validación)`, `(ninguno)` o texto válido. |
| Documentos de candidatura (opcional) | Bajo demanda en el notebook si Groq está configurado: paquete carta + CV para ofertas con puntuación ≥ `fit_threshold`. Escribe `cover-letter.md`, `cv.md` y `cv.pdf` en `data/offers/{id}/` (o `data/notebook-prueba/offers/` en prueba). El modelo de CV es `cv.md` en habitual y `cv.example.md` en prueba; el PDF lo dibuja ReportLab. Sigue el workspace de carta por oferta (borrador en sesión; exportar escribe `cover-letter.md` en la carpeta de la oferta). No envía candidaturas ni cambia puntuaciones. |
| Exclusiones y cupos | Las ofertas excluidas se registran en SQLite (sin abrir ficha) y se omiten en ejecuciones posteriores mientras no cambien las exclusiones en `criteria.yaml`. |
| Concurrencia y recuperación | Un `run.lock` (bloqueo exclusivo de fichero) evita dos procesos sobre el mismo `data/`. La recuperación vive en SQLite; solo se sustituye cuando hay una selección nueva guardada con éxito. El JSON se regenera desde SQLite. `DailySelectionIncompleteError` conserva la selección calculada si falla el cierre. |
| Fuentes de ofertas | **LinkedIn** (Chrome + Playwright) o **ficheros JSON** de prueba (sin red). |
| Seguridad de ejecución | Pausas humanas, detección de riesgo, fichero `data/run-block` y registro en `data/runs.jsonl`. |
| Persistencia | SQLite obligatorio para estado; Mem0 + Qdrant opcionales como memoria auxiliar. |
| Interfaz Jupyter | Notebook `notebooks/daily_shortlist.ipynb`: comprobación de entorno, modos prueba/habitual, tarjetas visuales y resumen de la selección. |

Detalle de capas y módulos: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Tecnologías

| Tecnología | Finalidad en Job-Helper |
| --- | --- |
| **Python 3.13** + **uv** | Lenguaje y gestión del entorno. |
| **Pydantic** | Modelos de dominio y validación de `criteria.yaml`. |
| **Playwright** | Conexión CDP a Chrome para el adaptador de LinkedIn. |
| **SQLite** | Estado operativo: ids, puntuaciones, explicaciones y motivos; columna `offer_snapshot` (JSON de la oferta, con descripción) para re-puntuar sin reabrir LinkedIn; tabla `daily_selection_recovery` para la shortlist. No guarda el contacto visible en la ficha de LinkedIn. |
| **Groq** (opcional) | API de chat para explicaciones de encaje y, bajo demanda en el notebook, cartas y currículums adaptados. |
| **ReportLab** | PDF del CV adaptado con plantilla fija; solo se importa en `infrastructure/storage/`. |
| **Mem0** + **FastEmbed** (opcional) | Memoria semántica auxiliar en local; embeddings sin clave de API. |
| **Qdrant** en Docker (opcional) | Almacén vectorial que usa Mem0. |
| **Jupyter Notebook** | Interfaz principal (`uv run jupyter notebook`); clásico, sin JupyterLab. |
| **pytest**, **ruff**, **import-linter** | Pruebas y calidad en local. |

## Cómo funciona (visión general)

```mermaid
flowchart LR
  subgraph local [Tu PC]
    PC[profile.md y criteria.yaml]
    APP[build_app / run_daily_selection]
    RULES[score_offer reglas locales]
    SQL[(SQLite y snapshots)]
    NB[Notebook]
    OUT[0 a 5 ofertas + informe]
    PC --> APP
    APP --> RULES
    RULES --> SQL
    APP --> OUT
    NB -.-> OUT
  end
  subgraph opt [Opcional Groq]
    GROQ_FIT[Explicación de encaje]
    GROQ_CL[Carta y CV bajo demanda]
    MEM[Mem0 + Qdrant]
  end
  subgraph src [Fuentes de ofertas]
    LI[LinkedIn con tu sesión]
    FILE[JSON de prueba sin red]
  end
  APP --> LI
  APP --> FILE
  APP -.-> GROQ_FIT
  APP -.-> MEM
  NB -.-> GROQ_CL
```

## Inicio rápido (Windows / PowerShell)

### Requisitos obligatorios

- [uv](https://docs.astral.sh/uv/)
- Python **3.13** (`.python-version`)
- Para modo **LinkedIn**: **Google Chrome** instalado

### Requisitos opcionales

- Cuenta y claves **Groq** (`GROQ_API_KEY`, `GROQ_MODEL`) — explicaciones, cartas y CV adaptado en el notebook
- **Docker** + servicio **Qdrant** — memoria Mem0 (`QDRANT_URL`)
- Sin Groq y sin Mem0 la selección funciona si SQLite está operativo

### 1. Instalar dependencias

```powershell
cd ruta\a\Job-Helper
uv sync
uv run playwright install chromium
```

El paquete `jupyter` (Notebook clásico) se instala con `uv sync`.

### 2. Perfil y criterios

```powershell
Copy-Item profile.example.md profile.md
Copy-Item criteria.example.yaml criteria.yaml
Copy-Item cv.example.md cv.md
```

`profile.md`, `criteria.yaml` y `cv.md` están en `.gitignore`: no subas tus datos reales al repositorio. En modo prueba el notebook usa `cv.example.md` (datos ficticios). Foto opcional: `cv-photo.jpg` o `cv-photo.png` junto a `cv.md` (también ignorados).

Comprobar que los criterios cargan:

```powershell
uv run python -c "from pathlib import Path; from job_helper.infrastructure.storage.criteria import load_criteria; load_criteria(Path('criteria.example.yaml'))"
```
### 3. Variables de entorno (opcional)

```powershell
if (-not (Test-Path .env)) { Copy-Item .env.example .env }
# Si .env ya existe, añade solo las líneas que falten desde .env.example
```

| Variable | Uso |
| --- | --- |
| `GROQ_API_KEY`, `GROQ_MODEL` | Explicaciones de encaje y generación de cartas y CV (notebook) |
| `QDRANT_URL` | URL del servidor Qdrant (por defecto `http://localhost:6333`) |

### 4. Abrir la interfaz Jupyter

Desde la raíz del proyecto:

```powershell
uv run jupyter notebook
```

En el navegador, abre `notebooks/daily_shortlist.ipynb`. Ejecuta las celdas en orden.

| Paso en el notebook | Qué hace |
| --- | --- |
| Comprobación del entorno | Valida `profile.md`, `criteria.yaml`, SQLite, bloqueos y estado de Groq/Mem0. |
| Modo **Prueba** | Ofertas ficticias en JSON, carpeta `data/notebook-prueba`, sin red ni Mem0. Con la casilla **Groq** desactivada (por defecto) no hay llamadas a APIs externas: funciona **sin conexión**. **Groq** opcional: si la activas y cargas `.env`, usa solo `profile.example.md` y fixtures de prueba. |
| Modo **Habitual** | Usa el mismo `data/` que la terminal (SQLite, `runs.jsonl`, bloqueos). Exige Chrome instalado antes de ejecutar. |
| Reiniciar datos de prueba | Botón en el notebook: borra solo `data/notebook-prueba` sin tocar tus datos reales. |
| Sesión LinkedIn | Botón **Iniciar o revisar sesión en LinkedIn**: abre Chrome con el perfil dedicado; inicio manual, sin automatizar el portal. Con `run-block` activo puedes revisar la sesión, pero la búsqueda automática sigue bloqueada. |
| Chrome desde Jupyter | La selección habitual y Playwright se ejecutan en un hilo dedicado para no chocar con el kernel de Jupyter. |
| Documentos de candidatura | Tras la selección, si Groq está configurado: **Generar paquete (carta + CV)** para ofertas ≥ umbral. Cada oferta queda en `data/offers/{id}/` (o `data/notebook-prueba/offers/` en prueba). Un fallo en una oferta no detiene el resto. Debajo, el workspace de carta por oferta: genera, edita, copia y exporta (solo **español** o **inglés**). **Regenerar** deja tu borrador intacto hasta que pulses **Usar nueva versión en el borrador**. Sobrescribir pide confirmación si ya hay ficheros. En **Jupyter dentro de Docker** la copia automática al portapapeles no está disponible: selecciona el borrador y usa **Ctrl+C**. |

El notebook versionado no incluye salidas guardadas; antes de commitear, no guardes celdas con ofertas reales visibles (usa **Cell → All Output → Clear** si hace falta). Opcional: `uv run pre-commit install` (hook local que rechaza notebooks con outputs o `execution_count` guardados).

Para modo habitual con Groq o Mem0, arranca Jupyter con variables cargadas, por ejemplo:

```powershell
uv run --env-file .env jupyter notebook
```

### 5. Probar con datos ficticios (terminal, opcional)

El modo `FILE` **no llama a Groq ni a Mem0** (memoria nula y sin explainer). No hace falta `.env` ni Docker. Usa plantillas y fixtures del repositorio; crea un `data/` aislado:

```powershell
uv run python -c @"
from pathlib import Path
from job_helper.composition import OfferSourceMode, build_app

app = build_app(
    offer_source_mode=OfferSourceMode.FILE,
    fixtures_root=Path('tests/fixtures/linkedin'),
    criteria_path=Path('tests/fixtures/criteria-backend-madrid.yaml'),
    profile_path=Path('profile.example.md'),
    data_dir=Path('data/tmp-daily-test'),
)
result = app.run_daily_selection()
print(app.format_selection(result))
"@
```

Comprueba: como mucho **cinco** ofertas; todas ≥ `fit_threshold`; orden descendente; mensaje claro si no hay candidatas.

### 6. Ejecutar con LinkedIn (tu perfil real)

Job-Helper **no está afiliado ni avalado por LinkedIn**. La automatización usa tu sesión personal y puede entrar en conflicto con los términos del portal; la responsabilidad del uso recae en la titular.

1. Copia `profile.example.md` → `profile.md` y edítalo con tu información.
2. Ajusta `criteria.yaml` a tus búsquedas.
3. **Primer acceso a LinkedIn:** inicia sesión a mano con el perfil dedicado de Chrome (ver [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md), sesión de navegador).
4. Ejecuta el flujo con el modo por defecto (`linkedin`). Si usas Groq o Mem0, carga `.env` con `--env-file`:

```powershell
uv run --env-file .env python -c @"
from job_helper.composition import build_app
app = build_app()
result = app.run_daily_selection()
print(app.format_selection(result))
"@
```

Si aparece CAPTCHA, restricción o cierre de sesión, la ejecución se frena y crea `data/run-block`. Borra ese fichero **a mano** solo cuando hayas revisado la situación.

### Mem0 y Qdrant (opcional)

```powershell
docker compose up -d qdrant
docker compose ps qdrant
curl http://localhost:6333/healthz
```

Si Mem0 no puede arrancar, la aplicación usa memoria nula y sigue con SQLite. Datos en `data/qdrant-storage/` (gitignore). Parar: `docker compose stop qdrant`.

## Privacidad, seguridad y límites de las fuentes

- **Local:** perfil, criterios, SQLite (`data/offer-scores.sqlite`), recuperación (`daily-selection-recovery.json` o fila en SQLite), logs y sesión de Chrome permanecen en tu máquina (`data/` en gitignore). SQLite guarda puntuaciones, explicaciones y, en `offer_snapshot`, un JSON completo de la oferta (incluye descripción) para re-puntuar sin volver a abrir la ficha. No persiste el contacto visible en la ficha de LinkedIn. Mem0 (opcional) almacena texto resumido de encaje y explicación, no la descripción íntegra de la oferta.
- **Groq (único destino externo de IA):** solo si configuras clave y modelo y activas el flujo correspondiente.
  - **Explicación de encaje** (`GroqFitExplainer`): envía perfil (`redact_contact_text`), preferencias y rúbrica de `criteria.yaml`, puntuación y dimensiones ya calculadas, y campos seleccionados de la oferta (incluye descripción, con el mismo saneamiento de contacto en textos). No envía URL ni `linkedin_id`.
  - **Carta de presentación** (`GroqCoverLetterGenerator`): envía perfil y preferencias con saneamiento más estricto (`sanitize_text_for_cover_letter_prompt`), campos de la oferta (sin salario anual en el payload), plantilla de referencia acotada, idioma de salida, hechos del currículum modelo (cuerpo sin bloque de contacto) y, si existen, `fit_hints` derivados de la explicación. Antes de la llamada se comprueba el payload con `assert_prompt_payload_has_no_forbidden_pii`; la respuesta se filtra con `cover_letter_output_has_forbidden_pii`. Son reglas por patrones: **no garantizan** anonimización total ni evitan que quede información identificable en texto libre del perfil; Groq actúa como encargado del tratamiento en su infraestructura.
  - **Currículum adaptado** (`GroqAdaptedCvGenerator`): envía el cuerpo del CV modelo saneado (sin nombre, contacto ni fotografía; `cv_section_outline` solo con encabezados de sección), perfil saneado, oferta (sin salario), idioma y `fit_hints` opcionales. Tras la respuesta, `adapted_cv_grounding` y `generated_document_checks` contrastan el JSON y el Markdown con el modelo; el contacto y la foto se fusionan solo en local. Si el PDF falla tras un CV nuevo, se elimina un `cv.pdf` anterior para no mezclar versiones. Los fallos de Groq (red, cuota, clave) muestran mensajes seguros sin secretos.
- **Documentos en disco:** el lote escribe bajo `data/offers/{id}/` (o `data/notebook-prueba/offers/` en prueba) `cover-letter.md`, `cv.md` y `cv.pdf` si el PDF se genera. El workspace de carta guarda el borrador en la sesión hasta que exportas a `cover-letter.md` en esa misma carpeta. Cartas antiguas en `data/cover-letters/{id}.md` se copian a la carpeta de la oferta si el destino aún no existe.
- **LinkedIn:** automatización con tu sesión; **no** implica autorización del portal. El parser HTML **no está verificado** contra el sitio en producción (solo fixtures de prueba).
- **Decisión humana:** la herramienta no envía candidaturas ni decide por terceros.

Más detalle: [docs/security.md](docs/security.md), [docs/dpia.md](docs/dpia.md), [docs/ai-act.md](docs/ai-act.md).

## Resolución de problemas frecuentes

| Síntoma | Qué comprobar |
| --- | --- |
| `RunBlockedError` / ejecución bloqueada | Existe `data/run-block` tras un riesgo detectado; revisa LinkedIn y borra el fichero si procede. |
| No hay sesión de LinkedIn | Cookie `li_at` válida; usar flujo de primer login con Chrome dedicado (`.job-helper/chrome-profile`). |
| Chrome no arranca o CDP no responde | Puerto en `data/chrome-port`; cierra procesos Chrome colgados; revisa permisos en Windows. |
| Sin explicaciones Groq | `GROQ_API_KEY` y `GROQ_MODEL` en `.env`; sin ellas la puntuación y la selección siguen. |
| CV: falta el modelo | En habitual copia `cv.example.md` a `cv.md`; en prueba el notebook lee `cv.example.md`. Sin Groq no se llama al proveedor. |
| Mem0 / Qdrant fallan | `docker compose ps qdrant` y `QDRANT_URL`; la selección sigue sin Mem0. |
| Error SQLite / `failed` en `runs.jsonl` | Permisos de escritura en `data/`; espacio en disco. |
| Ofertas ya vistas | Comportamiento esperado: `seen_ids` en SQLite evita repetir ids procesados. |
| El notebook no arranca | `uv sync`; ejecutar desde la raíz del proyecto para que Python encuentre `job_helper`. |
| Modo prueba sin ofertas | Revisa el umbral en `tests/fixtures/criteria-backend-madrid.yaml`. |
| «Sin evaluar» en tarjetas | Groq inactivo o sin respuesta válida; la puntuación local no cambia. |

## Calidad del código

```powershell
uv run pytest
uv run ruff check
uv run ruff format --check
uv run lint-imports
```

## Documentación técnica

| Documento | Contenido |
| --- | --- |
| [docs/CONSTITUTION.md](docs/CONSTITUTION.md) | Objetivo, alcance y principios |
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | Capas, flujo de selección diaria, puntuación, Chrome, fronteras |
| [docs/system-card.md](docs/system-card.md) | Ficha del sistema y límites de uso |
| [docs/security.md](docs/security.md) | Activos, amenazas y mitigaciones |
| [docs/dpia.md](docs/dpia.md) | Evaluación orientativa de privacidad (RGPD) |
| [docs/ai-act.md](docs/ai-act.md) | Clasificación orientativa AI Act |
| [AGENTS.md](AGENTS.md) | Guía breve para agentes y comandos del repo |