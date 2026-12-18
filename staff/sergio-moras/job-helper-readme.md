# job-helper

Ayuda personal para buscar trabajo en LinkedIn. Busca ofertas, descarta las que no cumplen mis criterios, puntúa el resto y me enseña cinco como máximo. Para las que elijo, monta un CV y una carta con mis propios textos.

Repositorio: [SergioMoras/job-helper](https://github.com/SergioMoras/job-helper) (privado), a partir de [venturars/job-helper](https://github.com/venturars/job-helper).

Vídeo de presentación: [YouTube](https://youtu.be/PWLh3teUADo)

## Problema que resuelve

Las ofertas de mi sector aparecen con títulos muy distintos, y muchas no encajan por el nivel, los viajes o la ubicación. Leerlas una a una y preparar cada candidatura lleva horas.

## Qué hace

1. **Busca en LinkedIn.** Usa un Chrome con perfil propio, en el que inicio sesión a mano. Escribe los puestos y la ubicación y aplica los filtros de modalidad y de fecha.
2. **Descarta.** Quita las ofertas repetidas, las ya decididas y las que no cumplen mis criterios de idioma, antigüedad, modalidad, ubicación o salario.
3. **Puntúa.** Siete notas de 0 a 100, con los pesos de `criteria.yaml`: tecnologías, nivel, modalidad y ubicación, salario, confianza en la empresa, tamaño y desplazamientos.
4. **Me deja decidir.** En el notebook elijo para qué ofertas quiero documentos, cuáles marco como vistas y cuáles descarto. Las demás quedan pendientes.
5. **Prepara el CV y la carta.** Los guarda en Markdown y en PDF.
6. **Frena ante un riesgo.** Si LinkedIn pide verificación o cierra la sesión, para y no vuelve a arrancar hasta que quito el bloqueo a mano.

## Decisiones de diseño

| Decisión | Motivo |
| --- | --- |
| La nota se calcula sin modelos | La misma oferta da siempre la misma nota y puedo ver de dónde sale. |
| Ningún modelo escribe en el CV ni en la carta | Los modelos solo ordenan las viñetas y eligen un párrafo. Así no se inventan experiencia. |
| Control antes de guardar | Cada cifra, tecnología, cargo y nombre propio tiene que aparecer en mis textos. Si no, el documento no se guarda. |
| Los viajes tienen nota propia | En mi sector cambian mucho de una oferta a otra. |
| Todo en mi ordenador | Los modelos corren en Ollama y mis datos no van a un servicio externo. |
| La aplicación no solicita ofertas | Yo reviso los documentos y envío cada candidatura. |

## Arquitectura

Arquitectura en capas en `src/job_helper/`:

| Capa | Contenido |
| --- | --- |
| Dominio | Ofertas, criterios, exclusiones, puntuación, señales de riesgo y control de los documentos. |
| Aplicación | Casos de uso y sus puertos. |
| Infraestructura | Chrome y LinkedIn, ficheros y SQLite, Ollama y la memoria. |
| Bootstrap | Une las piezas para el notebook. |

`uv run lint-imports` comprueba siete contratos entre las capas.

## Stack

- Python 3.13 con uv
- Playwright, conectado a Google Chrome
- Ollama, con `llama3.2` y `nomic-embed-text`
- Mem0 con Qdrant en Docker, y SQLite
- JupyterLab
- pytest, Ruff e import-linter
- delivery-workflow para las issues, las specs y las pull requests

## Privacidad y cumplimiento

- Mi perfil, mis criterios, mi CV, mis cartas, los datos y los documentos generados quedan fuera de git. El repositorio trae plantillas con datos ficticios.
- `docs/` incluye la clasificación del AI Act, la DPIA, la ficha del sistema y el análisis de seguridad. Son orientativos y no certifican cumplimiento.

## Verificación

- Pasan 2587 tests, Ruff y los siete contratos.
- Las notas están contrastadas con el texto de 47 anuncios reales.
- La búsqueda, la lista, la decisión y los PDF están probados con ofertas reales de LinkedIn.

## Límites

- Lee los anuncios con listas cerradas de palabras. Si una empresa lo escribe de otra forma, el dato queda sin leer.
- Cada ejecución abre 30 ofertas como máximo, y las pendientes se vuelven a abrir.
- Si LinkedIn cambia su página, la búsqueda puede dejar de funcionar.
- Un anuncio que no dice su modalidad no se descarta por eso, y tengo que comprobarla.
