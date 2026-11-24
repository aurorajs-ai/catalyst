---
id: T-405
title: Activar typescript/no-deprecated en el CLI y retirar sus usos obsoletos
status: Done
assignee: []
created_date: '2026-11-15T11:13:00Z'
updated_date: '2026-11-15T11:49:00Z'
labels:
  - tier:medium
  - lane:frontier
  - path:direct
  - mode:supervised
  - bc:cli
dependencies: []
references:
  - T-403
priority: low
type: chore
ordinal: 277001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: el CLI usa dos APIs obsoletas y el lint no lo detecta. typescript/no-deprecated quedó apagada en T-403 para no ampliar su alcance.
Evidencia: con la regla activa, oxlint da 3 errores (medido 2026-11-15): GoogleAuth({ credentials }) en src/sheets/domain/auth.ts:57, obsoleta por riesgo de seguridad (no valida el tipo de credencial), y sortKeys de js-yaml 5 en src/sheets/sync/sheet-to-yaml.ts:141 y :731 (sustituto: la opción transform).
Hecho cuando: typescript/no-deprecated está activa en packages/cli/.oxlintrc.json y pnpm cli:test pasa con 0 errores de oxlint.

Test command: pnpm cli:test

Files to touch:
- packages/cli/.oxlintrc.json
- packages/cli/src/sheets/domain/auth.ts
- packages/cli/src/sheets/sync/sheet-to-yaml.ts
- packages/cli/test/sheets/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 typescript/no-deprecated está activa como error en packages/cli/.oxlintrc.json
- [x] #2 src/sheets/domain/auth.ts crea el cliente de Google sin la opción credentials y rechaza una credencial que no sea type service_account, con un test que lo prueba
- [x] #3 sheet-to-yaml.ts no usa sortKeys; el YAML que antes salía con sortKeys true conserva el mismo orden de claves, fijado por un test escrito antes del cambio
- [x] #4 pnpm cli:test pasa y su posttest ejecuta oxlint con 0 errores
- [x] #5 Documentación técnica revisada con catalyst-docs-from-spec (tarea y diff) — sin cambios | actualizada <PR de docs>
- [x] #6 Procesos y reglas de negocio de cli revisados: procesos con /processes:check, reglas con /business-rules:check — sin cambios | actualizados <ids>
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [x] #1 Scoped tests pass with the command declared in the task
- [x] #2 Prettier and barrels lint pass on the diff
- [x] #3 Every acceptance criterion is checked with evidence
- [x] #4 PR opened to main or to the parent branch
<!-- DOD:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
## Cierre T-405 (2026-11-15)

- AC 1: packages/cli/.oxlintrc.json, typescript/no-deprecated como error.
- AC 2: auth.ts rechaza type distinto de service_account y crea JWT con fromJSON (sin la opción credentials). Tests en test/sheets/domain/auth.test.ts, rojos primero contra GoogleAuth.
- AC 3: sheet-to-yaml.ts sin sortKeys; transform con comparador por unidades de código. Test de caracterización verde sobre el código anterior y el nuevo.
- AC 4: pnpm cli:test → 5172 passing; posttest oxlint 0 errores.
- AC 5: sin cambios. catalyst-docs-from-spec modo B: el README del CLI ya pide la clave JSON de una cuenta de servicio; el sitio de docs no documenta GOOGLE_SERVICE_ACCOUNT.
- AC 6: sin cambios. No existe blueprint/cli/ ni reglas BR-CLI en el índice.
- DoD 2: barrels lint sin hallazgos en packages/cli; el CLI no instala Prettier (mismo criterio que T-403).
- Revisión: /security-review sin hallazgos. Juez ciego + /code-review medium: 1 hallazgo verificado (JWT a mano perdía private_key_id, project_id, quota_project_id y universe_domain), corregido con JWT.fromJSON y un test que falló primero. Segunda ronda aprobada; queda como INFO que fromJSON solo comprueba que client_email y private_key existan, no que sean texto.
- PR: https://github.com/avvale/aurora-catalyst/pull/718

## Registro de ejecución

- **Modo:** supervisada — trabajada en sesión interactiva a petición del propietario, tras T-403
- **Resultado del intento 1:** Done
- **Rondas de corrección:** 1 — revisor: judgment-day
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 2 — tipo: otra
- **Fallos de entorno:** ninguno
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #718
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-11-15T11:49:00Z

---

PR mergeado: tarea completada.

---
<!-- COMMENTS:END -->
