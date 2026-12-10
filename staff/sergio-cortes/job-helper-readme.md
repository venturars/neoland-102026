# job-helper

Shortlist diaria de ofertas de LinkedIn, local y con coste cero. Lee las ofertas desde el Chrome de la persona por CDP, descarta las que no cumplen sus criterios, puntúa el resto con un modelo de Ollama en su máquina según su perfil y deja el top del día en un fichero markdown.

Repositorio: [sergiocortessat/job-helper](https://github.com/sergiocortessat/job-helper).

## Vídeos

- [job-helper-tailoring](https://youtu.be/sYn7ct68ouc): adaptación del CV y de la carta a una oferta.
- [job-helper-daily run](https://youtu.be/JcfyQnU9wD8): ejecución del día y obtención de la shortlist.

## Problema que resuelve

Buscar trabajo en LinkedIn consume horas: leer ofertas que no encajan y descartarlas a mano. job-helper automatiza la lectura y el filtrado, y deja una puntuación con motivos que se pueden comprobar en el texto de la oferta. La persona decide a qué ofertas postula.

## Qué hace

1. **Se conecta al Chrome de la persona por CDP.** Usa un perfil dedicado de Chrome. El login en LinkedIn lo hace la persona a mano.
2. **Lanza las búsquedas de `criteria.yaml`.** Quita las ofertas ya vistas y repetidas, y descarta por las exclusiones antes de puntuar.
3. **Puntúa con un modelo local.** Ollama corre en la máquina de la persona. Si el modelo no encuentra cifra de salario, esa nota queda fuera del total.
4. **Cita el texto de la oferta.** Una nota cuya cita no aparece literal en la oferta se marca y no se da por buena.
5. **Guarda el histórico.** Guarda el estado de cada oferta, una memoria semántica de las ofertas aplicadas y rechazadas, y las shortlists.
6. **Adapta CV y carta.** `tailor` adapta el CV y, si se pide, la carta a una oferta guardada. Escribe en `data/tailored/`, y la persona revisa el resultado antes de enviarlo.
7. **Frena ante riesgo.** Si LinkedIn muestra una señal de riesgo, el día para, queda bloqueado y no reintenta. El desbloqueo es manual.

## Decisiones de diseño

- **Todo en local.** No hay servicio en la nube ni varias personas. LangSmith solo se usa si la persona lo activa.
- **Sin acciones en LinkedIn.** No postula, no envía mensajes y no inicia sesión por la persona.
- **Volumen bajo y ritmo humano.** Los límites y las pausas viven en `criteria.yaml`.
- **Honestidad documental.** La documentación declara sus huecos y no afirma cumplimiento legal.

## Arquitectura

Arquitectura en capas dentro de `src/job_helper/`, con esta jerarquía: presentación e infraestructura por encima de aplicación, aplicación por encima de dominio, y dominio por encima de `shared`. Los notebooks de `notebooks/` y la terminal son la presentación; los casos de uso están en la aplicación; las reglas están en el dominio. `lint-imports` comprueba que las dependencias respetan esas capas, y que LangChain, LangGraph, Playwright y Mem0 solo se usan desde infraestructura.

## Stack

- Python 3.12 con uv
- Ollama para el modelo que puntúa y para los embeddings (`nomic-embed-text`)
- Playwright, conectado por CDP al Chrome de la persona
- LangChain y LangGraph, Mem0 para la memoria semántica
- Jupyter y terminal como interfaces
- pytest, Ruff e import-linter para la verificación

## Privacidad y cumplimiento

- `config/`, `data/` y `.env` viven en la máquina de la persona y no van a git. El repositorio incluye plantillas en `templates/`.
- Los datos personales del tratamiento están declarados en `docs/CONSTITUTION.md`. La DPIA sigue pendiente de revisión jurídica.
- Documentación de compliance en `docs/`: clasificación del AI Act (propuesta de riesgo mínimo, con huecos), DPIA, system card y modelo de amenazas. Son borradores con huecos marcados y no certifican cumplimiento.

## Uso local

```bash
uv sync
docker compose up -d
docker compose exec ollama ollama pull qwen3.5:9b
docker compose exec ollama ollama pull nomic-embed-text
cp .env.example .env
mkdir -p config
cp templates/profile.example.md config/profile.md
cp templates/criteria.example.yaml config/criteria.yaml
scripts/start-chrome.sh
uv run job-helper
```

Antes de lanzar el día, inicia sesión en LinkedIn a mano en la ventana de Chrome que abre `scripts/start-chrome.sh`, con la interfaz en inglés. La puesta en marcha completa está en el [README del proyecto](https://github.com/sergiocortessat/job-helper/blob/staging/README.md).

## Verificación

```bash
uv run ruff check .
uv run ruff format --check .
uv run pytest
uv run lint-imports
```

Los tests no abren navegador ni red: usan páginas y clientes falsos.

## Límites

- Una sola persona, en su ordenador. No es un servicio multiusuario ni una herramienta de selección de personal.
- Depende del HTML y de la interfaz en inglés de LinkedIn: si cambian, la extracción hay que ajustarla.
- Automatizar LinkedIn puede ir contra sus condiciones de uso. La persona que lo ejecuta lo asume.
- Los documentos adaptados son borradores generados por IA. La responsabilidad de enviarlos es de la persona.
