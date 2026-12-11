# Job Helper (Ella de Yavorsky)

Proyecto del bootcamp Neoland. Creé una herramienta local para buscar ofertas de empleo, entender cuáles encajan conmigo y preparar el CV y la carta para la oferta que yo elija. [Repositorio de Job Helper](https://github.com/Elladeyavorsky/job-helper/tree/adcab3096cf919b9c92b8eaefd189ab2503451e3)

---

## Problema

Busco un puesto junior de automatización que sea remoto en Europa o híbrido en Barcelona si encaja bien con lo que sé hacer. En LinkedIn encontraba ofertas con títulos parecidos y requisitos distintos. Tenía que revisar cada anuncio, recordar cuáles había visto y preparar el CV y la carta para cada candidatura.

Quería hacer ese recorrido desde un sitio y poder ver por qué una oferta me salía recomendada.

---

## Qué hace

1. **Configurar mis criterios.** Uso `profile.md` para el perfil y las tecnologías y `criteria.yaml` para los filtros, los pesos y los topes de búsqueda.
2. **Buscar ofertas.** Pulso **Buscar en LinkedIn** desde Jupyter. Chrome usa el perfil del proyecto y la primera sesión se inicia a mano. También puedo revisar ofertas de un fichero local. En mis pruebas usé un máximo de dos búsquedas y tres aperturas por ejecución.
3. **Comparar el encaje.** La rúbrica evalúa tecnologías, nivel, modalidad y ubicación, salario, confianza y tamaño de la empresa. Veo las seis notas y hasta cinco recomendaciones que alcanzan el umbral.
4. **Preparar la candidatura.** Elijo una oferta recomendada o guardada. Job Helper prepara un ZIP con `Oferta.txt`, el CV adaptado en `CV.pdf` y la carta editable en `Carta.docx`.
5. **Registrar mi decisión.** Marco las ofertas a las que ya apliqué o que no me interesan. Las marcas se guardan en SQLite y se tienen en cuenta al recomendar ofertas.
6. **Consultar ofertas parecidas.** Con la memoria opcional puedo ver ofertas similares que ya marqué.

[Vídeo de apoyo · Demostración de Job Helper](https://youtu.be/AYwMD1ZxUHA)

---

## Decisiones de diseño

| Decisión | Motivo |
| --- | --- |
| Rúbrica reproducible | Puedo ver cómo se formó la nota y cambiar los pesos de mis criterios. |
| Comparar las tecnologías que pide el anuncio | Una herramienta que domino cuenta por completo y una que estoy aprendiendo cuenta parcialmente. |
| Separar los requisitos de remoto e híbrido | El remoto en Europa y Barcelona recibe el mismo trato. Para el híbrido en Barcelona pido además un encaje técnico mínimo. |
| Guardar las ofertas ya abiertas | Puedo repetir la búsqueda y usar el anuncio guardado para preparar otro ZIP. |
| Mantener el diseño de mi CV | El PDF conserva la foto circular, la tipografía Inter y los encabezados de mi CV base. Reordeno las viñetas pertinentes y conservo los hechos. |
| Revisar la candidatura personalmente | Yo elijo la oferta, reviso el CV y la carta y envío cada candidatura. |

---

## Arquitectura en capas

| Capa | Responsabilidad |
| --- | --- |
| Presentación | Notebook de Jupyter con controles para buscar, generar el ZIP y marcar ofertas. |
| Composición | Conecta las rutas y los adaptadores con los casos de uso. |
| Aplicación | Coordina la lectura, la selección, el seguimiento y la preparación de documentos. |
| Dominio | Aplica la rúbrica, las exclusiones y los límites. |
| Infraestructura | Lee LinkedIn, guarda el historial, conecta Ollama y exporta los documentos. |

La puntuación se calcula en Python. Ollama redacta la carta y propone qué viñetas destacar dentro de los bloques del CV. El notebook muestra qué palabras de la oferta ya aparecen en el CV y cuáles conviene revisar.

---

## Stack

| Área | Tecnología |
| --- | --- |
| Entorno | Python 3.13 y `uv` |
| Interfaz | JupyterLab e ipywidgets |
| Lectura | Google Chrome y Playwright |
| Configuración e historial | YAML y SQLite |
| Documentos | Ollama local, ReportLab y python-docx |
| Memoria opcional | Mem0, Qdrant y embeddings con Ollama |
| Verificación | pytest, Ruff e import-linter |

---

## Privacidad y cumplimiento

- El perfil real, los criterios personales, el CV base, la foto, la sesión de Chrome y los documentos generados se guardan en archivos y directorios locales excluidos de Git.
- El modelo de candidaturas se ejecuta en Ollama local. Si se configura la memoria opcional con otro servidor de Ollama, los embeddings se calculan allí.
- Ante un cierre de sesión o una señal de riesgo de LinkedIn, la lectura se detiene. `data/run-block` impide abrir Chrome desde el notebook hasta revisar la incidencia.

---

## Uso local

Desde la raíz del proyecto, prepara el entorno y las plantillas.

```bash
uv sync
[ -f profile.md ] || cp profile.example.md profile.md
[ -f criteria.yaml ] || cp criteria.example.yaml criteria.yaml
[ -f offers.yaml ] || cp offers.example.yaml offers.yaml
uv run jupyter lab notebooks/select_and_score_offers.ipynb
```

En Jupyter, **Run → Run All Cells** muestra los controles. **Revisar archivo local** permite probar la puntuación con datos de ejemplo. Para preparar candidaturas, usa tu CV base en `data/cv-base.md` y abre Ollama con el modelo `llama3.2`, que es el predeterminado. Para buscar en LinkedIn, inicia sesión a mano con el perfil de Chrome del proyecto. [Guía de uso](https://github.com/Elladeyavorsky/job-helper/blob/adcab3096cf919b9c92b8eaefd189ab2503451e3/README.md)

---

## Verificación

- Ejecuté **1.069 pruebas** en una copia limpia de la revisión `adcab30`. Pasaron también Ruff y los siete contratos de importación.
- En las pruebas de LinkedIn comprobé el tope de tres aperturas y que la segunda ejecución abrió anuncios distintos. Comprobé también que el bloqueo impide abrir Chrome cuando está activo.
- Abrí el ZIP y verifiqué sus tres archivos. Comprobé que se puede extraer el texto del PDF y que el notebook versionado queda sin salidas guardadas.

---

## Límites y fuera de alcance

- El flujo está pensado para una persona y se ejecuta en su equipo.
- La lectura de LinkedIn depende de la interfaz que muestra Chrome. Un cambio en esa interfaz puede requerir revisar el lector.
- La detección de tecnologías depende del texto del anuncio y del vocabulario que reconoce el programa. La nota sirve para decidir qué revisar. El ATS de cada empresa hace su propia evaluación.
- Cada candidatura requiere que yo revise los documentos y los envíe.

---

## Fases implementadas (índice)

1. Criterios, exclusiones y puntuación explicable.
2. Lectura de LinkedIn con topes, deduplicación y bloqueo por riesgo.
3. Historial de ofertas y marcas en SQLite.
4. Preparación de CV en PDF y carta en Word, con descarga en ZIP.
5. Panel de Jupyter con botones y desplegables.
