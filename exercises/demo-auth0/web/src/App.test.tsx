import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from './App'

const auth = vi.hoisted(() => ({
  getAccessTokenSilently: vi.fn(),
  loginWithRedirect: vi.fn(),
  logout: vi.fn(),
  isAuthenticated: false,
  isLoading: false,
  user: undefined as { name?: string; email?: string; email_verified?: boolean } | undefined,
}))

vi.mock('@auth0/auth0-react', () => ({
  useAuth0: () => ({
    ...auth,
    error: undefined,
  }),
}))

describe('acciones de autenticación', () => {
  beforeEach(() => {
    auth.getAccessTokenSilently.mockReset()
    auth.loginWithRedirect.mockReset()
    auth.logout.mockReset()
    auth.isAuthenticated = false
    auth.isLoading = false
    auth.user = undefined
  })

  afterEach(() => {
    cleanup()
    vi.unstubAllGlobals()
  })

  it('ofrece login y signup mediante Universal Login', () => {
    render(<App audience="https://demo-auth0-api" />)

    fireEvent.click(screen.getByRole('button', { name: /Entrar/ }))
    fireEvent.click(screen.getByRole('button', { name: /Registrarse/ }))

    expect(auth.loginWithRedirect).toHaveBeenNthCalledWith(1)
    expect(auth.loginWithRedirect).toHaveBeenNthCalledWith(2, {
      authorizationParams: { screen_hint: 'signup' },
    })
  })

  it('cierra la sesión con retorno al origen de la aplicación', () => {
    auth.isAuthenticated = true
    render(<App audience="https://demo-auth0-api" />)

    fireEvent.click(screen.getByRole('button', { name: 'Salir' }))

    expect(auth.logout).toHaveBeenCalledWith({
      logoutParams: { returnTo: window.location.origin },
    })
  })

  it('obtiene un token para la audiencia y muestra la respuesta protegida sin exponerlo', async () => {
    auth.isAuthenticated = true
    auth.getAccessTokenSilently.mockResolvedValue('secret-test-access-token')
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        authenticated: true,
        message: 'La API ha validado el access token.',
        sub: 'auth0|demo-user',
        iss: 'https://tenant.example.auth0.com/',
      }),
    })
    vi.stubGlobal('fetch', fetchMock)
    render(<App audience="https://demo-auth0-api" />)

    fireEvent.click(screen.getByRole('button', { name: /Probar token/ }))

    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('200'))
    expect(auth.getAccessTokenSilently).toHaveBeenCalledWith({
      authorizationParams: { audience: 'https://demo-auth0-api' },
    })
    expect(fetchMock).toHaveBeenCalledWith('/api/protected', {
      headers: { Authorization: 'Bearer secret-test-access-token' },
    })
    expect(document.body).not.toHaveTextContent('secret-test-access-token')
  })

  it('muestra un error comprensible cuando la llamada protegida falla', async () => {
    auth.isAuthenticated = true
    auth.getAccessTokenSilently.mockRejectedValue(new Error('No se pudo obtener el token.'))
    render(<App audience="https://demo-auth0-api" />)

    fireEvent.click(screen.getByRole('button', { name: /Probar token/ }))

    expect(await screen.findByRole('alert')).toHaveTextContent('No se pudo obtener el token.')
  })
})
