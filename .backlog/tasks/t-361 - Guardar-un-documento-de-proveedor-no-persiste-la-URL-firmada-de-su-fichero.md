---
id: T-361
title: Guardar un documento de proveedor no persiste la URL firmada de su fichero
status: In Progress
assignee: []
created_date: '2026-11-03T23:06:00Z'
updated_date: '2026-11-04T08:15:00Z'
labels:
  - tier:medium
  - lane:frontier
  - path:direct
  - mode:supervised
  - bc:business-partner-portal
milestone: m-16
dependencies: []
references:
  - T-341
  - T-266
priority: high
type: bug
ordinal: 232001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: al guardar un documento de proveedor desde el formulario de edición, su `file.url` queda persistida con la firma de lectura (`?exp=…&sig=…`). Cada lectura posterior añade otra firma detrás, el servidor valida la primera, ya caducada, y el PDF responde 403 para siempre. Si el documento llega a LINKED, la API ya no permite corregirlo.

Evidencia: IAG7 (T-341), documento 16c3feaf-ddef-4a4f-bbbb-459a64431e97: el operador asignó el proveedor desde el formulario (firma con exp de las 22:48 UTC) y la revisión de la factura 2026/000001 no muestra el PDF (GET al file-manager con dos pares exp/sig → 403). El formulario generado carga `file` firmado (`supplier-document-form.component.ts:708`) y lo reenvía al guardar; el firmador concatena (`storage-account-local-shared-access-signature.service.ts:17-19`). El YAML declara la URL sin firmar (`supplier-document.aurora.yaml:141`).

Hecho cuando: guardar el documento desde el formulario no cambia el `file` persistido, y el PDF se sigue viendo tras editar y guardar. Decidir en la tarea si se corta en el formulario o en la plantilla del generador.

Test command: pnpm --filter aurora-front test --include=src/app/domains/admin/apps/business-partner-portal/supplier-document/**/*.spec.ts --watch=false

Files to touch:
- frontend/src/app/domains/admin/apps/business-partner-portal/supplier-document/features/supplier-document-form.component.ts
- frontend/src/app/domains/admin/apps/business-partner-portal/supplier-document/features/supplier-document-detail.component.ts
- cliter/business-partner-portal/supplier-document.aurora.yaml
- packages/cli/src/templates/codegen/frontend/module/__module_name__/features/__module_name__-form.component.ts.eta
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Editar y guardar un documento de proveedor desde el formulario deja el file.url persistido sin parámetros exp/sig, con test que falla antes del arreglo
- [ ] #2 Tras editar y guardar, la descarga del PDF del documento responde 200, medido en el navegador
- [ ] #3 Si el corte va en la plantilla del generador, el test es del .eta y el formulario se regenera; si va en el formulario, queda dentro de #region AI customizations
- [ ] #4 Procesos y reglas de negocio de business-partner-portal revisados: procesos con /processes:check, reglas con /business-rules:check — sin cambios | actualizados <ids>
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
