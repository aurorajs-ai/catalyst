---
id: T-331
title: Separar los dos refresh de loadById en métodos propios
status: Done
assignee: []
created_date: '2026-10-29T08:06:00Z'
updated_date: '2026-10-29T08:21:00Z'
labels:
  - tier:medium
  - lane:frontier
  - path:direct
  - mode:supervised
  - bc:iam
milestone: m-25
dependencies: []
references:
  - https://github.com/avvale/aurora-catalyst/pull/559
priority: low
type: chore
ordinal: 203001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: `loadById` (IamAccountLoaderAdapter) mezcla en un solo método dos refrescos independientes —`dPermissions` y `dTenants`—, cada uno con su try/catch, su detección de cambios, su escritura y su invalidación de caché. Es el hotspot más alto del backend y cambia a menudo.
Evidencia: complejidad ciclomática 32 y cognitiva 35 (oxlint, PR #559); 23 commits en 6 meses sobre el fichero.
Hecho cuando: cada refresco vive en su propio método privado y `loadById` queda como resumen de tres pasos, con el comportamiento idéntico.

Test command: pnpm --filter aurora-back test src/@bridges/iam/account/adapters/iam-account-loader.adapter.spec.ts

Files to touch:
- backend/src/@bridges/iam/account/adapters/iam-account-loader.adapter.ts
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 El refresco de dPermissions vive en un método privado propio, con su try/catch, su escritura condicional y su invalidación de caché
- [x] #2 El refresco de dTenants vive en un método privado propio, independiente del anterior: un fallo en uno no corta el otro
- [x] #3 loadById solo carga la cuenta, combina los overrides de los dos métodos y mapea el resultado
- [x] #4 Los tests existentes de iam-account-loader.adapter.spec.ts pasan sin modificarlos
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Evidencia de los criterios (commit 30c260cf1): AC1 refreshPermissions en iam-account-loader.adapter.ts:85; AC2 refreshTenants en :164, con su propio try/catch, y los dos se esperan en secuencia en loadById (:62-65); AC3 loadById en :42-78 solo carga, combina y mapea; AC4 38/38 tests en verde sin tocar el spec. Revisión: /security-review sin hallazgos; judgment-day con dos jueces, sin hallazgos graves.

## Registro de ejecución

- **Modo:** supervisada — refactor en la frontera de autorización (IAM), trabajado en sesión
- **Resultado del intento 1:** Done
- **Rondas de corrección:** 0 — revisor: judgment-day
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 0 — tipo: ninguna
- **Fallos de entorno:** ninguno
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #563
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-10-29T08:21:00Z

---

PR mergeado: tarea completada.

---

created: 2026-10-29T08:21:00Z

---

rama task/T-331 NO borrada: conserva commits que no están en origin/main (posible push de rescate sobre una PR ya mergeada — T-6.3). Revísala a mano antes de borrarla.

---
<!-- COMMENTS:END -->
