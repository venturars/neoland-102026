import React from 'react'
import ReactDOM from 'react-dom/client'
import { Auth0Provider } from '@auth0/auth0-react'
import App from './App'
import './styles.css'

const auth0Domain = import.meta.env.VITE_AUTH0_DOMAIN
const auth0ClientId = import.meta.env.VITE_AUTH0_CLIENT_ID
const auth0Audience = import.meta.env.VITE_AUTH0_AUDIENCE
const root = ReactDOM.createRoot(document.getElementById('root')!)

// Evita iniciar el SDK con valores vacíos y explica qué falta para configurar la demo.
if (!auth0Domain || !auth0ClientId || !auth0Audience) {
  root.render(
    <main className="setup-page">
      <section className="setup-card">
        <span className="eyebrow">CONFIGURACIÓN PENDIENTE</span>
        <h1>Conecta tu tenant de Auth0</h1>
        <p>
          Copia <code>.env.example</code> a <code>.env</code> y completa el
          dominio, el Client ID y la audiencia de la API. Después, reinicia la
          aplicación.
        </p>
      </section>
    </main>,
  )
} else {
  root.render(
    <React.StrictMode>
      <Auth0Provider
        domain={auth0Domain}
        clientId={auth0ClientId}
        authorizationParams={{
          redirect_uri: window.location.origin,
          audience: auth0Audience,
          scope: 'openid profile email',
        }}
      >
        <App audience={auth0Audience} />
      </Auth0Provider>
    </React.StrictMode>,
  )
}
