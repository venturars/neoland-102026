# job-helper

Ayuda personal y local para buscar empleo. Cada día propone una lista corta, de cinco ofertas de LinkedIn como mucho, que encajan con el perfil de quien la ejecuta. Para cada oferta elegida adapta el CV y la cover letter modelo de esa persona.

Repositorio: [RaulSantamaria1994/job-helper](https://github.com/RaulSantamaria1994/job-helper).

## Vídeos

- [Lanzamiento](https://youtu.be/2PoHtJfAnXs): arranque del proyecto y obtención de la shortlist diaria.
- [CV y cover letter](https://youtu.be/-ZA6R_i6mlU): adaptación del CV y de la cover letter a las ofertas elegidas.

## Problema que resuelve

Buscar trabajo en LinkedIn consume horas: leer ofertas que no encajan, descartar a mano las que piden otro idioma o otra seniority y reescribir el CV para cada candidatura. job-helper automatiza la lectura y el filtrado, puntúa el encaje con reglas explícitas y deja un borrador de CV y de carta por oferta. La persona decide y envía.

## Qué hace

1. **Se engancha al Chrome de la persona por CDP.** No lanza un navegador propio, no teclea usuario ni contraseña: el login en LinkedIn es manual.
2. **Busca a ritmo humano.** Escribe letra a letra, hace pausas y abre pocas páginas. Los topes de búsquedas, ofertas abiertas y páginas de empresa viven en `criteria.yaml`.
3. **Excluye antes de puntuar.** Filtros duros por título, descripción, tecnologías, idioma exigido, seniority, empresa, sector y tipo de contrato.
4. **Completa señales de empresa.** Si el detalle de la oferta no trae tamaño ni señales de confianza, visita la página de empresa (dos al día como máximo) y solo usa lo visible allí.
5. **Puntúa en código.** Seis criterios con pesos que suman 100: stack 34, seniority 16, modalidad 18, salario 10, confianza 14 y tamaño 8. Umbral por defecto: 63. El salario ausente no penaliza. Si no hay cinco ofertas por encima del umbral, lista menos.
6. **Recuerda.** Guarda el perfil y las ofertas puntuadas en una memoria semántica (Mem0 con Qdrant local).
7. **Gestiona estados.** Desde el notebook se listan las ofertas guardadas como nuevas, vistas o rechazadas, y se marcan.
8. **Adapta documentos.** En dos celdas separadas se eligen las ofertas para las que adaptar `cv.md` y `cover-letter.md`. El modelo solo reordena y reformula lo que ya está en el CV: no inventa experiencia, cifras ni tecnologías. Cada celda avisa de los nombres de la oferta que aparecen en el documento adaptado y no en el modelo, para revisarlos antes de enviar.
9. **Frena ante riesgo.** Si LinkedIn muestra un CAPTCHA, actividad inusual o una sesión cerrada, la ejecución para y crea un fichero de bloqueo. El desbloqueo es manual.

## Decisiones de diseño

- **La IA no puntúa.** El encaje sale de reglas deterministas en el dominio, con subnotas visibles y una frase de por qué. Así el resultado es reproducible, testeable y explicable.
- **La IA solo redacta.** El chat de OpenCode adapta el CV y la carta y alimenta la memoria semántica. Nunca decide qué oferta encaja.
- **Solo lectura en LinkedIn.** No envía mensajes, no conecta, no postula.
- **Todo en local.** No hay aplicación web ni servicio en la nube. El producto es el paquete Python `job_helper`; el notebook de Jupyter solo valida la entrada, llama al caso de uso y muestra el resultado.

## Arquitectura

Arquitectura en capas dentro de `src/job_helper/`:

| Capa | Contenido |
| --- | --- |
| Presentación | `notebooks/daily.ipynb`, con celdas delgadas. |
| Aplicación | Casos de uso (construir la shortlist, listar ofertas, marcar estado, adaptar CV, adaptar cover letter) y sus puertos, uno por archivo. |
| Dominio | Reglas sin entrada ni salida: exclusiones, deduplicación, puntuación, presupuesto de volumen, ritmo humano, detección de riesgo, extracción de tarjetas y detalle. |
| Infraestructura | `browser/` (Playwright, solo `connect_over_cdp`), `ai/` (Mem0 y OpenCode), `storage/` (YAML, SQLite, ficheros). Independientes entre sí. |
| Shared | Catálogo de errores. |
| Bootstrap | Raíz de composición: único sitio donde se crean las dependencias concretas. |

Las fronteras se comprueban con import-linter (`uv run lint-imports`): capas, independencia de los adaptadores, Playwright solo en `browser`, PyYAML solo en `storage`, Mem0 y OpenAI solo en `ai`.

## Stack

- Python 3.13 con uv
- Pydantic para los modelos de dominio
- Playwright, conectado por CDP al Chrome de la persona
- Mem0 con Qdrant local (Docker, `127.0.0.1:6334`)
- OpenCode para embeddings y chat
- SQLite para el estado de las ofertas
- Jupyter como interfaz
- pytest, Ruff e import-linter para la verificación

## Privacidad y cumplimiento

- Perfil, criterios, CV y cover letter reales viven en ficheros locales fuera de git. El repositorio incluye plantillas `*.example`.
- El contacto del equipo de contratación que muestra una oferta solo vive en memoria durante la ejecución: no se escribe en disco ni se envía a OpenCode.
- El README del proyecto publica el aviso del artículo 14 del RGPD para los equipos de contratación.
- Documentación incluida: constitución, arquitectura, clasificación orientativa del AI Act (riesgo limitado, uso propio), evaluación de impacto en protección de datos (DPIA), modelo de amenazas y ficha del sistema.
- Mitigación de inyección de instrucciones: la descripción de la oferta va delimitada y el prompt la trata como dato. La persona revisa siempre el documento antes de enviarlo.

## Uso local

```bash
cp profile.example.md profile.md
cp criteria.example.yaml criteria.yaml
cp cv.example.md cv.md
cp cover-letter.example.md cover-letter.md
uv sync
docker compose -f .mem0/docker-compose.yml up -d
```

Después se copia `.env.example` a `.env` con las credenciales de OpenCode, se abre Chrome con `--remote-debugging-port=9222` y sesión de LinkedIn iniciada a mano, y se lanza el notebook:

```bash
uv run --env-file .env jupyter notebook notebooks/daily.ipynb
```

## Verificación

```bash
uv run pytest
uv run ruff check
uv run ruff format --check
uv run lint-imports
```

La batería incluye más de 130 tests, con fixtures HTML ficticios para la extracción.

## Límites

- Una sola persona, en su ordenador. No es un servicio multiusuario ni una herramienta de selección de personal.
- Depende del HTML de LinkedIn: si cambia, la extracción hay que ajustarla.
- OpenCode es de pago; la puntuación no cuesta nada porque corre en local.
- Los documentos adaptados son borradores generados por IA. La responsabilidad de enviarlos es de la persona.
