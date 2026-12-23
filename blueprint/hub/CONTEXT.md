# HUB

## Purpose

Registro centralizado de las aplicaciones **satélite** del ecosistema Aurora Catalyst. El HUB vive
en la aplicación que actúa como **autoridad de autenticación** (modo standalone) y mantiene el
catálogo de las aplicaciones que delegan su login contra ella. Funciona como un "app launcher" donde
un usuario autenticado en la aplicación central puede saltar a cualquier app satélite registrada sin
volver a autenticarse.

**Casos de uso principales:**

- Registro y catálogo de aplicaciones satélite en el ecosistema
- SSO (Single Sign-On) entre la aplicación central y las satélite vía OAuth 2.0 Authorization Code
  Flow (RS256 + JWKS), reutilizando el bounded context `o-auth`
- Launchpad centralizado para acceder a todas las aplicaciones registradas
- Provisión del cliente OAuth de cada aplicación y de su permiso de acceso por app en el momento del
  registro

**El HUB NO aprovisiona infraestructura.** La aplicación satélite ya existe — instalación previa o
limpia. El HUB la **registra** (metadatos + cliente OAuth para el SSO) y la hace visible en el
launchpad. El desarrollo de la app satélite es independiente: una vez registrada, se desarrolla sobre
ella con normalidad, autenticando contra el hub.

## Modos de despliegue de Aurora Catalyst

Una aplicación Aurora Catalyst se configura en **uno de dos modos**, y esa elección define su
relación con el HUB:

| Modo         | Autenticación                                                                            | Rol frente al HUB                                                                       |
| ------------ | ---------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------- |
| `standalone` | Sistema propio. Es su propio Authorization Server / IdP (`IamUser` + `o-auth` local).    | Puede actuar como aplicación **central** y hospedar el HUB (registro + Authorization Server). |
| `satellite`  | Delegada. Autentica a sus usuarios contra **otra** aplicación Catalyst (la central) vía OAuth. | Es una aplicación **registrada** en el HUB; actúa como OAuth client (relying party).    |

```
                 APP CENTRAL (standalone + HUB)
                 +---------------------------------+
                 | Authorization Server (o-auth)   |
                 | - /oauth/authorize              |
                 | - /oauth/token                  |
                 | - /.well-known/jwks.json        |
                 | hub_session (cookie SSO)        |
                 |                                 |
                 | HUB (registro de satélites)     |
                 +----------------+----------------+
                                  |
                  Firma JWT con clave privada RS256
                  Publica la clave pública vía JWKS
                                  |
            +---------------------+---------------------+
            |                     |                     |
            v                     v                     v
      +-----------+        +-----------+        +-----------+
      | App       |        | App       |        | App       |
      | satélite  |        | satélite  |        | satélite  |
      | (modo     |        | (modo     |        | (modo     |
      | satellite)|        | satellite)|        | satellite)|
      +-----------+        +-----------+        +-----------+

      Cada app satélite es un OAuth Client registrado en el HUB.
      Todas validan el JWT contra el mismo endpoint JWKS de la central.
```

La aplicación central mantiene una sesión SSO (la `hub_session`, gestionada por el BC `o-auth`): una
vez que el usuario inicia sesión en la central, saltar a una app satélite emite el authorization code
sin pedir credenciales de nuevo (fast-path). La cookie es un JWT cuyo `jti` es el id de una fila
revocable `o_auth_session`; `/authorize` carga esa fila en cada petición, así que una copia de la
cookie no sobrevive al fin de la sesión (BR-OAUTH-HUBSESSION-003, BR-IAM-ACCOUNT-016).

## SSO Architecture (HUB <-> apps satélite)

### Por qué Authorization Code Flow

El JWT nunca debe viajar en query params (URLs). Quedaría expuesto en el historial del navegador,
logs del servidor y headers `Referer`. Además, el flujo por redirect con token en la URL se rompe
entre dominios distintos por las restricciones de cookies de terceros y CORS.

**OAuth 2.0 Authorization Code Flow** resuelve todo esto:

- El token viaja server-to-server (POST), nunca en la URL
- Funciona entre cualquier dominio (subdominios o dominios completamente distintos)
- Es el estándar de la industria (Auth0, Keycloak, Google, etc.)
- Aurora ya tiene el bounded context `o-auth` con la infraestructura necesaria

### Flujo de autenticación (Authorization Code Flow)

```
1. Usuario en la app central hace click en "Abrir Facturación" (en el launchpad del HUB)

2. El backend de la app satélite (`GET /auth/login`) redirige al Authorization Server de la central:
   GET central.dominio.com/oauth/authorize
       ?response_type=code
       &client_id=facturacion          (el code de la OAuthApplication)
       &redirect_uri=https://facturacion.com/auth/callback
       &state=random-csrf-token
       &scope=openid profile
       &code_challenge=<S256 del code_verifier>
       &code_challenge_method=S256

3. El Authorization Server detecta la sesión activa del usuario (hub_session, cookie httpOnly)
   - Si tiene sesión  -> genera el authorization code
   - Si NO tiene sesión -> muestra login, luego genera el code

4. El Authorization Server redirige a la app satélite:
   302 https://facturacion.com/auth/callback?code=abc123xyz&state=random-csrf-token

5. La app satélite (BACKEND, server-to-server) intercambia el code por tokens:
   POST central.dominio.com/oauth/token
   Authorization: Basic base64(client_id:client_secret)
   grant_type=authorization_code&code=...&redirect_uri=...&code_verifier=...

6. El Authorization Server responde con tokens:
   { access_token (JWT RS256), refresh_token, expires_in, token_type: "Bearer" }

7. La app satélite guarda los tokens en su BACKEND, cifrados, en una sesión de navegador
   (`o_auth_browser_session`, BC `o-auth`). Al navegador solo llega una cookie httpOnly,
   SameSite=Strict, con un identificador opaco: ningún token.

8. Usuario autenticado en la app satélite sin haber reintroducido credenciales
```

### Refresh de token

Cuando el `access_token` expira en una app satélite, su backend renueva server-to-server
(`grant_type: refresh_token`) contra el `/oauth/token` de la central, de forma transparente para el
usuario. Si el `refresh_token` ya no vale, o la sesión de navegador alcanza su máximo (12 horas
desde el login, `OAUTH_BROWSER_SESSION_TTL_SECONDS`), se repite el flujo de autorización (paso 2); si
la `hub_session` sigue viva, el code se emite sin login. Si la central no responde, la satélite
contesta 503 y conserva la sesión.

Una satélite renueva las sesiones de todos sus usuarios desde una sola IP. Por eso las peticiones con
HTTP Basic de una aplicación confidencial registrada tienen un límite propio en la central (`THROTTLE_OAUTH_CONFIDENTIAL_CLIENT_LIMIT`, 120 por
minuto, `client_id` e IP).

El frontend de una satélite y su propio backend deben ser *same-site* (mismo dominio registrable y
esquema), porque la cookie es SameSite=Strict. La central puede estar en cualquier dominio.

### OpenID Connect Discovery (FUTURO — no implementado)

> **Estado actual:** las apps satélite NO usan OIDC Discovery. El contrato real es la estrategia
> `aurora-hub` del módulo de autenticación: el satélite configura `OAUTH_HUB_SERVER_URL` (la URL
> base del backend central) y los endpoints se derivan de ella. La variable `OAUTH_ISSUER_URL` no
> existe y ningún consumidor la lee. Esta sección describe una evolución futura posible.

En una futura iteración, las apps satélite podrían descubrir los endpoints automáticamente:

```
GET {hub}/​.well-known/openid-configuration
->
{
  "issuer": "https://central.dominio.com",
  "authorization_endpoint": ".../oauth/authorize",
  "token_endpoint": ".../oauth/token",
  "jwks_uri": ".../.well-known/jwks.json"
}
```

### Consideraciones cross-domain y PKCE

| Aspecto                 | Subdominios                       | Dominios distintos                  | Solución                              |
| ----------------------- | --------------------------------- | ----------------------------------- | ------------------------------------- |
| Authorization Code Flow | Funciona                          | Funciona                            | Estándar, no depende del dominio      |
| Token exchange          | Server-to-server POST             | Server-to-server POST               | Sin restricción CORS (es backend)     |
| Tokens                  | En el backend de la satélite      | En el backend de la satélite        | El navegador solo tiene su cookie de sesión |
| Seguridad del code      | BR-OAUTH-AUTHCODE-001/002/004     | Igual                               | Estándar, no depende del dominio      |

PKCE (Proof Key for Code Exchange): la app genera `code_verifier` + `code_challenge` (SHA256), envía
el challenge en `/authorize` y el verifier en `/token`, lo que previene la interceptación del
authorization code. El canje lo exige siempre (BR-OAUTH-AUTHCODE-004).

## Registro de una aplicación (registrar != aprovisionar)

El HUB no crea infraestructura. La app satélite **ya está desplegada**. El registro es un acto de
**alta en el catálogo + configuración del SSO**:

```
$ (alta desde la pantalla Apps del HUB, `/hub/app`, o vía API)

   1. Alta del HubApp
      - Metadatos: code, name, url, icon, color, sort

   2. Provisión del OAuth client en o-auth (authorization_code)
      - Crea la OAuthApplication (client_id público = code) + el OAuthClient (grantType)
      - Registra el redirect_uri autorizado
      - Guarda la referencia en HubApp (applicationId -- one-to-one a la OAuthApplication)

   2b. Provisión del permiso de acceso por app en iam (puertos @bridges/iam), en la misma transacción
      - Crea el IamBoundedContext de la app (name = code) y el permiso `hub.app.<code>.access`
      - Asigna el permiso al rol Administrator (BR-HUB-APP-014)

   3. Entrega de credenciales a la app satélite (.env), una sola vez (BR-HUB-APP-003) — el contrato de
      la estrategia aurora-hub
      OAUTH_STRATEGY=aurora-hub
      OAUTH_APPLICATION_CODE=facturacion
      OAUTH_APPLICATION_SECRET=generated-secret
      OAUTH_REDIRECT_URI=https://facturacion.com/auth/callback
      OAUTH_HUB_SERVER_URL=https://central.dominio.com   # URL base del backend central (APP_URL de la central)

      La satélite necesita además `APP_CORS_ORIGIN` con la URL de su propio frontend.

   4. La app aparece en el launchpad y puede hacer SSO
```

A partir de aquí, la app satélite se desarrolla con normalidad: se configura en modo `satellite`
(`OAUTH_STRATEGY=aurora-hub`) apuntando a `OAUTH_HUB_SERVER_URL` y autentica a sus usuarios contra
el hub.

> **Dueño único de la provisión OAuth:** ver BR-HUB-APP-006. La provisión va por un puerto cross-BC
> hacia `o-auth`.

## Modules

| Module | Aggregate | Responsibility                                                                                                  |
| ------ | --------- | --------------------------------------------------------------------------------------------------------------- |
| `app`  | HubApp    | Registro de aplicaciones satélite: metadatos (code, name, url, icon, color, sort), referencia 1:1 a la `OAuthApplication` (applicationId) y estado (isActive). |

## Entity Relationships

```
                BC: o-auth
                +--------------------------------------------+
                | OAuthApplication   (code = client_id)      |
                |      | M2M (pivot OAuthApplicationClient,   |
                |      v       avoidConstraint)               |
                | OAuthClient(authorization_code)            |  redirect, scopeOptions, lifetimes
                | OAuthScope                                  |  (el registro no lo usa)
                +---------------------+----------------------+
                                      ^
              applicationId           | one-to-one (avoidConstraint: sin FK física)
                                      |
                            +---------+---------+
                            |     HubApp        |
                            |   (Registry)      |
                            +-------------------+
                            | code (unique)     |
                            | url               |
                            | applicationId     |
                            | isActive          |
                            +-------------------+
```

El enlace a `o-auth` es una relación **one-to-one a `OAuthApplication`** con `avoidConstraint`
(navegable, **sin FK física**), para no acoplar dos bounded contexts a nivel de base de datos. La
lógica de provisión va por el puerto cross-BC; la identidad (`code` = client_id, `secret` =
client_secret) vive en la `OAuthApplication`.

## Dependencies

### Uses (imports from)

- **o-auth** (vía puerto cross-BC): provisión de la `OAuthApplication` + su `OAuthClient`
  (authorization_code, sin scopes: `scopeOptions` vacío) en el registro de una app. Enlace one-to-one con `avoidConstraint`.
- **iam** (vía puertos `@bridges/iam`): el alta crea el `IamBoundedContext` por-app y el permiso
  `hub.app.<code>.access` (BR-HUB-APP-014), y el borrado los elimina (BR-HUB-APP-015). Los usuarios
  que se autentican son cuentas de iam.

### Used by (consumers)

- **Frontend (launchpad del HUB)**: lista las apps registradas y permite saltar a ellas.
- **Apps satélite**: consumen el SSO (authorization_code) contra el Authorization Server de la
  central.

## Technical Notes

### Aggregate Roots

- `HubApp` — único aggregate. CRUD con lógica de provisión OAuth en el alta.

### Security

- OAuth habilitado (`hasOAuth: true`)
- Auditing habilitado (`auditing.isActive: true`)
- Sin multi-tenancy (`hasTenant: false`) — el HUB es central

### Datos y borrado

- `applicationId` tiene índice único: relación 1:1 entre una app y su `OAuthApplication`.
- El borrado de un `HubApp` no toca los access tokens de su cliente: expiran solos y los purga
  `TokenRetentionService` (BR-HUB-APP-015 cubre el resto de la cascada).

### Visibilidad y SSO

- `isActive = false` solo oculta la app en el launchpad: la consulta del frontend filtra por
  `isActive` (`hub-launchpad.component.ts:320`). El Authorization Server no consulta `HubApp.isActive`,
  así que una app desactivada sigue pudiendo iniciar sesión.
- Una app satélite no puede leer las filas `o_auth_access_token` del hub: cachea la cuenta 5 minutos
  con clave el `jti` (`CACHE_TTL_MS`, `cache-key.ts`) y al expirar consulta `iamMeAccount` al hub. Un
  token revocado en el hub puede seguir siendo válido en una satélite hasta 5 minutos.
- En modo `aurora-hub`, `OAUTH_APPLICATION_CODE` es obligatorio: sin él el arranque falla en lugar de
  omitir la comprobación de audiencia (`aurora-hub-consumer.adapter.ts:25-32`). El emisor es la
  constante compartida `TOKEN_ISSUER` (`token-format.ts`).

## Future Considerations

1. **KPIs / Usage Analytics**: métricas por app favorita (logins, uso) — segunda iteración
2. **App Health Checks**: monitoreo de disponibilidad de las apps satélite desde el HUB
3. **Categorías / tags**: organización del catálogo
