---
id: T-237
title: >-
  Poner al día storage-account: contrato del puerto, seguridad de los
  adaptadores y skill de uso
status: Done
assignee: []
created_date: '2026-10-02 14:51'
updated_date: '2026-10-02 23:06'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'mode:supervised'
  - 'bc:storage-account'
dependencies: []
priority: medium
type: enhancement
ordinal: 108001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: el BC storage-account sigue la arquitectura actual, pero tiene desviaciones en los bordes. El puerto file-manager no publica todo su contrato, el adaptador Azure cambia la seguridad de los ficheros privados, las subidas genéricas admiten contenido activo (XSS almacenado) y quedan restos de nombres, ubicaciones y citas derogadas. Ninguna skill enseña a un consumidor cómo usar el BC.

Evidencia: revisión de arquitectura del 2026-10-02 (hallazgos F1–F8). El único consumidor, business-partner-portal/supplier-document, importa de @app/storage-account, escribe 'private' a mano y repite la protección contra el XSS en su propio handler (upload-files-supplier-document.handler.ts:80-91, :190). supplier-document.aurora.yaml:131 documenta una forma del campo file que no es la que se guarda.

Hecho cuando: F1–F8 están corregidos en su origen, el consumidor usa solo el puerto y la skill catalyst-storage-account documenta el contrato ya corregido.

Test command: pnpm --filter aurora-back test src/@app/storage-account/ src/@bridges/storage-account/ src/@api/storage-account/ src/@config/storage-account/ src/@app/business-partner-portal/supplier-document/ src/@api/business-partner-portal/supplier-document/

Files to touch:
- backend/src/@app/storage-account/
- backend/src/@bridges/storage-account/
- backend/src/@api/storage-account/
- backend/src/@config/storage-account/
- backend/src/@app/business-partner-portal/supplier-document/shared/functions/business-partner-portal-sign-supplier-document-file-url.function.ts
- backend/src/@app/business-partner-portal/supplier-document/application/upload-files/business-partner-portal-upload-files-supplier-document.handler.ts
- backend/src/@app/business-partner-portal/supplier-document/application/upload-files/business-partner-portal-upload-files-supplier-document-tenant.handler.ts
- backend/src/@api/business-partner-portal/supplier-document/shared/functions/business-partner-portal-map-resolver-files-with-stream.function.ts
- blueprint/business-partner-portal/supplier-document.aurora.yaml
- packages/cli/src/generator/packages/installers/storage-account.ts
- packages/cli/src/generator/packages/installers/storage-account-azure.ts
- backend/.claude/skills/catalyst-provider-composition/SKILL.md
- backend/.claude/skills/catalyst-storage-account/SKILL.md
- .claude/skills/REGISTRY.md
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 F1: el puerto file-manager de @bridges publica STORAGE_ACCOUNT_VISIBILITY, StorageAccountFileManagerUploadProps y StorageAccountFileManagerFileInput, y business-partner-portal ya no importa nada de @app/storage-account ni escribe 'private' a mano
- [x] #2 F2: el adaptador Azure no permite leer, copiar ni borrar en el contenedor privado mediante un containerName enviado por el cliente; un test lo demuestra y el comportamiento coincide con Local
- [x] #3 F3: toda respuesta de la raíz pública estática y del controlador de ficheros privados lleva `Content-Security-Policy: script-src 'none'` y `X-Content-Type-Options: nosniff`; un test HTTP real lo demuestra en cada uno
- [x] #4 F4: las funciones de shared-access-signature viven bajo @app/storage-account/shared/functions/ con la regla de los dos barrels, y cada fichero exporta una función cuyo nombre coincide con el del fichero, sin sufijo Function
- [x] #5 F5: los enum de shared-access-signature.types.ts son const maps con prefijo del BC y sin valores sin uso
- [x] #6 F6: la firma SAS de Azure no usa startsOn igual a la hora actual, y el test afirma el valor de st
- [x] #7 F7: ningún comentario ni skill cita HR-BRIDGES-001 como vigente; citan HR-BRIDGES-002
- [x] #8 F8: los instaladores storage-account y storage-account-azure del CLI ya no describen la estructura antigua (se retiran o se alinean con @config/storage-account)
- [x] #9 Existe backend/.claude/skills/catalyst-storage-account/SKILL.md con los puertos y tokens, visibility, la forma devuelta, qué se guarda en la columna JSON (nunca la URL firmada) y cómo firmar al leer; REGISTRY.md y el espejo del packager están regenerados
- [x] #10 La descripción del campo file en supplier-document.aurora.yaml describe la forma StorageAccountFileManagerFile que realmente se guarda
- [x] #11 /security-review pasa sin hallazgos confirmados abiertos sobre F2 y F3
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
Artefactos nuevos permitidos: backend/.claude/skills/catalyst-storage-account/SKILL.md (consentimiento del propietario en sesión, 2026-10-02). Ningún otro.

Decisiones en sesión (2026-10-02): F3 = opción A, neutralizar al servir (CSP script-src 'none' + nosniff en ServerStaticModule y en el controlador privado); se descartan fijar la extensión (B) y rechazar tipos activos (C). F8 = instaladores inalcanzables, retirados. Ficheros fuera de la lista declarada: backend/src/@aurora/modules/server-static/ (F3); 15 comentarios HR-BRIDGES en otros BC (F7); openspec/specs/storage-account-signed-url/spec.md; backend/test/acceptance/storage-account/ (import tras F4); backend/CLAUDE.md, .claude/rules/scope-backend.md y .claude/skills-triggers-index.json (registro de la skill); copias generadas de la descripción de file (DTO, SDL, frontend/src/app/aurora.types.ts); espejo del packager.

## Evidencia de los criterios (rama task/T-237)

- #1: storage-account-file-manager.port.ts:35-48 reexporta el contrato completo; rg "@app/storage-account" fuera del BC = 0; BPP usa STORAGE_ACCOUNT_VISIBILITY.PRIVATE (upload handler :194, tenant :140). Verificado con tsc (TS2305 al revertir).
- #2: resolvePublicContainerName + storageAccountAssertSafePathSegment en toBlobPath (azure service :197-234); specs «private container is unreachable…» y «path segments that escape the container». El `..` que encontró /security-review está cerrado (7fdb7673e).
- #3: server-static.module.ts setHeaders + server-static.module.spec.ts (GET HTTP real de un .svg); controlador privado @Header + supertest. Comprobado en Chrome: el PDF se ve y el script del SVG no se ejecuta.
- #4: helpers en @app/storage-account/shared/functions/ tras dos barrels, una función por fichero, sin sufijo Function.
- #5: storage-account-shared-access-signature.types.ts: const maps con prefijo; solo THIRTY_SECONDS y READ (0ebfa9234).
- #6: CLOCK_SKEW_TOLERANCE_MS = 5 min; el spec afirma st=11:55:00Z.
- #7: rg HR-BRIDGES-001 solo devuelve registros históricos (backlog, archivo de OpenSpec, índice derogado, ejemplos de auditoría); D1-bis descrito como relajación de HR-BRIDGES-002 (70a60617a).
- #8: instaladores inalcanzables (sin entrada en PACKAGES ni carpeta de plantillas) y retirados (5eefb8b4a).
- #9: backend/.claude/skills/catalyst-storage-account/SKILL.md; REGISTRY.md; espejo regenerado, test:packager 289/289.
- #10: supplier-document.aurora.yaml:131 y sus copias generadas describen StorageAccountFileManagerFile.
- #11: /security-review: un hallazgo alto confirmado (`..` en Azure), corregido y verificado. judgment-day con dos jueces: APROBADO. /code-review medium: un hallazgo verificado (borrado privado imposible en ambos proveedores), corregido en faa5bdfb6 y aprobado por dos jueces.

Verificación: 39 ficheros / 244 tests en verde con el Test command (+ server-static); tsc 45 errores, los mismos que en main; Prettier y lint de barrels sin hallazgos en el diff.

## Registro de ejecución

- **Modo:** supervisada — toca `backend/.claude/skills/`, que ningún carril del despachador puede escribir
- **Resultado del intento 1:** Done
- **Rondas de corrección:** 3 — revisor: judgment-day
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 8 — tipo: otra
- **Fallos de entorno:** red
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #392
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-10-02 23:06
---
PR mergeado: tarea completada.
---
<!-- COMMENTS:END -->
