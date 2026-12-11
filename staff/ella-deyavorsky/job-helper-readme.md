# Job Helper · Ella de Yavorsky

Proyecto del bootcamp Neoland. Creé una herramienta local para buscar ofertas, entender cuáles encajan conmigo y preparar el CV y la carta para una oferta concreta. [Versión de Job Helper para la entrega](https://github.com/Elladeyavorsky/job-helper/tree/adcab3096cf919b9c92b8eaefd189ab2503451e3)

## El problema

Busco un puesto junior de automatización que sea remoto en Europa o híbrido en Barcelona si encaja bien con lo que sé hacer. En LinkedIn encontraba ofertas con títulos parecidos y requisitos muy distintos. Tenía que revisar cada anuncio, recordar cuáles había visto y volver a preparar mi CV y mi carta para cada candidatura.

Quería tener ese recorrido en un sitio y poder ver por qué una oferta me salía recomendada.

## Qué hace

1. **Buscar.** Desde Jupyter puedo lanzar la búsqueda manual en LinkedIn con mi perfil de Chrome o revisar un fichero local de ofertas. En mi configuración de prueba hago hasta dos búsquedas y abro como máximo tres anuncios por ejecución.
2. **Comparar.** Aplica exclusiones y puntúa las ofertas por tecnologías, nivel, modalidad y ubicación, salario, confianza y tamaño de la empresa. Muestra hasta cinco recomendaciones y el desglose de cada nota.
3. **Preparar.** Elijo una oferta recomendada o guardada. Job Helper prepara un ZIP con el anuncio, el CV en PDF y la carta de motivación editable en Word.
4. **Marcar.** Guardo si ya apliqué o si la oferta no me interesa. Las marcas quedan en SQLite y se tienen en cuenta en las próximas recomendaciones.

## Decisiones de diseño

| Decisión | Motivo |
| --- | --- |
| Puntuar con una rúbrica configurable | Puedo ver de dónde sale la nota y ajustar un criterio concreto. Para la misma oferta, perfil y configuración, el resultado es reproducible. |
| Comparar las tecnologías que pide la oferta | En las primeras pruebas una oferta perdía puntos por herramientas de mi perfil que ni siquiera pedía. Ahora una tecnología dominada suma el crédito completo y una que estoy aprendiendo suma una parte. |
| Dar el mismo peso al remoto en Europa y Barcelona | Barcelona importa para el híbrido. En esa modalidad también pido un mínimo técnico adicional antes de recomendar la oferta. |
| Guardar las ofertas ya abiertas | Puedo repetir la búsqueda sin reabrir los mismos anuncios y generar documentos con el detalle ya guardado. |
| Mantener la revisión humana | La búsqueda se inicia desde el notebook. Yo reviso el CV y la carta y envío cada candidatura. |

El CV mantiene el diseño de mi CV base, con una columna de texto seleccionable. La adaptación ordena primero las viñetas más pertinentes dentro de cada bloque y conserva los hechos. El notebook señala qué palabras del anuncio están respaldadas por el CV y cuáles conviene revisar. Ollama redacta la carta en local.

## Arquitectura

| Capa | Responsabilidad |
| --- | --- |
| Presentación | Un notebook de Jupyter con controles para buscar, generar el ZIP y marcar ofertas. |
| Composición | Conecta las rutas y los adaptadores con los casos de uso. |
| Aplicación | Coordina la lectura, la selección, el seguimiento y la preparación de documentos. |
| Dominio | Aplica la rúbrica, las exclusiones y los límites de búsqueda. |
| Infraestructura | Chrome con Playwright, YAML, SQLite, Ollama y exportación con ReportLab y python-docx. |

Uso Python 3.13 y `uv` para el entorno, pytest para las pruebas, Ruff para el código e import-linter para comprobar las fronteras entre capas. La memoria opcional usa Mem0 y Qdrant para mostrar ofertas parecidas que ya marqué.

## Privacidad y control

- El perfil de búsqueda, el CV base, la configuración personal, la sesión de Chrome y los documentos generados se guardan en carpetas locales ignoradas por Git.
- La puntuación se calcula en Python. La carta se genera con un modelo de Ollama en el equipo. Si se configura la memoria opcional con otro servidor de Ollama, los embeddings se calculan allí.
- Si LinkedIn pide iniciar sesión de nuevo o muestra una señal de riesgo, la lectura se detiene. El fichero `data/run-block` impide abrir Chrome desde el notebook hasta revisar la incidencia.

## Cómo probarlo

El repositorio de producto es privado y requiere acceso para revisar el código. Desde su raíz, prepara el entorno y las plantillas locales.

```bash
uv sync
[ -f profile.md ] || cp profile.example.md profile.md
[ -f criteria.yaml ] || cp criteria.example.yaml criteria.yaml
[ -f offers.yaml ] || cp offers.example.yaml offers.yaml
uv run jupyter lab notebooks/select_and_score_offers.ipynb
```

En el notebook, **Run → Run All Cells** muestra los controles. **Revisar archivo local** permite probar la puntuación con datos de ejemplo. Para preparar candidaturas, usa `data/cv-base.md` como fuente de hechos y abre Ollama con el modelo `llama3.2`, que es el predeterminado. Para usar LinkedIn, inicia sesión a mano con el perfil del proyecto. [Guía de uso del repositorio](https://github.com/Elladeyavorsky/job-helper)

## Verificación y límites

- **1.069 pruebas pasan** en una copia limpia de la revisión de entrega `adcab30`. Ruff y los siete contratos de importación también pasan.
- En las pruebas de LinkedIn comprobé el tope de tres aperturas y que una segunda ejecución abrió anuncios distintos. El bloqueo impide abrir Chrome cuando está activo.
- Revisé el ZIP y comprobé que el texto del PDF se puede extraer. El encaje que muestra Job Helper sirve para orientar la revisión. Cada empresa puede usar su propio ATS.
- El lector depende de la interfaz de LinkedIn. Los requisitos técnicos detectados dependen del texto publicado y del vocabulario que reconoce el programa.

## Demostración

El vídeo recorre una búsqueda desde un fichero con ofertas ficticias, el desglose de una recomendación, la descarga del ZIP y el registro de una marca. [Ver demostración de Job Helper](job-helper-demo.mp4)
