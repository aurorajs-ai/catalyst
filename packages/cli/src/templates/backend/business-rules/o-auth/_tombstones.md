# Lápidas de o-auth

> Reglas derogadas de este bounded context. Su identificador no se reutiliza. El texto completo está en
> el historial de git y en el cambio que la derogó.

| ID | Título | Derogada | Cambio | Sucesoras |
| --- | --- | --- | --- | --- |
| BR-OAUTH-ACCESSTOKEN-001 | El `token` de `OAuthAccessToken`/`OAuthRefreshToken` se enmascara en toda lectura declarada; cinco vectores del Query DSL quedan fuera, documentados como deuda de framework | 2026-09-02 | openspec/changes/archive/2026-09-03-guard-masked-properties-in-query-dsl/ | — |
| BR-OAUTH-ACCESSTOKEN-002 | El `token` de `OAuthAccessToken`/`OAuthRefreshToken` deja de ser referenciable desde `where`, `order` o `aggregation`, en lectura y en escritura | 2026-10-01 | openspec/changes/archive/2026-10-01-harden-o-auth-revocation-and-sessions/ | — |
| BR-OAUTH-ACCESSTOKEN-005 | Ningún grant (password, refresh_token, authorization_code) emite tokens para una cuenta inactiva | 2026-10-02 | openspec/changes/archive/2026-10-02-spa-public-client-pkce-login/ | — |
| BR-OAUTH-APPLICATION-001 | El secret de OAuthApplication se persiste bcrypt-hasheado, se enmascara en lectura y solo se compara, nunca se devuelve legible | 2026-10-02 | openspec/changes/archive/2026-10-02-spa-public-client-pkce-login/ | — |
| BR-OAUTH-AUTHCODE-005 | `/authorize`: validación de petición y redirect_uri sin open-redirect | 2026-10-02 | openspec/changes/archive/2026-10-02-spa-public-client-pkce-login/ | — |
| BR-OAUTH-CREDENTIAL-002 | El token de impersonación es solo access token, de TTL corto y no renovable | 2026-10-01 | openspec/changes/archive/2026-10-01-harden-o-auth-revocation-and-sessions/ | — |
| BR-OAUTH-CREDENTIAL-003 | Toda impersonación deja fila de auditoría con grantType IMPERSONATION y las dos cuentas | 2026-10-18 | openspec/changes/archive/2026-10-18-retire-unconsumed-auth-api/ | — |
| BR-OAUTH-CREDENTIAL-004 | El token de impersonación es solo access token, de TTL corto y no renovable, con respuesta REST RFC 6749 (sucesora de BR-OAUTH-CREDENTIAL-002) | 2026-10-18 | openspec/changes/archive/2026-10-18-retire-unconsumed-auth-api/ | — |
| BR-OAUTH-HUBSESSION-001 | El logout RP-initiated termina la sesión del hub | 2026-10-01 | openspec/changes/archive/2026-10-01-harden-o-auth-revocation-and-sessions/ | — |
| BR-OAUTH-HUBSESSION-002 | Validación same-origin de `post_logout_redirect_uri` (anti open-redirect) | 2026-10-02 | openspec/changes/archive/2026-10-02-spa-public-client-pkce-login/ | — |
| BR-OAUTH-HUBSESSION-004 | `POST /o-auth/session` exige un `Origin` permitido (anti login CSRF) | 2026-10-02 | openspec/changes/archive/2026-10-02-spa-public-client-pkce-login/ | — |
| BR-OAUTH-HUBSESSION-005 | Un token con `act` no puede crear una hub_session | 2026-10-02 | openspec/changes/archive/2026-10-02-spa-public-client-pkce-login/ | — |
| BR-OAUTH-HUBSESSION-008 | Toda hub_session nace en un único punto de convergencia tras verificar un factor de login, sin emitir tokens | 2026-10-05 | openspec/changes/archive/2026-10-05-add-iam-two-factor-totp/ | — |
| BR-OAUTH-AUTHCODE-006 | `/authorize`: validación de petición y redirect_uri sin open-redirect, con coincidencia exacta salvo el puerto en redirects loopback `http` (sucesora de BR-OAUTH-AUTHCODE-005) | 2026-12-14 | openspec/changes/archive/2026-12-14-add-read-only-mcp-server/ | BR-OAUTH-AUTHCODE-008 |
| BR-OAUTH-REFRESHTOKEN-001 | Rotación atómica del refresh token; la reutilización de un refresh token revocado revoca toda su familia | 2026-12-19 | T-509 | BR-OAUTH-REFRESHTOKEN-002 |
| BR-OAUTH-APPLICATION-003 | El secret de OAuthApplication, cuando existe, se persiste bcrypt-hasheado, se enmascara en lectura y solo se compara; una aplicación `NONE` no tiene secret (sucesora de BR-OAUTH-APPLICATION-001) | 2026-12-23 | openspec/changes/archive/2026-12-23-adopt-full-bff-browser-session/ | BR-OAUTH-APPLICATION-004 |
