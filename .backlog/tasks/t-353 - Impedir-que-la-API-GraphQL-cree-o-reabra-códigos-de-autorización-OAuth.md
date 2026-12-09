---
id: T-353
title: Impedir que la API GraphQL cree o reabra códigos de autorización OAuth
status: Done
assignee: []
created_date: '2026-11-02T23:48:00Z'
updated_date: '2026-11-03T10:36:00Z'
labels:
  - tier:medium
  - lane:frontier
  - path:direct
  - mode:supervised
  - bc:o-auth
milestone: m-25
dependencies: []
references:
  - https://github.com/avvale/aurora-catalyst/pull/621
priority: high
type: bug
ordinal: 224001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Posible escalada de privilegios, detectada al documentar o-auth (PR #621). La mutación GraphQL `oAuthCreateAuthorizationCode` (permiso `oAuth.authorizationCode.create`) acepta `clientId`, `accountId`, `redirectUri` y `codeChallenge` arbitrarios (`o-auth-authorization-code.graphql:64-75`). Quien tenga ese permiso puede acuñar un código para cualquier cuenta y canjearlo con su propio PKCE por los tokens de esa cuenta. `oAuthUpdateAuthorizationCodeById` puede poner `isUsed` a `false` o alargar `expiresAt`, es decir, reabrir un código ya consumido.

`blueprint/o-auth/authorization-code.aurora.yaml` excluye create, update y delete solo en la capa REST; en GraphQL y en la UI siguen expuestos. Mitigación parcial: la lista de denegación de impersonación ya cubre el prefijo `oAuth.authorizationCode.`. Un código de autorización solo debería crearlo el flujo `/authorize`.

Test command: pnpm --filter aurora-back test src/@app/o-auth/authorization-code/

Files to touch:
- blueprint/o-auth/authorization-code.aurora.yaml
- backend/src/@api/o-auth/authorization-code/
- backend/src/@app/o-auth/authorization-code/
- frontend/src/app/domains/admin/apps/o-auth/authorization-code/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 La API GraphQL no ofrece crear ni actualizar un código de autorización; solo el flujo /authorize lo crea (documentado en BR-OAUTH-AUTHCODE-007)
- [x] #2 La pantalla de códigos de autorización no ofrece crear ni editar (documentado en BR-OAUTH-AUTHCODE-007)
- [x] #3 Un test demuestra que no se puede reabrir un código usado ni crear uno para otra cuenta desde la API (documentado en BR-OAUTH-AUTHCODE-007, que mantiene BR-OAUTH-AUTHCODE-001)
- [x] #4 /security-review ejecutado sobre el diff, sin hallazgos confirmados abiertos
- [x] #5 Procesos y reglas de negocio de `o-auth` revisados: procesos con `/processes:check`, reglas con `/business-rules:check` — sin cambios | actualizados <ids>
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
Experimento T-351: sigue doc-14 (vía directa con plan).

1. Consulta de catálogos
- Reglas de negocio (o-auth/authorization-code): BR-OAUTH-AUTHCODE-001 (un solo uso, consumo atómico), -002 (expiración), -003 (binding clientId/redirect_uri), -004 (PKCE S256), -006 (/authorize). Ninguna contradicción. Hueco: ninguna regla enuncia que solo /authorize crea un código ni que la API de administración no puede crearlo ni modificarlo.
- Reglas del harness por byPath: HR-BARRELS-001..005, HR-CODEGEN-001, HR-FLOWS-001, HR-ACL-001, HR-MODES-001, HR-PORTS-001 (front @aurora, no se toca). Ningún VIOLATE.

2. Declaraciones
- Procesos afectados: None (register-application no pasa por la pantalla de códigos; no hay proceso de los códigos).
- Reglas de negocio: Nuevas BR-OAUTH-AUTHCODE-007 «Un código de autorización solo lo emite /authorize; la API y la UI de administración no lo crean ni lo modifican». Mantiene -001 (la reapertura por API la invalidaba de hecho) y -006.
- Reglas del harness: HR-CODEGEN-001 COMPLY (regeneración + conciliación de .origin); HR-BARRELS-* COMPLY (el generador retira las entradas de barrel); HR-FLOWS-001 COMPLY (el flujo /authorize no cambia); HR-ACL-001 y HR-MODES-001 None (no aplican).
- Permisos: oAuth.authorizationCode.create y .update dejan de proteger una operación pública; queda anotado en BR-OAUTH-AUTHCODE-007. La lista de denegación de impersonación (prefijo oAuth.authorizationCode.) no cambia.

3. Diseño
- A (elegido): excludedOperations del YAML, create y updateById con layers [api, ui]; se mantiene la capa app, que usa /authorize (OAuthCreateAuthorizationCodeService). El canje usa el repositorio directamente. Declarativo, lo emite el generador.
- B: guard o validación a mano en el resolver que fuerce accountId o rechace isUsed=false. Descartado: red de seguridad sobre la causa (regla de oro 2) y queda expuesta la superficie.
- C: quitar el permiso a los roles. Descartado: no cierra la superficie; quien reciba el permiso vuelve a acuñar códigos.
- Test: e2e en backend/test/acceptance/o-auth/authorization-code-api-surface.e2e-spec.ts contra el endpoint GraphQL real, con un llamante que tiene los permisos; ambas mutaciones fallan por no existir en el esquema y no se crea ni cambia ninguna fila. Runner: pnpm --filter aurora-back test:e2e <fichero>. Además, el comando declarado y los specs de src/@app/o-auth/flows/.

4. Pasos (TDD)
1. Test e2e en rojo (las mutaciones existen).
2. YAML: create y updateById con layers [api, ui].
3. catalyst generate back y front de o-auth/authorization-code; conciliar .origin.
4. Test e2e en verde; tests unitarios y build de back y front.
5. Regla BR-OAUTH-AUTHCODE-007 con business-rules-guard en el mismo PR.
6. /security-review, judgment-day (un juez, veredicto doble), /code-review medium, /processes:check y /business-rules:check.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
## Evidencia (2026-11-03)

- AC#1: `blueprint/o-auth/authorization-code.aurora.yaml:109,132` (`create` y `updateById` con `layers: [api, ui]`); el tipo `Mutation` de `o-auth-authorization-code.graphql:111` solo conserva `oAuthDeleteAuthorizationCodeById`; único emisor `o-auth-authorize.handler.ts:135`. Regla BR-OAUTH-AUTHCODE-007.
- AC#2: `authorization-code-list.component.ts` sin botón de alta ni diálogo; `authorization-code-list-actions-cell.component.ts:33` solo `Delete`; formulario borrado. Regla BR-OAUTH-AUTHCODE-007, caso 5.
- AC#3: `backend/test/acceptance/o-auth/authorization-code-api-surface.e2e-spec.ts`: rojo antes del cambio (2/2 fallan, las mutaciones respondían), verde después (2/2). Llamante con los dos permisos; comprueba el mensaje `Cannot query field … on type "Mutation"` y el estado de la base de datos.
- AC#4: `/security-review` en contexto nuevo: 0 hallazgos confirmados.
- AC#5: procesos `/processes:check` → sin cambios (`processes:validate` y `manual:compile` pasan). Reglas `/business-rules:check` → actualizados BR-OAUTH-AUTHCODE-007 (nueva), BR-OAUTH-AUTHCODE-002 y -006 (solo citas file:line desplazadas por el JSDoc). `br:validate`: 0 errores, 0 avisos.
- DoD#1: el comando declarado (`test src/@app/o-auth/authorization-code/`) no ejecuta nada: esa carpeta no tiene specs. Evidencia sustituta: el e2e anterior y `test src/@app/o-auth/flows/` (21 ficheros, 357 tests en verde).
- DoD#2: Prettier pasa en los ficheros escritos a mano; `backend/src/@api/graphql.ts` es salida del generador sin formatear, igual que en `main`. `hr:lint-barrels` sin avisos en `o-auth`.
- Builds: backend y frontend en verde. CI reproducida en local: `cli-tests` (5024 tests) y `scaffold-build-check` completo (`catalyst new` + `add identity` y los demás paquetes, builds back y front) en verde. Espejo del packager regenerado e idempotente.

## Experimento T-351 (doc-14): rondas de judgment-day

- Ronda 1 (dos jueces, frontera de autorización): 2 hallazgos graves verificados por el orquestador (CRITICAL: espejo del CLI sin regenerar, seguía distribuyendo las mutaciones; WARNING real: `CONTEXT.md:53` falso). 1 SUGGESTION verificada (cita del front en el caso 5). 2 refutados (locks, por medición; resolvers del front, salida del generador).
- Ronda 2 (dos jueces sobre el delta del arreglo): 0 hallazgos graves; 1 SUGGESTION aplicada («only writer» → «only issuer»).
- `/code-review medium`: 2 arreglos aplicados (clave i18n huérfana; aserción del mensaje en el e2e); el resto refutado o descartado por YAGNI (handlers `@app` de update sin uso, permisos sembrados, tipos input del SDL).

## Registro de ejecución

- **Modo:** supervisada — etiqueta mode:supervised del triaje (frontera de autorización en o-auth)
- **Resultado del intento 1:** Done
- **Rondas de corrección:** 2 — revisor: judgment-day
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 2 — tipo: corrección de triaje (vía doc-14), otra (aviso de conflictos en el PR)
- **Fallos de entorno:** ninguno
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #632
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-11-03T10:36:00Z

---

PR mergeado: tarea completada.

---
<!-- COMMENTS:END -->
