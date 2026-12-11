import dotenv from 'dotenv'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createApp } from './app.js'
import { getAuthConfiguration } from './auth-config.js'

// src/ y dist/ están a la misma profundidad respecto al .env raíz.
dotenv.config({ path: resolve(dirname(fileURLToPath(import.meta.url)), '../../.env') })

const port = Number(process.env.API_PORT ?? 3001)

try {
  const app = createApp(getAuthConfiguration())
  app.listen(port, () => {
    console.log(`API de demostración disponible en http://localhost:${port}`)
  })
} catch (error) {
  const message = error instanceof Error ? error.message : 'Error de configuración.'
  console.error(`No se pudo iniciar la API: ${message}`)
  process.exitCode = 1
}
