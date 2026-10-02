---
id: T-237
title: >-
  Poner al día storage-account: contrato del puerto, seguridad de los
  adaptadores y skill de uso
status: In Progress
assignee: []
created_date: '2026-10-02 14:51'
updated_date: '2026-10-02 15:22'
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
- cliter/business-partner-portal/supplier-document.aurora.yaml
- packages/cli/src/generator/packages/installers/storage-account.ts
- packages/cli/src/generator/packages/installers/storage-account-azure.ts
- backend/.claude/skills/catalyst-provider-composition/SKILL.md
- backend/.claude/skills/catalyst-storage-account/SKILL.md
- .claude/skills/REGISTRY.md
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 F1: el puerto file-manager de @bridges publica STORAGE_ACCOUNT_VISIBILITY, StorageAccountFileManagerUploadProps y StorageAccountFileManagerFileInput, y business-partner-portal ya no importa nada de @app/storage-account ni escribe 'private' a mano
- [ ] #2 F2: el adaptador Azure no permite leer, copiar ni borrar en el contenedor privado mediante un containerName enviado por el cliente; un test lo demuestra y el comportamiento coincide con Local
- [ ] #3 F3: los endpoints genéricos de subida no pueden guardar un fichero que el servidor estático devuelva como contenido activo (p. ej. .svg con script) a partir del nombre que envía el cliente; un test con mimetype y extensión discordantes lo demuestra
- [ ] #4 F4: las funciones de shared-access-signature viven bajo @app/storage-account/shared/functions/ con la regla de los dos barrels, y cada fichero exporta una función cuyo nombre coincide con el del fichero, sin sufijo Function
- [ ] #5 F5: los enum de shared-access-signature.types.ts son const maps con prefijo del BC y sin valores sin uso
- [ ] #6 F6: la firma SAS de Azure no usa startsOn igual a la hora actual, y el test afirma el valor de st
- [ ] #7 F7: ningún comentario ni skill cita HR-BRIDGES-001 como vigente; citan HR-BRIDGES-002
- [ ] #8 F8: los instaladores storage-account y storage-account-azure del CLI ya no describen la estructura antigua (se retiran o se alinean con @config/storage-account)
- [ ] #9 Existe backend/.claude/skills/catalyst-storage-account/SKILL.md con los puertos y tokens, visibility, la forma devuelta, qué se guarda en la columna JSON (nunca la URL firmada) y cómo firmar al leer; REGISTRY.md y el espejo del packager están regenerados
- [ ] #10 La descripción del campo file en supplier-document.aurora.yaml describe la forma StorageAccountFileManagerFile que realmente se guarda
- [ ] #11 /security-review pasa sin hallazgos confirmados abiertos sobre F2 y F3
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
Artefactos nuevos permitidos: backend/.claude/skills/catalyst-storage-account/SKILL.md (consentimiento del propietario en sesión, 2026-10-02). Ningún otro.

Decisiones en sesión (2026-10-02): F3 = opción A, neutralizar al servir (CSP script-src 'none' + nosniff en ServerStaticModule y en el controlador privado); se descartan fijar la extensión (B) y rechazar tipos activos (C). F8 = instaladores inalcanzables, retirados. Ficheros fuera de la lista declarada: backend/src/@aurora/modules/server-static/ (F3); 15 comentarios HR-BRIDGES en otros BC (F7); openspec/specs/storage-account-signed-url/spec.md; backend/test/acceptance/storage-account/ (import tras F4); backend/CLAUDE.md, .claude/rules/scope-backend.md y .claude/skills-triggers-index.json (registro de la skill); copias generadas de la descripción de file (DTO, SDL, frontend/src/app/aurora.types.ts); espejo del packager.
<!-- SECTION:NOTES:END -->
