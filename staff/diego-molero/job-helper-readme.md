# Job Helper

Asistente personal para buscar empleo en LinkedIn y preparar candidaturas desde un notebook de Jupyter. Compara las ofertas con tu perfil y tus criterios, muestra hasta cinco que superan el umbral de encaje y te permite preparar un CV y una carta para la oferta que elijas.

- [Repositorio del proyecto y guía de instalación](https://github.com/moolero12/job-helper/tree/staging)
- [Vídeo de presentación en YouTube](https://youtu.be/Q6E32tMN2Jg)

## Qué hace

1. **Busca ofertas en LinkedIn.** Usa un perfil dedicado de Chrome en el que inicias sesión a mano. Aplica los criterios de búsqueda y evita volver a abrir ofertas ya vistas.
2. **Ordena las ofertas por encaje.** Usa reglas con pesos configurables en `criteria.yaml`. La puntuación combina seis factores: tecnologías, nivel de experiencia, modalidad y ubicación, salario, confianza y tamaño de la empresa.
3. **Guarda el estado de las ofertas y la memoria semántica.** SQLite registra las ofertas vistas, rechazadas o marcadas como aplicadas. Mem0 y Qdrant guardan la memoria semántica. Si LinkedIn pide una verificación, detecta actividad inusual o cierra la sesión, la búsqueda se detiene.

## Funcionalidades añadidas

- **Lista provisional y progreso en directo.** La búsqueda se ejecuta en segundo plano. La barra muestra cuántas búsquedas se han hecho, cuántas ofertas se han abierto y cuántos registros se han guardado en memoria. Tras abrir cinco ofertas puedes consultar las mejores hasta ese momento y empezar una candidatura mientras la búsqueda continúa. El número que seleccionas corresponde a la última lista que has mostrado.
- **CV adaptado al puesto.** El modelo recibe tu CV original en Markdown y la oferta seleccionada. Usa el CV como fuente de los datos sobre tu experiencia y destaca lo más relevante para el puesto. El borrador se guarda como `cv-adaptado.md`.
- **Carta basada en el CV revisado.** Después de revisar el CV adaptado, puedes generar `carta-presentacion.md` a partir de ese archivo y la oferta. Puedes añadir notas sobre la cultura de la empresa basadas en fuentes, como en el [ejemplo de Viewnext](https://github.com/moolero12/job-helper/blob/staging/examples/cultura-empresa.md). Ambos borradores se guardan en `output/candidaturas/<id>/`. Tú revisas los documentos y decides si envías la candidatura.
- **Candidatura a partir de una oferta local.** Puedes copiar el título, la empresa y la descripción a `data/oferta.json` y activar `usar_oferta_local`. Así puedes preparar los documentos de una oferta que encontraste por tu cuenta, sin abrir Chrome ni levantar Qdrant.

## Cómo probarlo

Abre [`notebooks/daily_shortlist.ipynb`](https://github.com/moolero12/job-helper/blob/staging/notebooks/daily_shortlist.ipynb) después de seguir la [guía de instalación](https://github.com/moolero12/job-helper/tree/staging#inicio-rápido). El paso 3 inicia la búsqueda, el 4 muestra la lista y el 5 prepara los documentos. Para generar el CV, guarda primero el original en `data/cv.md`.

El proyecto usa Python 3.13, JupyterLab, Playwright y Chrome para la búsqueda, SQLite para el estado y Mem0 con Qdrant para la memoria semántica. La redacción usa el modelo de chat configurado, que puede ejecutarse en local con Ollama. Si configuras un proveedor remoto para redactar, recibe el CV correspondiente, el título, la empresa y la descripción de la oferta, además de las notas de cultura si las activas.
