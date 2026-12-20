---
id: T-516
title: >-
  Los tests de borrado de favoritos de informes y de borrado de usuario en el
  listado de cuentas vuelven a pasar
status: Done
assignee:
  - '@carlos'
created_date: '2026-12-20T21:31:45Z'
updated_date: '2026-12-20T22:06:55Z'
labels:
  - tier:medium
  - lane:frontier
  - path:direct
  - mode:supervised
  - bc:iam
  - bc:reporting
dependencies: []
priority: medium
type: bug
ordinal: 388001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: cuatro tests fallan en main. Medido el 2026-12-20 con la suite completa, antes y después de T-514, con el mismo resultado.

Backend, 1 test:
- reporting-delete-reports-favorites.handler.spec.ts, «scopes the query to currentAccount.id when the client sends no where clause». El handler llama al servicio con {} como segundo argumento; el test espera undefined.

Frontend, 3 tests del bloque «AccountListComponent delete user» de account-list.component.spec.ts:
- TypeError: Cannot read properties of undefined (reading 'pipe') en deriveTranslationsVersionSignal (src/@aurora/lib/translations-version.ts:21), llamado desde useDataTable al crear el componente.
- El componente se regeneró sobre la fachada de tablas en T-512 (dd4004993e); el test no se actualizó.

Valorar además dos avisos que aparecieron al cerrar T-514 (no fallan, pero ensucian cada comprobación):
- backend/src/@api/graphql.ts no cumple Prettier. Lo escribe backend/generate-typings.ts (el generador de tipos de @nestjs/graphql) y ya estaba así antes de T-514. Si se arregla, se arregla en ese script, no a mano en el fichero.
- pnpm hr:lint-barrels sale con código 2 y 99 avisos HR-BARRELS-005, todos en ficheros generados del frontend (36 en business-partner-portal; 42 son imports de ficheros .columns de otro módulo). Los mismos 99 antes y después de T-514. Si se arreglan, se arreglan en la plantilla del CLI que los emite.
Para cada uno: medir el coste de arreglarlo frente al de dejarlo y decidir; un «no se arregla» con su motivo también cierra el criterio.

Antes de tocar nada, decidir en cada caso si el error está en el test o en el código.

Test command: pnpm --filter aurora-front test --include=src/app/domains/admin/apps/iam/account/features/account-list.component.spec.ts --watch=false

Files to touch:
- backend/src/@app/reporting/report-favorite/application/delete/reporting-delete-reports-favorites.handler.ts
- frontend/src/app/domains/admin/apps/iam/account/features/account-list.component.ts
- backend/generate-typings.ts
- backend/src/@api/graphql.ts
- packages/cli/src/templates/frontend/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 pnpm --filter aurora-back test src/@app/reporting/report-favorite/ pasa sin fallos
- [x] #2 El comando de test de la tarea pasa sin fallos
- [x] #3 Cada arreglo dice en la PR si el error estaba en el test o en el código, con la evidencia
- [x] #4 Decidido, con medición, si se arregla el formato de backend/src/@api/graphql.ts en su generador
- [x] #5 Decidido, con medición, si se arreglan en la plantilla del CLI los 99 avisos HR-BARRELS-005 de ficheros generados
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
Evidencias (commit 34b1a691b3, rama task/T-516):
- AC1: pnpm --filter aurora-back test src/@app/reporting/report-favorite/ → 16/16. Error en el TEST: a560146158 hizo que el handler pase solo las claves presentes de constraint ({} sin constraint) porque el validador del Query DSL rechaza claves con undefined; el spec no se actualizó. Aserción ahora estricta (toStrictEqual({})); mutando el handler a { where: constraint?.where, … } el test falla (1/16).
- AC2: comando de la tarea → 3/3. Error en el TEST: la fachada de tablas (T-512) lee langChanges$/events$ de TranslocoService y el doble solo daba translate; mismo patrón que role-list.component.spec.ts:51.
- AC3: explicado en la PR.
- AC4: SE ARREGLA. Incidente medido: 89a063b33e formateó graphql.ts (+7875/−5482) y aa24e4305d lo deshizo al regenerar (+5483/−7875); 34 commits del último mes tocan el fichero. generate-typings.ts aplica Prettier tras generar; idempotente, contenido igual a main formateado, tsc limpio. Espejo del CLI regenerado (publish.mjs).
- AC5: NO SE ARREGLA. HR-BARRELS-005 es informativo (exit 2) y no bloquea ni pre-commit ni el cierre del dispatcher; ningún incidente medido. Recuento real: 97 en generados (70 front, 27 back) + 2 en un spec manual.
- Revisión: judgment-day, 1 juez + re-juicio acotado → APPROVED. Hallazgo de re-juicio (constraint no vacío sin cobertura) es preexistente, sin incidente: no se añade.

## Registro de ejecución

- **Modo:** supervisada — desconocido
- **Resultado del intento 1:** desconocido
- **Rondas de corrección:** desconocido — revisor: desconocido
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** desconocido — tipo: desconocido
- **Fallos de entorno:** desconocido
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #11
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-12-20T22:06:55Z

---

PR mergeado: tarea completada.

---
<!-- COMMENTS:END -->
