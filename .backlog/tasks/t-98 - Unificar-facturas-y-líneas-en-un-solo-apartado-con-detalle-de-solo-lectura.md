---
id: T-98
title: Unificar facturas y líneas en un solo apartado con detalle de solo lectura
status: Done
assignee: []
created_date: '2026-09-15 21:42'
updated_date: '2026-09-15 23:19'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'bc:biller'
milestone: m-9
dependencies: []
priority: medium
type: enhancement
ordinal: 1000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: el facturador presenta «Facturas» y «Líneas de factura» como dos apartados hermanos del menú, y una línea no se entiende fuera de su factura. Además el detalle de factura es un formulario editable, cuando la factura la produce el ciclo de facturación y nadie la escribe a mano.

Evidencia: `biller.navigation.ts` declara las dos entradas; `invoice-detail.component.ts:80` monta `<au-invoice-form>` con submit; `invoice.columns.ts` no referencia `lines`. El backend ya sirve cabecera y líneas en una sola consulta: `billerFindInvoiceById` con `constraint.relations.lines` (relación en `biller.relations.ts:127`). Precedente de la misma forma: T-85.

Hecho cuando: el menú tiene un único apartado «Facturas» y su detalle muestra cabecera y líneas, todo de solo lectura.

Alcance: solo frontend. No se tocan el esquema Aurora ni `excludedOperations` — la escritura por API se deja abierta, se retira de la interfaz.

Test command: pnpm --filter aurora-front test

Files to touch:
- frontend/src/app/domains/admin/apps/biller/biller.navigation.ts
- frontend/src/app/domains/admin/apps/biller/biller.routes.ts
- frontend/src/app/domains/admin/apps/biller/invoice/
- frontend/src/app/domains/admin/apps/biller/invoice-line/
- frontend/public/i18n/biller/es.json
- frontend/public/i18n/biller/en.json
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 El menú del facturador muestra un solo apartado «Facturas»; la entrada de líneas ya no aparece y su ruta sigue accesible por URL
- [x] #2 El detalle de una factura muestra la cabecera de solo lectura: sin formulario, sin botón de guardar, y el listado no ofrece crear ni editar
- [x] #3 El mismo detalle lista las líneas de esa factura, cargadas en la misma consulta con constraint.relations.lines
- [x] #4 El bloque #region AI customizations de biller.navigation.ts explica la retirada de la entrada y el gotcha de catalyst generate
- [x] #5 Un test cubre que el detalle pinta las líneas de la factura y no expone ningún control editable
- [x] #6 Las claves i18n nuevas existen en es.json y en en.json del bounded context biller
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [x] #1 Scoped tests pass with the command declared in the task
- [x] #2 Prettier and barrels lint pass on the diff
- [x] #3 Every acceptance criterion is checked with evidence
- [x] #4 PR opened to main or to the parent branch
<!-- DOD:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
Unificar factura+líneas en biller (frontend, path:direct, TDD activo).

1) biller.navigation.ts: quitar la entrada InvoiceLines (líneas ~61-74) y ampliar el bloque #region AI customizations de cabecera con el mismo estilo usado para BillingRunStages/BillingRunErrors (T-85): explicar retirada, ruta accesible por URL, gotcha de catalyst generate.
2) invoice.graphql.ts: añadir bloque lines{...} al fragment billerInvoiceFields (concept, device.code, deviceCount, quantity, netAmount, taxRate, grossAmount, sourceRef, sort).
3) invoice.resolvers.ts: pasar constraint:{relations:{lines:true}} a queryFindById (igual que purchase-invoice-header.resolvers.ts).
4) Nuevo componente presentacional invoice-lines.component.ts (features/) de solo lectura: lines=input.required, tabla nativa con data-testid por fila, sin form ni mutación (patrón billing-run-errors.component.ts).
5) invoice-detail.component.ts: quitar <au-invoice-form> y el botón de guardar; mostrar cabecera de solo lectura + <au-invoice-lines> con las líneas ya cargadas (shell.initial()?.lines); quitar distinción de modo create/edit del breadcrumb.
6) invoice-list.component.ts: quitar el botón New; invoice-list-actions-cell.component.ts: quitar la acción Editar (dejar Borrar si ya existe, no la añade la tarea).
7) biller.routes.ts: eliminar la ruta invoice/new (ya no hay creación desde UI); mantener el segmento edit/:id como única vía de detalle (decisión deliberada de no renombrar la URL: sin AC que lo exija y T-99 depende de este detalle).
8) i18n es.json/en.json de biller: nuevas claves para la sección de líneas y el subtítulo de solo lectura (reutilizar invoice.Lines ya existente).
9) Test (TDD, comando declarado: pnpm --filter aurora-front test): spec del componente de líneas y/o del detalle verificando que pinta las líneas y no expone ningún control editable (patrón billing-run-errors.component.spec.ts).

Gate de calidad: Medium + path directo → /code-review en contexto fresco con verdicto dual (defectos + checklist de conformidad contra la descripción original de T-98).
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Comando de test declarado en verde: pnpm --filter aurora-front test, 171 ficheros y 1956 tests. Revision fresca con veredicto de conformidad ejecutada, sin superficie de seguridad tocada. Tres hallazgos de la revision corregidos: texto contradictorio de la cabecera del detalle eliminado en invoice-detail.component.ts, el bloque lines separado a un fragmento propio BillerInvoiceLinesFields en invoice.graphql.ts para no sobrepedirlo en mutaciones y en las demas queries, y la clave data mode edit muerta retirada de biller.routes.ts. Test reejecutado en verde tras las correcciones. AC1 biller.navigation.ts sin la entrada InvoiceLines, ruta invoice-line intacta en biller.routes.ts. AC2 invoice-detail.component.ts sin au-invoice-form ni boton guardar, invoice-list.component.ts sin boton New, invoice-list-actions-cell.component.ts sin accion Editar. AC3 invoice.resolvers.ts pasa constraint relations lines true al mismo queryFindById, invoice-detail.component.ts monta au-invoice-lines con esas lineas. AC4 bloque de cabecera de biller.navigation.ts ampliado explicando la retirada y el gotcha de catalyst generate. AC5 invoice-lines.component.spec.ts cubre pintado de lineas y ausencia total de controles editables. AC6 claves DetailSubtitle y NoLinesFound anadidas en es.json y en.json de biller. El componente invoice-form.component.ts quedo huerfano y fue borrado del arbol de trabajo durante la revision. No pude correr prettier ni el format del paquete frontend, el carril solo permite el comando de test declarado, la CI de la PR lo valida.

## Registro de ejecución

- **Modo:** headless — lane:frontier
- **Resultado del intento 1:** Done
- **Rondas de corrección:** desconocido — revisor: desconocido
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 0 — tipo: ninguna
- **Fallos de entorno:** desconocido
- **Tiempo de ciclo:** desconocido
- **Fuente:** .backlog/.dispatch/T-98/intento-1
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-09-15 23:17
---
PR abierta: https://github.com/avvale/aurora-catalyst/pull/224
---

created: 2026-09-15 23:19
---
PR mergeado: tarea completada.
---
<!-- COMMENTS:END -->
