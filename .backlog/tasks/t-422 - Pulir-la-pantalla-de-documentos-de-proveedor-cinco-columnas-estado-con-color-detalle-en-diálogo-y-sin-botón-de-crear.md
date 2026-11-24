---
id: T-422
title: >-
  Pulir la pantalla de documentos de proveedor: cinco columnas, estado con
  color, detalle en diálogo y sin botón de crear
status: Done
assignee: []
created_date: '2026-11-19T08:20:00Z'
updated_date: '2026-11-19T09:41:00Z'
labels:
  - tier:medium
  - lane:frontier
  - path:direct
  - mode:headless
  - bc:business-partner-portal
milestone: m-18
dependencies: []
priority: medium
type: enhancement
ordinal: 294001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
La pantalla de documentos de proveedor del back office muestra unas 30 columnas, un detalle editable en página propia y un botón «Nuevo Documento de proveedor» que no debe existir: un documento solo nace al subir un fichero o al llegar por un canal de recepción (BR-BPP-SUPPLIER-DOCUMENT-009). Se pule para que la bandeja muestre solo lo útil.

Experimento T-351: sigue doc-14.

Decisiones del usuario (2026-11-19):
- Columnas: solo rowId, estado, canal de recepción, sociedad y tipo de documento.
- Estado con color, con el mismo aspecto que purchase-invoice-header: punto de color + nombre. Como `status` es un enum fijo, el color sale de un mapa estado→color en el código.
- Detalle en un diálogo de solo lectura con esos 5 campos, más el botón «Descargar fichero» en el pie.
- Sin botón de crear; la subida de ficheros se mantiene.

Test command: pnpm --filter aurora-front test --include=src/app/domains/admin/apps/business-partner-portal/supplier-document/**/*.spec.ts --watch=false

Files to touch:
- frontend/src/app/domains/admin/apps/business-partner-portal/supplier-document/features/
- frontend/src/app/domains/admin/apps/business-partner-portal/supplier-document/supplier-document.status.ts
- frontend/src/app/domains/admin/apps/business-partner-portal/business-partner-portal.routes.ts
- frontend/public/i18n/business-partner-portal/
- blueprint/business-partner-portal/supplier-document.module.yaml
- blueprint/business-partner-portal/manual/es/supplier-document.md
- blueprint/business-partner-portal/manual/en/supplier-document.md
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 La lista muestra solo las columnas id de fila, estado, canal de recepción, sociedad y tipo de documento (más selección y acciones)
- [x] #2 La celda de estado pinta un punto con el color de su estado y el nombre traducido; un estado sin color en el mapa sale en gris
- [x] #3 La acción de la fila abre un diálogo de solo lectura con esos 5 campos y el botón «Descargar fichero» cuando el documento tiene fichero
- [x] #4 No existe el botón «Nuevo Documento de proveedor» ni las rutas supplier-document/new y supplier-document/edit/:id; la subida de ficheros sigue disponible
- [x] #5 Procesos y reglas de negocio de `business-partner-portal` revisados: procesos con `/processes:check`, reglas con `/business-rules:check` — sin cambios | actualizados <ids>
- [x] #6 Manual de `business-partner-portal` revisado con `catalyst-user-manual` (tarea, diff y capítulo) — sin cambios | actualizado <capítulos>
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
## 1. Consulta de catálogos
- Reglas de negocio de `supplier-document`: ninguna contradicción. El cambio es de presentación; el backend no cambia.
- Reglas del harness (`byPath` de los ficheros previstos): ninguna aplica.

## 2. Declaraciones
- Procesos afectados: None. `review-supplier-invoice` sigue usando la pantalla (paso opcional) y sus acciones validar / rechazar / recuperar se mantienen.
- Reglas de negocio: mantiene BR-BPP-SUPPLIER-DOCUMENT-009 (todo canal crea por el servicio único; quitar el botón alinea la UI con ella) y BR-BPP-SUPPLIER-DOCUMENT-022 (descarga por URL firmada, ahora desde el diálogo). Nuevas: None.
- Reglas del harness: None.

## 3. Diseño
**Columnas.** (a) Borrar columnas en el `supplier-document.columns.ts` generado: cada `catalyst generate` deja un `.origin`. (b) Filtrar `baseColumns` en la lista (fichero ya personalizado) con una lista declarativa de ids y sustituir la celda de `status`. **Elegido (b)**: el fichero generado queda intacto y la intención es una constante.

**Estado con color.** (a) Variante «punto» en el `StatusBadge` del framework: cambio de framework para un solo consumidor (YAGNI). (b) Componente local `SupplierDocumentStatusBadge` (punto + etiqueta traducida con `resolveEnumLabel`), con el mapa `SUPPLIER_DOCUMENT_STATUS_COLORS: Record<Status, StatusColor>` en `supplier-document.status.ts` y una tabla literal token→clase del punto (Tailwind JIT). **Elegido (b).** Mapa: PENDING_UPLOAD gray, UPLOADED blue, VALIDATED purple, SENT_FOR_PROCESSING amber, PROCESSING yellow, PROCESSED green, LINKED green, ERROR red, REJECTED orange, DISCARDED gray.

**Detalle.** (a) `front.detailMode: dialog` en el YAML: genera el formulario completo en el diálogo y, por el bug conocido del generador, vuelve a emitir las rutas `new` / `edit/:id`. (b) Diálogo propio de solo lectura, `supplier-document-detail-dialog.component.ts`, abierto desde la acción «Ver» de la fila, con la fila de la lista como entrada (patrón `o-auth/scope` y los diálogos de subida / rechazo del BC). **Elegido (b).** El componente de detalle y el formulario dejan de usarse: se borran y se añaden a `excludedFiles` del YAML para que la regeneración no los repita. Se quitan las rutas `supplier-document/new` y `supplier-document/edit/:id`.

**Botón de crear.** Se borra el `<a routerLink="new">` de la lista con sus imports e iconos. La subida (`openUploadDialog`) se mantiene.

**Test.** Vitest (`ng test`), acotado a la carpeta del módulo.

## 4. Pasos (TDD)
1. Spec rojo del badge (color del punto por estado, fallback gris, etiqueta traducida) → `supplier-document.status.ts` + `SupplierDocumentStatusBadge`.
2. Spec rojo de las columnas de la lista (solo los 5 ids + acciones / selección; la celda de estado es el badge) → filtro en la lista.
3. Spec rojo del diálogo (pinta los 5 campos, la sociedad por nombre, el botón de descarga solo si hay URL, sin controles editables) → diálogo + acción «Ver» en la celda de acciones.
4. Quitar el botón de crear, las rutas `new` / `edit/:id`, el detalle y el formulario (y su spec); `excludedFiles` en el YAML.
5. i18n (es/en) de lo nuevo; manual es/en de supplier-document con `catalyst-user-manual`.
6. Verificación: tests acotados, `ng build` del front, comprobación en el navegador.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
## Evidencia de criterios
- AC1: `supplier-document-list.columns.ts` (constante `SUPPLIER_DOCUMENT_LIST_COLUMN_IDS`: rowId, status, receptionChannel, legalEntity.name, documentType) + spec.
- AC2: `supplier-document-status-badge.component.ts` + `supplier-document.status.ts` (mapa estado→color, fallback gris) + spec.
- AC3: `supplier-document-detail-dialog.component.ts` (solo lectura; URL firmada por lectura find-by-id al abrir, `@rule BR-BPP-SUPPLIER-DOCUMENT-022`) + spec (incluye el enlace obsoleto al reabrir).
- AC4: sin botón «Nuevo» en la lista; rutas `new` y `edit/:id` fuera; YAML `excludedOperations` create/updateById `layers: [ui]` (el generador ya no las emite) + `excludedFiles` del detalle y el formulario; subida intacta.
- AC5: procesos sin cambios (`review-supplier-invoice` sigue usando la pantalla y sus acciones); reglas sin cambios de enunciado — actualizados solo los punteros «Implementa» de BR-BPP-SUPPLIER-DOCUMENT-004 y -022 al diálogo; `pnpm br:validate` 0 avisos.
- AC6: manual actualizado: `manual/{es,en}/supplier-document.md` (columnas, «Ver» en diálogo, descarga, sin botón de crear).

## Experimento T-351 — judgment-day (1 juez, Medium)
- Ronda 1: 3 hallazgos graves verificados (WARNING real): rutas recreadas al regenerar, espejo del packager desactualizado, manual erróneo. + 2 sugerencias aplicadas (orden de columnas, test del enlace al reabrir).
- Ronda 2 (re-juicio acotado): 1 grave verificado (lock con hashes nuevos y data-access sin regenerar, regen sin --force). Arreglado: lock de main + regen --force + conciliación de .origin.
- Ronda 3: 0 hallazgos.
- /code-review medium: 8 hallazgos; 2 coinciden con la ronda 1; búsqueda solo por sociedad aceptada por el usuario; resto descartado (variante de framework = YAGNI; lectura completa y error sin aviso = mismo comportamiento que el detalle anterior).

## Verificación
- Tests del BC en frontend: 37 ficheros / 487 tests verdes. `ng build` OK. Espejo del packager regenerado sin deriva ajena.
- Navegador: pendiente (extensión de Chrome no conectada); app del worktree en http://localhost:4237.

## Registro de ejecución

- **Modo:** supervisada — sesión interactiva con el usuario; decisiones de diseño (badge, descarga, solo lectura, búsqueda, ancho) tomadas en la sesión
- **Resultado del intento 1:** Done
- **Rondas de corrección:** 3 — revisor: judgment-day
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 1 — tipo: otra
- **Fallos de entorno:** ninguno
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #746
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-11-19T09:41:00Z

---

PR mergeado: tarea completada.

---
<!-- COMMENTS:END -->
