---
id: T-451
title: Quitar de catalyst el módulo de IAG7
status: Done
assignee: []
created_date: '2026-11-25T14:15:42Z'
updated_date: '2026-11-25T19:07:36Z'
labels:
  - tier:medium
  - lane:frontier
  - path:sdd
  - mode:supervised
  - bc:iag7
  - bc:business-partner-portal
milestone: m-20
dependencies: []
references:
  - 'PR #784'
priority: medium
type: chore
ordinal: 325001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: el código propio del cliente IAG7 (`@app/iag7`, `@bridges/iag7`, `blueprint/iag7`) se programa en catalyst y se copia a mano al repo de IAG7. Hay dos copias que se pueden desincronizar.

Evidencia: `diff -rq` entre catalyst y `iag7-business-partner-portal` no da diferencias (2026-11-25); último cambio en catalyst `3ee3d712ae` (2026-11-24).

Hecho cuando: catalyst solo contiene el portal (puertos y adaptador vacío); el código de IAG7 vive solo en su repo. Change OpenSpec `remove-iag7-module`.

Test command: pnpm --filter aurora-back test src/@config/business-partner-portal/

Files to touch:
- backend/src/@app/iag7/
- backend/src/@bridges/iag7/
- blueprint/iag7/
- backend/src/@config/business-partner-portal/
- blueprint/business-partner-portal/business-rules/purchase-invoice-header.md
- scripts/packager/
- scripts/harness-rules/lint-barrels.test.ts
- packages/cli/src/templates/monorepo/scripts/harness-rules/lint-barrels.test.ts
- openspec/changes/remove-iag7-module/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 No existen `backend/src/@app/iag7/`, `backend/src/@bridges/iag7/` ni `blueprint/iag7/` en catalyst
- [x] #2 Ningún fichero de catalyst importa ni simula un módulo `@app/iag7` o `@bridges/iag7`
- [x] #3 Las reglas de negocio activas no citan como evidencia ficheros que no existen; `pnpm br:validate` pasa sin avisos
- [x] #4 Las specs principales no describen el comportamiento del cliente IAG7 tras archivar el change
- [x] #5 Los tests del backend, del packager y del harness pasan
- [x] #6 Procesos y reglas de negocio de `iag7` revisados: procesos con `/processes:check`, reglas con `/business-rules:check` — sin cambios | actualizados <ids>
- [x] #7 Procesos y reglas de negocio de `business-partner-portal` revisados: procesos con `/processes:check`, reglas con `/business-rules:check` — sin cambios | actualizados <ids>
- [x] #8 Manual de `business-partner-portal` revisado con `catalyst-user-manual` (tarea, diff y capítulo) — sin cambios | actualizado <capítulos>
- [x] #9 Documentación técnica revisada con `catalyst-docs-from-spec` (tarea y diff) — sin cambios | actualizada <PR de docs>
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
Evidencia de los criterios (2026-11-25):
- 1-2: `ls` sin los tres árboles; búsqueda de `iag7` sin imports ni mocks de `@app/iag7`/`@bridges/iag7` (juez y verificador).
- 3: solo se borraron evidencias de las derogadas BR-BPP-PURCHASE-INVOICE-HEADER-036/037; `pnpm br:validate` 0 errores, 0 avisos.
- 4: deltas REMOVED/MODIFIED en sending, archiving, scaffold-build-verification y package-installer-cli; `openspec validate --strict` válido.
- 5: backend 679 ficheros / 8644 tests OK; `test:packager` 494/494; `test:catalog` 140/140. `hr:lint-barrels` exit 2 previo: 14 ficheros, ninguno en el diff.
- 6 (iag7): sin `processes.yaml`; reglas sin cambios.
- 7 (business-partner-portal): procesos sin cambios; reglas actualizadas BR-BPP-PURCHASE-INVOICE-HEADER-036, -037 (solo evidencia).
- 8: manual sin cambios (el diff no toca pantallas).
- 9 (docs técnicas): pendiente del archivado, según `operations.archive.guidance`.
Revisión: conformidad con la spec conforme; judgment-day (1 juez) APPROVED, 0 hallazgos.

Cierre (2026-11-25): PR #783 fusionada. Archivado en openspec/changes/archive/2026-11-25-remove-iag7-module con specs sincronizadas (+1, ~5, -8), PR #784.
- 9 (docs técnicas): sin cambios. El proyecto docs no menciona iag7 ni los guards borrados (búsqueda en src/ y docs/).
- /business-rules:promote: sin cambios. La propuesta declara solo «mantiene» (036, 037, 050, 058, 078).

## Registro de ejecución

- **Modo:** supervisada — desconocido
- **Resultado del intento 1:** desconocido
- **Rondas de corrección:** desconocido — revisor: desconocido
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** desconocido — tipo: desconocido
- **Fallos de entorno:** desconocido
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #783
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-11-25T19:07:36Z

---

PR mergeado: tarea completada.

---
<!-- COMMENTS:END -->
