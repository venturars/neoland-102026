# demo-auth0

Demo local para seguir el recorrido desde el registro en Auth0 hasta una respuesta de API protegida por un access token.

## Qué muestra

1. La SPA React usa Auth0 Universal Login para registrar una cuenta o iniciar sesión.
2. Auth0 mantiene la sesión y emite un access token destinado a la API.
3. La SPA envía el token como `Authorization: Bearer` a `GET /api/protected`.
4. Express valida la firma, el emisor, la audiencia y la caducidad antes de responder con los claims verificados `sub` e `iss`.

La demo no guarda contraseñas ni usa una base de datos propia. El token no se muestra en la página. Los valores `VITE_AUTH0_DOMAIN`, `VITE_AUTH0_CLIENT_ID` y `VITE_AUTH0_AUDIENCE` son configuración pública del cliente SPA; no pongas secretos de aplicación en variables `VITE_`.

## Requisitos

- Node.js 24 o posterior y npm.
- Una cuenta de Auth0 y un tenant.

## Configurar Auth0

1. En el [panel de Auth0](https://manage.auth0.com/dashboard/), crea una aplicación de tipo **Single Page Application**.
2. En los ajustes de la aplicación, añade `http://127.0.0.1:5173` y `http://localhost:5173` a **Allowed Callback URLs**, **Allowed Logout URLs** y **Allowed Web Origins**, separados por comas. La URL debe coincidir exactamente con la dirección desde la que abres la demo; Vite la sirve en `127.0.0.1` por defecto. Guarda los cambios.
3. En **Authentication → Database**, crea o selecciona una conexión de base de datos y permite los registros. En la pestaña **Applications** de esa conexión, activa la SPA creada. Universal Login usa esta conexión para crear las cuentas.
4. En **APIs**, crea una API con algoritmo de firma **RS256**. El identificador que elijas será la audiencia del access token; esta demo no necesita scopes personalizados.
   En **Settings → Application Access Policy**, configura **User-Delegated Access** como **Per-app authorization**. En **Application Access**, busca la SPA, pulsa **Edit**, concede **User-Delegated Access** y guarda. Este permiso permite que esa aplicación solicite tokens para la API sin abrir el acceso a todas las aplicaciones del tenant.
5. Copia el **Domain** y **Client ID** de la aplicación y el **Identifier** de la API a `.env`, según la tabla siguiente.

Si Auth0 devuelve `Client is not authorized to access resource server`, comprueba el paso 4 y que el **Identifier** de la API coincide exactamente con `VITE_AUTH0_AUDIENCE` y `AUTH0_AUDIENCE`.

| Variable | Valor |
| --- | --- |
| `VITE_AUTH0_DOMAIN` | Dominio del tenant, por ejemplo `mi-tenant.eu.auth0.com`, sin `https://` |
| `VITE_AUTH0_CLIENT_ID` | Client ID de la SPA |
| `VITE_AUTH0_AUDIENCE` | Identifier de la API |
| `AUTH0_ISSUER_BASE_URL` | Emisor del tenant, por ejemplo `https://mi-tenant.eu.auth0.com/`, con `https://` y `/` final |
| `AUTH0_AUDIENCE` | El mismo Identifier de la API |
| `API_PORT` | Mantén `3001`: el proxy de Vite apunta a ese puerto. Si lo cambias, actualiza también `web/vite.config.ts` |

## Instalar y arrancar

Desde la raíz del repositorio:

```bash
npm ci
```

Crea `.env` a partir de `.env.example` y sustituye los valores de ejemplo por los de tu tenant. `.env` está ignorado por Git y no debe subirse.

Arranca la API y la SPA juntas:

```bash
npm run dev
```

Abre `http://127.0.0.1:5173`. La SPA usa el proxy de Vite para enviar las llamadas `/api` a Express en `http://127.0.0.1:3001`. La API requiere `AUTH0_ISSUER_BASE_URL` y `AUTH0_AUDIENCE`; si faltan, explica el error y no arranca.

## Probar el recorrido

1. Pulsa **Registrarse**. Universal Login abre el modo de registro; completa el formulario y vuelve a la demo con la sesión iniciada.
2. Para una cuenta existente, pulsa **Entrar**. **Salir** termina la sesión de Auth0 y vuelve a la demo.
3. Con sesión iniciada, pulsa **Probar token**. La SPA obtiene en silencio un access token para la audiencia configurada y llama a la ruta protegida. La respuesta `200` confirma la validación y muestra `sub` e `iss`.
4. La API responde `401` si falta un Bearer token o si la firma, el emisor, la audiencia o la caducidad no son válidos.

## Comprobaciones automatizadas

```bash
npm test
npm run build
```

Las pruebas de API usan una clave RSA y un JWKS local de prueba con el middleware de validación real. Cubren la ausencia y la invalidez del token, así como una firma válida. Las pruebas de la interfaz comprueban registro, login, salida y llamada protegida sin mostrar el token. Estas pruebas no necesitan un tenant Auth0.

El recorrido de registro e inicio de sesión real requiere crear y configurar un tenant. Después de configurarlo, complétalo manualmente con una cuenta de prueba siguiendo los pasos anteriores.
