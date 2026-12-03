export interface AuthConfiguration {
  issuerBaseURL: string
  audience: string
}

// Comprueba la configuración antes de abrir el servidor para mostrar un error directo.
export function getAuthConfiguration(
  environment: NodeJS.ProcessEnv = process.env,
): AuthConfiguration {
  const issuerBaseURL = environment.AUTH0_ISSUER_BASE_URL?.trim()
  const audience = environment.AUTH0_AUDIENCE?.trim()

  if (!issuerBaseURL || !audience) {
    throw new Error(
      'Faltan AUTH0_ISSUER_BASE_URL o AUTH0_AUDIENCE en el archivo .env.',
    )
  }

  let issuer: URL
  try {
    issuer = new URL(issuerBaseURL)
  } catch {
    throw new Error('AUTH0_ISSUER_BASE_URL debe ser una URL HTTPS válida.')
  }

  if (issuer.protocol !== 'https:' && issuer.hostname !== 'localhost') {
    throw new Error('AUTH0_ISSUER_BASE_URL debe usar HTTPS.')
  }

  return { issuerBaseURL: issuer.toString(), audience }
}
