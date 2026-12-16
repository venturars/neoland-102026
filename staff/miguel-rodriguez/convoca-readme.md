# Convoca

Convoca es una app para enviar mensajes masivos por WhatsApp con la API de Meta y hacerles seguimiento a las personas que contestan. La hice para Elite Training, una academia de Colombia que vende sus cursos por WhatsApp.

- [Video](https://www.youtube.com/watch?v=eGw2f8GUV7Y) de 1 min 47 s.
- [Código](https://github.com/mglnglxx/convoca-neoland).
- [Demo](https://168-119-102-53.sslip.io): entra con `demo@example.com` y `demo1234`.
- [Presentación](https://github.com/mglnglxx/convoca-neoland/blob/main/docs/presentacion.pdf).

## Qué agregué para el proyecto final

El «Resumen de IA», una tarjeta al lado de cada chat. Dice quién es la persona, qué cursos quiere, qué tan cerca está de inscribirse y qué puede hacer el asesor ahora. Un clic en el número de cada dato muestra el mensaje de donde salió.

También agregué «Borrar los datos de esta persona», que borra el contacto, sus mensajes, su resumen y sus registros en Langfuse.

## Dónde está cada requisito

| Requisito | Dónde verlo |
| --- | --- |
| Delivery workflow | [Más de 40 issues cerradas](https://github.com/mglnglxx/convoca-neoland/issues?q=is%3Aissue+is%3Aclosed), cada una con su pull request |
| Frontend | `src/web`, en React |
| API y base de datos | `src/server`, con Hono y Postgres |
| IA | `src/server/profile.ts`, con Claude Haiku 5.5 |
| Guardrails y prompt injection | `src/server/profile.ts` y `docs/security.md` |
| Evaluación | `evals/run.py` y `docs/evals.md` |
| Métricas de la IA | Langfuse y `evals/convoca.ipynb` |
| Control del consumo | Cupo de 300 usos de IA cada 30 días en la demo; el control está en `src/server/routes/inbox.ts` |
| Pruebas | `src/tests`, `src/e2e` y `evals` |
| Docker | `docker compose up --build` |
| AI Act y RGPD | `docs/ai-act.md`, `docs/dpia.md` y las fichas en `docs/` |

## Resultados de la evaluación

30 chats inventados, el 14 de diciembre de 2026:

| Opción | Temperatura correcta | Cursos encontrados | Hechos citados |
| --- | --- | --- | --- |
| Claude Haiku 5.5, el de la app | 63 % | 92 % | 87 % |
| Qwen3 4B en mi computador, con Ollama | 7 % | 75 % | 45 % |

Los 37 resúmenes que llevaba la demo el 15 de diciembre costaron 0,0142 dólares, y el 95 % tardó 4,12 segundos o menos.
