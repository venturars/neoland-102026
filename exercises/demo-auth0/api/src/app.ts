import express, { type ErrorRequestHandler, type RequestHandler } from 'express'
import { auth } from 'express-oauth2-jwt-bearer'
import type { AuthConfiguration } from './auth-config.js'

// Monta una API de ejemplo y verifica el JWT antes de leer sus claims.
export function createApp(configuration: AuthConfiguration) {
  const app = express()
  const validateAccessToken: RequestHandler = auth({
    issuerBaseURL: configuration.issuerBaseURL,
    audience: configuration.audience,
  })

  app.get('/api/health', (_request, response) => {
    response.json({ status: 'ok' })
  })

  app.get('/api/protected', validateAccessToken, (request, response) => {
    const claims = request.auth?.payload ?? {}

    response.json({
      authenticated: true,
      message: 'La API ha validado el access token.',
      sub: typeof claims.sub === 'string' ? claims.sub : null,
      iss: typeof claims.iss === 'string' ? claims.iss : null,
    })
  })

  const handleAuthenticationError: ErrorRequestHandler = (
    error: unknown,
    _request,
    response,
    next,
  ) => {
    if (
      typeof error === 'object' &&
      error !== null &&
      'status' in error &&
      error.status === 401
    ) {
      response.status(401).json({
        error: 'unauthorized',
        message: 'El access token falta o no es válido.',
      })
      return
    }

    next(error)
  }

  app.use(handleAuthenticationError)
  return app
}
