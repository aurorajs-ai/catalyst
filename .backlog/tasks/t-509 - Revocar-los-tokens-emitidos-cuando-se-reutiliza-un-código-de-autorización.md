---
id: T-509
title: Revocar los tokens emitidos cuando se reutiliza un código de autorización
status: Done
assignee:
  - '@carlos'
created_date: '2026-12-19T17:51:11Z'
updated_date: '2026-12-19T19:06:49Z'
labels:
  - tier:medium
  - lane:frontier
  - path:direct
  - mode:supervised
  - bc:o-auth
milestone: m-25
dependencies: []
references:
  - https://www.rfc-editor.org/rfc/rfc6749#section-4.1.2
priority: medium
type: enhancement
ordinal: 381001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: si un código de autorización se canjea dos veces, el segundo canje recibe `invalid_grant`, pero los tokens del primero siguen activos hasta que caducan. RFC 6749 §4.1.2 recomienda (SHOULD, "when possible") revocarlos. Si un atacante canjea primero un código robado junto con su `code_verifier`, conserva la sesión durante toda la vida del refresh token.

Evidencia: `o-auth-create-token-authorization-code.service.ts:118-119` lanza `InvalidGrantError` sin revocar nada. Ninguna tabla relaciona el código con los tokens: `credential`, `access_token` y `refresh_token` no tienen `authorizationCodeId`, así que hoy no es posible revocar. El job de retención (`token-retention.service.ts`) borra `credential` por antigüedad, y con ella desaparecería la relación.

Hecho cuando: reutilizar un código ya usado revoca los tokens que emitió ese código, y perder una carrera entre dos canjes simultáneos no revoca nada (mismo criterio que BR-OAUTH-REFRESHTOKEN-001).

Decisión de diseño pendiente (sesión supervisada, antes del código): dónde guardar la relación (`credential` o `refresh_token`) para que la retención no la borre antes de que caduquen los tokens. Se hace ahora porque acme y globex aún no están en producción: el cambio de comportamiento no afecta a usuarios reales.

Vía directa con plan (doc-14). Superficie de seguridad: `/security-review` obligatorio.

Test command: pnpm --filter aurora-back test src/@app/o-auth/

Files to touch:
- blueprint/o-auth/credential.module.yaml
- blueprint/o-auth/refresh-token.module.yaml
- backend/src/@app/o-auth/credential/
- backend/src/@app/o-auth/refresh-token/
- backend/src/@app/o-auth/authorization-code/infrastructure/drizzle/o-auth-drizzle-authorization-code.repository.ts
- backend/src/@app/o-auth/flows/application/create-token/services/o-auth-create-token-authorization-code.service.ts
- backend/src/@app/o-auth/shared/services/token-retention.service.ts
- backend/src/database/migrations/
- backend/test/acceptance/o-auth/
- blueprint/o-auth/business-rules/authorization-code.md
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Existe una relación persistida entre el código de autorización y los tokens que emite, y el job de retención no la borra mientras alguno de esos tokens siga vigente
- [x] #2 Presentar un código ya marcado como usado antes de la petición revoca su access token y la familia de su refresh token, y responde invalid_grant
- [x] #3 Perder la carrera en consumeCode (código libre al leerlo) responde invalid_grant y no revoca nada
- [x] #4 Test unitario y e2e que fallan si se elimina la revocación o si la carrera revoca
- [x] #5 Regla de negocio del código de autorización actualizada con la revocación en la reutilización, y el servicio la cita con @rule
- [x] #6 Procesos y reglas de negocio de `o-auth` revisados: procesos con `/processes:check`, reglas con `/business-rules:check` — sin cambios | actualizados <ids>
- [x] #7 Manual de `o-auth` revisado con `catalyst-user-manual` (tarea, diff y capítulo) — sin cambios | actualizado <capítulos>
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [x] #1 Scoped tests pass with the command declared in the task
- [x] #2 Prettier and barrels lint pass on the diff
- [x] #3 Every acceptance criterion is checked with evidence
- [x] #4 PR opened to main or to the parent branch
<!-- DOD:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
Experimento: vía directa con plan (doc-14).

DECISIÓN DE DISEÑO (aprobada por el propietario el 2026-12-19): o_auth_refresh_token.authorization_code_id SUSTITUYE a family_id, con clave foránea real a o_auth_authorization_code.id. family_id deja de existir.

Alternativas descartadas:
- familyId = id del código: un id que debería ser generado se reutiliza con otro significado.
- tokenFamilyId en el código: relación lógica sin clave foránea y conserva un identificador que ya no hace falta.
- authorizationCodeId junto a familyId: dos columnas que forman el mismo grupo en cada fila.
- authorizationCodeId en credential: la retención la borra a los 90 días desde createdAt.

DECLARACIONES
- Procesos: None (register-application no cambia).
- Reglas de negocio: deroga BR-OAUTH-REFRESHTOKEN-001 (sucesora nueva: el grupo de rotación es el código de autorización). Nueva regla en authorization-code.md que extiende BR-OAUTH-AUTHCODE-001: reutilizar un código revoca los tokens que emitió. Mantiene AUTHCODE-002, 003, 004, 007 y ACCESSTOKEN-004, 006.
- Reglas del harness: COMPLY HR-CODEGEN-001 (los .origin se concilian por trozos), HR-PERSISTENCE-001, HR-BARRELS-002, HR-ACL-001. Ningún VIOLATE.

COMPORTAMIENTO DEL CANJE (orden)
1. Autenticar el cliente; buscar el código (inexistente: invalid_grant).
2. Binding de clientId y redirect_uri, y PKCE S256. Un fallo responde invalid_grant y NO revoca: quien solo tiene el código, sin el code_verifier, no puede cerrar la sesión de la víctima.
3. Código con isUsed = true en la lectura: revoca los refresh tokens del código y sus access tokens emparejados; invalid_grant. Va ANTES de la caducidad, porque el código dura 60 s y la reutilización suele llegar después.
4. Caducidad, resource (RFC 8707) y consumeCode. Perder la carrera en consumeCode: invalid_grant y no revoca nada.
Límite aceptado: una reutilización que llega entre el consumo y la inserción de los tokens no encuentra filas que revocar.

PASOS (TDD: el test falla antes de cada implementación)
1. YAML de refresh-token, regeneración y conciliación. Migraciones: purga de refresh tokens, cambio de columna con FK e índice.
2. Repositorio: revokeFamily pasa a revocar por código de autorización.
3. Canje y refresco.
4. e2e: reutilización tras rotar, reutilización con el código caducado, verifier incorrecto, carrera, retención.
5. Reglas, CONTEXT.md, specs principales y manual.
6. Espejo del packager, suites de CI, /security-review, juez ciego con conformidad y /code-review medium.

Runner: pnpm --filter aurora-back test src/@app/o-auth/ ; e2e con vitest.config.e2e.ts sobre una COPIA de la base de datos (la migración borra una columna).
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
## Evidencia de los criterios (PR #915)

- #1: o_auth_refresh_token.authorization_code_id, clave foránea a o_auth_authorization_code. token-retention.service.ts no borra códigos y borra una fila de refresh token solo después de caducar.
- #2: o-auth-create-token-authorization-code.service.ts (rama isUsed) + e2e revocation-and-sessions «presenting a used code again kills the access and refresh tokens, including the rotated ones».
- #3: misma clase, rama de consumeCode + e2e «two concurrent exchanges of one code yield one success, one invalid_grant, and the winner keeps its tokens».
- #4: comprobado con dos mutaciones. Sin la revocación fallan 2 unitarios y 2 e2e; si la carrera revoca fallan 1 unitario y 1 e2e.
- #5: BR-OAUTH-AUTHCODE-009, citada con @rule en el servicio del canje.
- #6: procesos sin cambios; reglas actualizadas BR-OAUTH-AUTHCODE-009 (nueva), BR-OAUTH-REFRESHTOKEN-002 (sucesora de la 001, derogada), BR-OAUTH-ACCESSTOKEN-004 (nombre de columna) y referencias de AUTHCODE-001, 003 y 007.
- #7: manual actualizado: authorization-code (es, en). refresh-token revisado, sin cambios.
- Pruebas: o-auth 582 unitarias; e2e completas 1156 pasan y 3 se omiten (copia migrada de la base de datos); empaquetador 617; cli:test y las suites de herramientas en verde.

Rondas de revisión (doc-14), hallazgos graves verificados:
- /security-review: 0 altos o medios.
- judgment-day ronda 1 (dos jueces): 0 BLOCKER o CRITICAL; 2 WARNING reales, corregidos (borrado sin traducir el error 23503; contradicción entre reglas).
- judgment-day ronda 2 (un juez, solo lo corregido): 0 graves; 2 sugerencias de texto aplicadas.
- /code-review medium: 2 corregidos (espejo del CLI sin regenerar; búsqueda de texto en la columna json scopes); 2 sin código, descritos en la PR.

## Registro de ejecución

- **Modo:** supervisada — mode:supervised; decisión de diseño reservada al propietario y migración de la base de datos
- **Resultado del intento 1:** Done
- **Rondas de corrección:** 2 — revisor: judgment-day | code-review
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 3 — tipo: otra
- **Fallos de entorno:** ninguno
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #915
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-12-19T19:06:49Z

---

PR mergeado: tarea completada.

---
<!-- COMMENTS:END -->
