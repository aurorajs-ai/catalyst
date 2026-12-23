---
id: T-527
title: El tipo de GraphQL para subir ficheros valida sus valores de forma síncrona
status: Done
assignee:
  - '@carlos'
created_date: '2026-12-23T15:14:51Z'
updated_date: '2026-12-23T18:33:19Z'
labels:
  - tier:medium
  - lane:frontier
  - path:direct
  - mode:supervised
  - bc:framework
milestone: m-25
dependencies: []
references:
  - T-523
priority: high
type: bug
ordinal: 399001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: UploadScalar carga su implementación con un import dinámico, y por eso sus tres métodos son asíncronos. GraphQL los llama de forma síncrona y no espera el resultado, así que la validación del valor no funciona como debe.

Evidencia: packages/core-back/src/infrastructure/@api/graphql/scalars/upload.scalar.ts:7. La prueba e2e de storage-account sustituye este tipo por un doble, así que ninguna prueba lo cubre.

Hecho cuando: los tres métodos son síncronos, un valor incorrecto recibe un error normal de GraphQL y una subida real sigue funcionando.

Va supervisada: toca packages/core-back/. Pasa /security-review, porque es subida de ficheros. Los proyectos instalados lo reciben con una versión publicada nueva de core-back.

Test command: pnpm --filter @aurorajs.dev/core-back test src/infrastructure/@api/graphql/scalars/

Files to touch:
- packages/core-back/src/infrastructure/@api/graphql/scalars/upload.scalar.ts
- packages/core-back/package.json
- backend/test/acceptance/storage-account/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Una prueba escrita antes del arreglo falla con el código actual y pasa con el nuevo
- [x] #2 Una prueba e2e sube un fichero con el tipo real, sin el doble
- [x] #3 Procesos y reglas de negocio de framework revisados: procesos con /processes:check, reglas con /business-rules:check — sin cambios | actualizados <ids>
- [x] #4 Documentación técnica revisada con catalyst-docs-from-spec (tarea y diff) — sin cambios | actualizada <PR de docs>
- [x] #5 Un valor que no es un fichero recibe un error de validación de GraphQL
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
Evidencia (commit f1602e1334):
- AC1: upload.scalar.spec.ts, 7 pruebas en rojo con el código anterior y en verde con el nuevo.
- AC2: storage-account-file-manager-graphql.e2e-spec.ts sube un fichero multipart con el UploadScalar real, sin el doble.
- AC3: sin cambios. br:check --branch: 0 reglas afectadas; processes:validate correcto; framework no tiene processes.yaml.
- AC4: sin cambios. El arreglo restaura el comportamiento esperado y la documentación no menciona este tipo.
- AC5: el e2e recibe «Upload value invalid.» con código BAD_USER_INPUT, con y sin token.
- Revisiones: un juez sin hallazgos, /security-review sin hallazgos en el diff, /code-review medium.
- Tras el merge: publicar core-back, subir el suelo ^7.1.0 en scripts/packager/backend/application.mjs y después publicar el CLI.

PR: https://github.com/aurorajs-ai/catalyst/pull/25

- Fallo de CI corregido en el PR: la prueba de refresh concurrente de o-auth dependía del orden de las peticiones (commit ee131372c6).

## Registro de ejecución

- **Modo:** supervisada — toca packages/core-back/
- **Resultado del intento 1:** Done
- **Rondas de corrección:** 1 — revisor: judgment-day
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 0 — tipo: ninguna
- **Fallos de entorno:** ninguno
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #25
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-12-23T18:33:19Z

---

PR mergeado: tarea completada.

---
<!-- COMMENTS:END -->
