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
- Provisión del cliente OAuth de cada aplicación (con su set de permisos/scopes) en el momento del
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
revocable `o_auth_session`; `/authorize` carga esa fila en cada petición, así que el logout, la
desactivación de la cuenta o un cambio de contraseña terminan la sesión aunque se conserve una copia
de la cookie.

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

2. La app satélite redirige al Authorization Server de la central:
   GET central.dominio.com/oauth/authorize
       ?response_type=code
       &client_id=facturacion          (el code de la OAuthApplication)
       &redirect_uri=https://facturacion.com/auth/callback
       &state=random-csrf-token
       &scope=openid profile

3. El Authorization Server detecta la sesión activa del usuario (hub_session, cookie httpOnly)
   - Si tiene sesión  -> genera el authorization code
   - Si NO tiene sesión -> muestra login, luego genera el code

4. El Authorization Server redirige a la app satélite:
   302 https://facturacion.com/auth/callback?code=abc123xyz&state=random-csrf-token

5. La app satélite (BACKEND, server-to-server) intercambia el code por tokens:
   POST central.dominio.com/oauth/token
   { grant_type: "authorization_code", code, client_id, client_secret, redirect_uri }

6. El Authorization Server responde con tokens:
   { access_token (JWT RS256), refresh_token, expires_in, token_type: "Bearer" }

7. La app satélite almacena los tokens:
   - access_token  -> entregado al frontend (memoria / storage según su política)
   - refresh_token -> cookie httpOnly en el dominio de la app satélite

8. Usuario autenticado en la app satélite sin haber reintroducido credenciales
```

### Refresh de token

Cuando el `access_token` expira en una app satélite, su backend renueva server-to-server
(`grant_type: refresh_token`) contra el `/oauth/token` de la central, de forma transparente para el
usuario. Si el `refresh_token` también expiró, se repite el flujo de autorización (paso 2); si la
`hub_session` sigue viva, el code se emite sin login.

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
| Refresh token           | Cookie httpOnly en `.dominio.com` | Cookie httpOnly en el dominio satélite | Cada app gestiona su propio refresh   |
| Seguridad del code      | Corta vida, un solo uso           | Igual                               | PKCE recomendado para SPAs            |

PKCE (Proof Key for Code Exchange) se recomienda especialmente para apps satélite sin backend
confidencial: la app genera `code_verifier` + `code_challenge` (SHA256), envía el challenge en
`/authorize` y el verifier en `/token`, y previene la interceptación del authorization code.

## Registro de una aplicación (registrar != aprovisionar)

El HUB no crea infraestructura. La app satélite **ya está desplegada**. El registro es un acto de
**alta en el catálogo + configuración del SSO**:

```
$ (alta desde el launchpad del HUB, o vía API)

   1. Alta del HubApp
      - Metadatos: code, name, url, icon, color, sort

   2. Provisión del OAuth client en o-auth (authorization_code)
      - Crea la OAuthApplication (client_id público = code) + el OAuthClient (grantType)
      - Asocia su set de scopes/permisos
      - Registra el redirect_uri autorizado
      - Guarda la referencia en HubApp (applicationId -- one-to-one a la OAuthApplication)

   3. Entrega de credenciales a la app satélite (.env) — el contrato de la estrategia aurora-hub
      OAUTH_STRATEGY=aurora-hub
      OAUTH_APPLICATION_CODE=facturacion
      OAUTH_APPLICATION_SECRET=generated-secret
      OAUTH_REDIRECT_URI=https://facturacion.com/auth/callback
      OAUTH_HUB_SERVER_URL=https://central.dominio.com   # URL base del backend central (APP_URL de la central)

   4. La app aparece en el launchpad y puede hacer SSO
```

A partir de aquí, la app satélite se desarrolla con normalidad: se configura en modo `satellite`
(`OAUTH_STRATEGY=aurora-hub`) apuntando a `OAUTH_HUB_SERVER_URL` y autentica a sus usuarios contra
el hub.

> **Dueño único de la provisión OAuth:** el caso de uso "registrar app" del HUB es el único punto que
> crea el cliente OAuth de una app satélite (vía un puerto cross-BC hacia `o-auth`). No debe existir
> una segunda ruta que cree clients por su cuenta, para evitar drift entre HUB y `o-auth`.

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
                | OAuthScope                                  |  (set de permisos por app)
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

## Key Business Rules

### App Registration

- **Unicidad de `code`**: cada app tiene un `code` único, inmutable después del registro (es el
  `client_id` público del flujo OAuth)
- **`applicationId` único**: relación 1:1 entre una app y su `OAuthApplication`
- **Delete atómico con deprovisión OAuth**: borrar un `HubApp` ejecuta en UNA transacción
  Sequelize el borrado físico del `HubApp` + el HARD delete de su `OAuthApplication`, `OAuthClient`(s),
  pivot `OAuthApplicationClient` y los refresh tokens de esos clients. Los access tokens se dejan
  expirar (los purga `TokenRetentionService`). Cualquier fallo revierte todo (sin estado parcial).
  **Asimetría deliberada**: el `HubApp` no tiene `paranoid: true` en runtime (el campo `deletedAt`
  existe como intención documentada, no como comportamiento activo); las credenciales OAuth
  desaparecen físicamente (`force: true`), liberando el `code` único para re-registro.
  Un `HubApp` ya borrado conserva su `applicationId` apuntando a un `OAuthApplication` físicamente
  borrado — sin error de FK por `avoidConstraint`; los reads con `include` devuelven `null`.

### SSO Rules

- **Sin OAuth, sin SSO**: una app sin su `OAuthApplication` asociada no participa del flujo de
  autorización
- **Apps inactivas**: con `isActive = false` la app se oculta del launchpad y el Authorization Server
  rechaza los requests con su `client_id`
- **Validación de token**: las apps satélite DEBEN validar el JWT vía JWKS (RS256), nunca con secreto
  compartido (HS256), y comprobar el emisor (`iss` = `Aurora Catalyst`, una constante compartida por
  el signer del hub y los consumidores), la cabecera `typ: at+jwt` y que `aud` sea su propio
  `OAuthApplication.code` (`OAUTH_APPLICATION_CODE`, obligatorio en modo `aurora-hub`): un token
  emitido para otra satélite se rechaza
- **Revocación en satélites**: una satélite no puede leer las filas `o_auth_access_token` del hub, así
  que no puede comprobar la revocación en cada petición como hace el hub. Cachea la cuenta 5 minutos
  con clave el `jti` del token; al expirar la entrada consulta al hub (`iamMeAccount`), cuyo guard sí
  comprueba la fila. Un token revocado en el hub deja de funcionar en una satélite en un máximo de
  5 minutos
- **Whitelist de redirect_uri**: el Authorization Server solo redirige el authorization code al
  `redirect_uri` exacto registrado para el cliente
- **Authorization code**: vida corta y un solo uso, vinculado al `client_id` (ver reglas
  `BR-OAUTH-AUTHCODE-*` en el BC `o-auth` — el HUB las consume, no las modifica)

## Dependencies

### Uses (imports from)

- **o-auth** (vía puerto cross-BC): provisión de la `OAuthApplication` + su `OAuthClient`
  (authorization_code) + scopes en el registro de una app. Enlace one-to-one con `avoidConstraint`.
- **iam** (referencia): roles/permisos que respaldan los scopes OAuth y los usuarios que se
  autentican.

### Used by (consumers)

- **Frontend (launchpad del HUB)**: lista las apps registradas y permite saltar a ellas.
- **Apps satélite**: consumen el SSO (authorization_code) contra el Authorization Server de la
  central.

## Technical Notes

### Aggregate Roots

- `HubApp` — único aggregate. CRUD con lógica de provisión OAuth en el alta.

### Security

- OAuth habilitado (`hasOAuth: true`)
- Auditing habilitado (`hasAuditing: true`)
- Sin multi-tenancy (`hasTenant: false`) — el HUB es central

## Future Considerations

1. **Favoritos por usuario**: módulo pivot `IamAccount <-> HubApp` para que cada usuario marque sus
   apps favoritas en el launchpad
2. **KPIs / Usage Analytics**: métricas por app favorita (logins, uso) — segunda iteración
3. **Control de acceso usuario-app**: qué usuarios ven/acceden a qué apps
4. **App Health Checks**: monitoreo de disponibilidad de las apps satélite desde el HUB
5. **Categorías / tags**: organización del catálogo
