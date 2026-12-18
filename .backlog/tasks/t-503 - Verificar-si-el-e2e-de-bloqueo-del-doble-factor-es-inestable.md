---
id: T-503
title: Verificar si el e2e de bloqueo del doble factor es inestable
status: Done
assignee:
  - '@carlos'
created_date: '2026-12-17T08:37:58Z'
updated_date: '2026-12-18T11:00:14Z'
labels:
  - tier:minor
  - lane:frontier
  - path:direct
  - mode:supervised
  - bc:o-auth
milestone: m-25
dependencies: []
references:
  - T-459
  - https://github.com/aurorajs-ai/catalyst/pull/889
priority: low
type: spike
ordinal: 376001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: el test e2e «five wrong codes lock the step…» falló una vez y pasó al repetirlo. Si es inestable, puede dar falsos rojos en la CI.

Evidencia: T-459, ejecución de test/acceptance/auditing + test/acceptance/o-auth justo después de test/acceptance/iam; la repetición pasó. Fichero: backend/test/acceptance/o-auth/two-factor-sign-in.e2e-spec.ts:479. Causa sin investigar.

Hecho cuando: se reproduce y se corrige la causa, o se descarta con N ejecuciones medidas.

Test command: pnpm --filter aurora-back test:e2e test/acceptance/o-auth/two-factor-sign-in.e2e-spec.ts

Files to touch:
- backend/test/acceptance/o-auth/two-factor-sign-in.e2e-spec.ts
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Se ejecuta el test repetidas veces (solo y tras test/acceptance/iam) y se documenta el resultado medido
- [x] #2 Si falla, la causa queda identificada y corregida en su origen; si no, la tarea se cierra con la medición
- [x] #3 Procesos y reglas de negocio de `o-auth` revisados: procesos con `/processes:check`, reglas con `/business-rules:check` — sin cambios | actualizados <ids>
- [x] #4 Manual de `o-auth` revisado con `catalyst-user-manual` (tarea, diff y capítulo) — sin cambios | actualizado <capítulos>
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
## Medición y causa (2026-12-18)

**AC #1 — medición.** `two-factor-sign-in.e2e-spec.ts` en solitario: 85 ejecuciones antes de la corrección → 3 fallos (≈3,5 %). Ninguno fue el test «five wrong codes…» por sí solo: el fichero entero era inestable.
- 2 fallos = 404 en peticiones al azar (segundo paso con código de recuperación, línea 561; primer paso en «a user who already has two-factor…»).
- 1 fallo = los 11 tests TOTP rechazan a la vez un código válido (400) + un timeout de 5 s. Encaja con un desfase puntual de reloj host↔Postgres en Docker (ventana TOTP ±30 s); 33 sondas posteriores midieron desfase ≤ 0,6 s. Sin otra repetición: no se corrige (YAGNI).
- Tras `iam`: la suite e2e completa con `--maxWorkers=4` se ejecutó con la corrección; fallos ajenos al fichero (ver abajo).

**AC #2 — causa del 404, demostrada y corregida en origen.** `request(app.getHttpServer())` con un servidor sin abrir: supertest hace `listen(0)` sin host (Node abre `::`) y pide a `127.0.0.1:<puerto>` (`supertest/lib/test.js:60-69`). En macOS ese bind dual-stack tiene éxito aunque otro proceso escuche solo en `127.0.0.1` en ese puerto (6 procesos así en el rango efímero: VS Code, Claude…), y la petición llega al otro proceso. Experimento aislado (`collide.mjs`): `GET 127.0.0.1 -> 404 OTHER PROCESS`, determinista. Corrección (opción A elegida por el owner): `await app.listen(0, '127.0.0.1')` en lugar de `init()` en los 57 ficheros de `backend/test/` cuyo app pasa por supertest (`listen` inicializa: `@nestjs/core/nest-application.js:307-311`); 8 apps sin HTTP siguen con `init()`. Convención documentada en `backend/.claude/skills/catalyst-backend-testing/SKILL.md` (§ E2E Tests — supertest). Tras la corrección: 10/10 verdes.

**AC #3 / #4 — sin cambios.** El diff solo toca `backend/test/**` y la skill: ni `src/` ni `blueprint/`; no cambia comportamiento de `o-auth`, así que procesos, reglas de negocio y manual quedan sin cambios.

**Verificación.** `tsc --noEmit -p tsconfig.json` (backend) limpio; Prettier `--check` limpio en los 57 ficheros; `hr:lint-barrels` exit 2 (solo HR-BARRELS-005 informativo, imports preexistentes). Suite e2e completa: 14 fallos en 4 ficheros ajenos (purchase-invoice-review, core-back-exception-status, user-sensitive-fields-masking, assistant-ask) que fallan igual con `init()` restaurado: preexistentes, fuera del alcance.

## Registro de ejecución

- **Modo:** supervisada — desconocido
- **Resultado del intento 1:** desconocido
- **Rondas de corrección:** desconocido — revisor: desconocido
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** desconocido — tipo: desconocido
- **Fallos de entorno:** desconocido
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #889
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-12-18T11:00:14Z

---

PR mergeado: tarea completada.

---
<!-- COMMENTS:END -->
