import { createServer, type Server } from 'node:http'
import { createSign, generateKeyPairSync } from 'node:crypto'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import request from 'supertest'
import { createApp } from './app.js'

const audience = 'https://demo-auth0-api'
const keyId = 'demo-test-key'
const { privateKey, publicKey } = generateKeyPairSync('rsa', { modulusLength: 2048 })
const jwk = { ...publicKey.export({ format: 'jwk' }), kid: keyId, use: 'sig', alg: 'RS256' }

let issuer = ''
let discoveryServer: Server

// Firma tokens efímeros para probar la validación real sin usar un tenant.
function createToken(claims: Record<string, unknown>, signingKey = privateKey) {
  const encode = (value: unknown) => Buffer.from(JSON.stringify(value)).toString('base64url')
  const unsignedToken = `${encode({ alg: 'RS256', typ: 'JWT', kid: keyId })}.${encode(claims)}`
  const signer = createSign('RSA-SHA256')
  signer.update(unsignedToken)
  signer.end()
  return `${unsignedToken}.${signer.sign(signingKey).toString('base64url')}`
}

function validClaims(overrides: Record<string, unknown> = {}) {
  return {
    iss: issuer,
    aud: audience,
    sub: 'auth0|demo-user',
    iat: Math.floor(Date.now() / 1000),
    exp: Math.floor(Date.now() / 1000) + 300,
    ...overrides,
  }
}

describe('GET /api/protected', () => {
  beforeAll(async () => {
    discoveryServer = createServer((requestMessage, response) => {
      response.setHeader('content-type', 'application/json')

      if (requestMessage.url === '/.well-known/openid-configuration') {
        response.end(JSON.stringify({ issuer, jwks_uri: `${issuer}.well-known/jwks.json` }))
        return
      }

      if (requestMessage.url === '/.well-known/jwks.json') {
        response.end(JSON.stringify({ keys: [jwk] }))
        return
      }

      response.statusCode = 404
      response.end('{}')
    })

    await new Promise<void>((resolve) => discoveryServer.listen(0, '127.0.0.1', resolve))
    const address = discoveryServer.address()
    if (!address || typeof address === 'string') throw new Error('No se inició el emisor de prueba.')
    issuer = `http://127.0.0.1:${address.port}/`
  })

  afterAll(async () => {
    if (discoveryServer?.listening) {
      await new Promise<void>((resolve, reject) =>
        discoveryServer.close((error) => (error ? reject(error) : resolve())),
      )
    }
  })

  it('rechaza la petición cuando falta el Bearer token', async () => {
    const app = createApp({ issuerBaseURL: issuer, audience })

    await request(app).get('/api/protected').expect(401)
  })

  it('rechaza un JWT mal formado', async () => {
    const app = createApp({ issuerBaseURL: issuer, audience })

    await request(app)
      .get('/api/protected')
      .set('Authorization', 'Bearer esto-no-es-un-jwt')
      .expect(401)
  })

  it('rechaza un JWT firmado por otra clave', async () => {
    const app = createApp({ issuerBaseURL: issuer, audience })
    const { privateKey: otherPrivateKey } = generateKeyPairSync('rsa', { modulusLength: 2048 })

    await request(app)
      .get('/api/protected')
      .set('Authorization', `Bearer ${createToken(validClaims(), otherPrivateKey)}`)
      .expect(401)
  })

  it.each([
    ['issuer', { iss: 'http://other-issuer.local/' }],
    ['audience', { aud: 'https://other-api.local' }],
    ['expiration', { exp: Math.floor(Date.now() / 1000) - 30 }],
  ])('rechaza un token con %s incorrecto', async (_claim, override) => {
    const app = createApp({ issuerBaseURL: issuer, audience })

    await request(app)
      .get('/api/protected')
      .set('Authorization', `Bearer ${createToken(validClaims(override))}`)
      .expect(401)
  })

  it('acepta una firma válida y solo muestra los claims verificados', async () => {
    const app = createApp({ issuerBaseURL: issuer, audience })
    const token = createToken(validClaims())
    const response = await request(app)
      .get('/api/protected')
      .set('Authorization', `Bearer ${token}`)
      .expect(200)

    expect(response.body).toMatchObject({
      authenticated: true,
      sub: 'auth0|demo-user',
      iss: issuer,
    })
    expect(JSON.stringify(response.body)).not.toContain(token)
  })
})
