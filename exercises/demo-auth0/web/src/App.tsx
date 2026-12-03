import { useState } from 'react'
import { useAuth0 } from '@auth0/auth0-react'

interface ProtectedResponse {
  authenticated: boolean
  message: string
  sub: string | null
  iss: string | null
}

interface AppProps {
  audience: string
}

// La pantalla permite seguir el token desde Auth0 hasta la API protegida.
export default function App({ audience }: AppProps) {
  const {
    error: auth0Error,
    getAccessTokenSilently,
    isAuthenticated,
    isLoading,
    loginWithRedirect,
    logout,
    user,
  } = useAuth0()
  const [result, setResult] = useState<ProtectedResponse | null>(null)
  const [requestError, setRequestError] = useState<string | null>(null)
  const [isChecking, setIsChecking] = useState(false)

  const startSignup = () =>
    loginWithRedirect({ authorizationParams: { screen_hint: 'signup' } })

  const checkProtectedRoute = async () => {
    setIsChecking(true)
    setRequestError(null)
    setResult(null)

    try {
      const accessToken = await getAccessTokenSilently({
        authorizationParams: { audience },
      })
      const response = await fetch('/api/protected', {
        headers: { Authorization: `Bearer ${accessToken}` },
      })

      if (!response.ok) {
        const body = (await response.json()) as { message?: string }
        throw new Error(body.message ?? `La API respondió ${response.status}.`)
      }

      setResult((await response.json()) as ProtectedResponse)
    } catch (error) {
      setRequestError(
        error instanceof Error ? error.message : 'No se pudo contactar con la API.',
      )
    } finally {
      setIsChecking(false)
    }
  }

  if (isLoading) {
    return <main className="loading-screen">Conectando con Auth0…</main>
  }

  return (
    <main className="page-shell">
      <header className="topbar">
        <a className="brand" href="/" aria-label="Auth0 Lab, inicio">
          <span className="brand-mark">a</span>
          <span>Auth0 <span className="brand-muted">Lab</span></span>
        </a>
        <span className="topbar-label"><span className="status-dot" /> DEMO LOCAL</span>
      </header>

      <section className="hero">
        <div className="hero-copy">
          <span className="eyebrow">IDENTIDAD · AUTENTICACIÓN · API</span>
          <h1>Una identidad.<br /><span>Un token.</span> Una API.</h1>
          <p className="hero-description">
            Sigue el viaje de una persona desde el registro hasta una respuesta
            que solo se entrega después de validar su access token.
          </p>
        </div>
        <div className="flow-card" aria-label="Flujo de autenticación">
          <span className="flow-label">EL RECORRIDO</span>
          <div className="flow-step"><span className="step-number">01</span><span>La persona se identifica</span><span className="step-tag">AUTH0</span></div>
          <div className="flow-connector" />
          <div className="flow-step"><span className="step-number">02</span><span>Auth0 emite un access token</span><span className="step-tag token-tag">JWT</span></div>
          <div className="flow-connector" />
          <div className="flow-step"><span className="step-number">03</span><span>La API valida y responde</span><span className="step-tag api-tag">API</span></div>
          <div className="flow-foot"><span className="lock-icon">◈</span> La clave privada permanece en Auth0</div>
        </div>
      </section>

      <section className="workspace">
        <div className="panel identity-panel">
          <div className="panel-heading">
            <div><span className="section-index">01 / IDENTIDAD</span><h2>Tu sesión</h2></div>
            <span className={`session-pill ${isAuthenticated ? 'online' : ''}`}><span />{isAuthenticated ? 'AUTENTICADA' : 'SIN SESIÓN'}</span>
          </div>

          {isAuthenticated ? (
            <div className="profile-card">
              <div className="avatar">{user?.name?.slice(0, 1).toUpperCase() ?? 'U'}</div>
              <div className="profile-copy"><strong>{user?.name ?? 'Usuario autenticado'}</strong><span>{user?.email ?? 'Auth0 ha iniciado la sesión'}</span></div>
              {user?.email_verified && <span className="verified">✓ Verificado</span>}
            </div>
          ) : (
            <p className="panel-description">Regístrate o entra para obtener una sesión gestionada por Auth0.</p>
          )}

          {auth0Error && <p role="alert" className="message error-message">{auth0Error.message}</p>}

          <div className="button-row">
            {isAuthenticated ? (
              <>
                <button className="button button-primary" onClick={checkProtectedRoute} disabled={isChecking}>
                  {isChecking ? <><span className="spinner" /> Validando…</> : <>Probar token <span aria-hidden="true">↗</span></>}
                </button>
                <button className="button button-secondary" onClick={() => logout({ logoutParams: { returnTo: window.location.origin } })}>Salir</button>
              </>
            ) : (
              <>
                <button className="button button-primary" onClick={() => loginWithRedirect()}>
                  Entrar <span aria-hidden="true">↗</span>
                </button>
                <button className="button button-secondary" onClick={startSignup}>Registrarse</button>
              </>
            )}
          </div>
        </div>

        <div className="panel response-panel">
          <div className="panel-heading">
            <div><span className="section-index">02 / AUTORIZACIÓN</span><h2>Respuesta de la API</h2></div>
            <span className="endpoint-label"><span className="method-label">GET</span> /api/protected</span>
          </div>
          <p className="panel-description">Express comprueba firma, emisor, audiencia y caducidad antes de responder.</p>

          {result ? (
            <div className="json-result" role="status">
              <div className="result-status"><span className="status-dot" /> 200 · TOKEN VALIDADO</div>
              <pre>{JSON.stringify(result, null, 2)}</pre>
            </div>
          ) : requestError ? (
            <div className="empty-state error-state" role="alert"><span className="empty-icon">!</span><strong>No se pudo validar la petición</strong><span>{requestError}</span></div>
          ) : (
            <div className="empty-state"><span className="empty-icon">⌁</span><strong>La API espera una petición</strong><span>Inicia sesión y pulsa «Probar token» para ver los claims verificados.</span></div>
          )}
          <div className="security-note"><span>◇</span><span>El access token viaja en la petición, pero nunca se muestra en pantalla.</span></div>
        </div>
      </section>

      <footer className="page-footer"><span>LABORATORIO DE AUTENTICACIÓN</span><span>React · Auth0 · Express</span></footer>
    </main>
  )
}
