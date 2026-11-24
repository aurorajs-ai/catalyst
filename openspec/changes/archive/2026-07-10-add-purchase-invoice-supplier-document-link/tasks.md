## 1. Precondición de datos

- [x] 1.1 Verificar ausencia de duplicados: `supplier_document` agrupado por `purchase_invoice_header_id` (excluyendo `null` y soft-deleted) `HAVING count(*) > 1` debe dar 0 filas. Si hay duplicados, resolverlos antes de continuar (bloquea el índice único). — ✔ tabla vacía (0 filas) en dev, 0 duplicados.

## 2. Esquema (source of truth) — código CLI-generado, sin TDD

- [x] 2.1 En `blueprint/business-partner-portal/purchase-invoice-header.aurora.yaml` añadir el campo `supplierDocument` (`type: relationship`, `relationship.type: one-to-one`, `key: purchaseInvoiceHeaderId`, `field: purchaseInvoiceHeader`, `avoidConstraint: true`) con su `description`.
- [x] 2.2 En `blueprint/business-partner-portal/supplier-document.aurora.yaml` cambiar el índice de `purchaseInvoiceHeaderId` de `index: index` a `index: unique` (mantener `indexName: bpp_sup_doc_pur_inv_hdr_id`).
- [x] 2.3 En el mismo YAML, eliminar de `excludedFiles` las dos entradas muertas que referencian `frontend/src/app/modules/.../supplier-document-detail.component.{html,ts}` (ruta legacy inexistente).

## 3. Regeneración — código CLI-generado, sin TDD

- [x] 3.1 Ejecutar `catalyst generate` (back supplier-document + back purchase-invoice-header). — Requirió corregir el patrón: inverso one-to-one SIN field/key, dueño a one-to-one. Reconciliación quirúrgica de `.origin`: aceptados schema (uniqueIndex), graphql (+supplierDocument), 4 DTOs, field-schema; rechazados seeder y drizzle-schema drift.
- [x] 3.2 Auditar el diff backend: `uniqueIndex('bpp_sup_doc_pur_inv_hdr_id')` ✔ en supplier-document schema; `relations.ts` con `supplierDocument: r.one` (factura) y `purchaseInvoiceHeader: r.one` (documento) ✔; `.graphql` type con `supplierDocument: BusinessPartnerPortalSupplierDocument` ✔. Falta regen frontend (graphql types + módulo).

## 4. GraphQL de la factura (custom, dentro de #region customizations)

- [x] 4.1 El `fields` de `purchase-invoice-header.graphql.ts` selecciona `supplierDocument { documentNumber status file ... }` (regenerado y aceptado; `file` escalar jsonb). Los tipos TS (`aurora.types.ts`) regenerados: `supplierDocument?: Maybe<BusinessPartnerPortalSupplierDocument>`. El listado (`paginationQuery`) NO expande por fila → sin over-fetch.

## 5. UI — sección "Documento origen" (hand-written, TEST-FIRST)

- [x] 5.1 (RED) Test `purchase-invoice-header-supplier-document.view.spec.ts` sobre la función pura `resolveSupplierDocumentView`, 3 ramas (con doc+url, con doc sin url, sin doc). Falló primero (módulo inexistente). Seam puro extraído porque `useAggregateShell` hace fetching → test de render sería pesado/tautológico.
- [x] 5.2 (GREEN) `resolveSupplierDocumentView` (fichero `.view.ts`) + wiring en el detalle dentro de `#region customizations`: `computed(() => resolveSupplierDocumentView(shell.initial()))` + `<section hlmCard>` con número, estado y `<a hlmBtn target=_blank rel=noopener>` gateado por `fileUrl`. Test 4/4 verde; bundle compila. Narrow de `file` (scalar JSON) con interface local, sin double cast.
- [x] 5.3 (REFACTOR) Prettier + re-run: 4/4 verde, sin cambio de comportamiento.
- [x] 5.4 i18n en es.json y en.json: `SupplierDocument` corregido ("Documento origen"/"Source document"), `OpenDocument` y `NoSupplierDocumentLinked` añadidos. Labels número/estado reutilizan `supplier-document.DocumentNumber`/`.Status` (verificado que existen).

## 6. Verificación funcional

- [x] 6.1 Migración drizzle-kit `20260710072059_bpp-supplier-document-invoice-unique` (DROP INDEX + CREATE UNIQUE INDEX). Snapshot saneado: revertida la contaminación de `iam_tag` identity (drift ajeno), verificado por re-generate que solo re-emite iam_tag (no mi índice). Boot backend aplicó la migración (`DrizzleMigrationsRunner: up to date`), índice pasó PLAIN→UNIQUE en BD. Comportamiento verificado en transacción+rollback: 2º doc a la misma factura → `duplicate key value violates unique constraint`; 2 docs con FK NULL conviven sin colisión.
- [x] 6.2 Smoke UI del detalle: VERIFICADO en `/business-partner-portal/purchase-invoice-header/edit/<id>` (PINV-SMOKE-001). La tarjeta "Documento origen" renderiza número (`SDOC-SMOKE-000042`), estado (`LINKED`) y el botón "Abrir documento" con `href` correcto al `file.url` del storage (target=_blank, rel=noopener). Confirma end-to-end el eager-load del review [1]: la relación viajó del resolver a la vista. Screenshot en scratchpad. Nota: exposición `supplierDocument.file` es la misma sesión admin autenticada, sin superficie nueva.

## 7. Gate de calidad (Medium — contexto FRESCO, no el implementador)

- [x] 7.1 `/code-review` high (multi-agente, 16 agentes) sobre el diff. 4 hallazgos supervivientes + 5 refutados. Corregidos: [CRÍTICO] el detail resolver no hacía eager-load de supplierDocument (GraphQL fields no dispara el `with` de Drizzle) → añadido `constraint:{relations}` calcando business-partner + test de regresión del nodo de relaciones (5/5 verde); [LOW] estado vacío "Sin documento asociado" cableado con `@else` (cumple escenario 3 de la spec). Decisiones de alcance en 7.2/7.3.
- [x] 7.4 Re-review focalizado (2ª pasada) sobre el diff incremental post-fixes. 2 hallazgos confirmados en el update guard, ambos corregidos: [CORRECTNESS] el guard reenviaba el `constraint` del cliente a la query de unicidad → un `where` del cliente podía ocultar el conflicto y saltarse el guard; eliminado el param `constraint` del guard (query GLOBAL, `undefined`) + test que lo bloquea; [CLEANUP] gate `payload.purchaseInvoiceHeaderId !== supplierDocument.purchaseInvoiceHeaderId` en el update para evitar SELECT redundante. 4/4 jest verde, tsc 0 errores.
- [x] 7.2 Guard de aplicación (hallazgo [3]): usuario eligió añadirlo ahora. Nuevo `BusinessPartnerPortalSupplierDocumentPurchaseInvoiceLinkService` (shared/services, dos-barrel) con `assertPurchaseInvoiceHeaderNotAlreadyLinked` (no-op si null; where `and`+`ne` para excluir self en update; ConflictException raw). Cableado en los 2 handlers que persisten (create + update-by-id) dentro de #region customizations; registrado como provider en business-partner-portal.module.ts (HR-MODULES-001). Stub `create-...-tenant` dejado intacto (return true inerte; pertenece a add-bpp-supplier-document-flow). TDD 4/4 jest verde (re-verificado). Operadores eq/ne validados contra core-back (no solo mock).
- [x] 7.3 Guard fail-loud en la migración (hallazgo [2]): bloque DO $$ que RAISE EXCEPTION con mensaje accionable si hay duplicados, SIN auto-borrar; verificado E2E (reset→reboot→índice UNIQUE). Precondición de dedup documentada en design (Migration Plan).

## 8. Cierre

- [x] 8.0 Commits por unidad (schema+regen+migración / UI frontend / guard backend / openspec) + PR a main: https://github.com/avvale/aurora-catalyst/pull/12
- [x] 8.1 (post-merge) `/opsx:archive` del change. — PR #12 MERGED a `main` (2026-07-10 17:12 UTC); archive ejecutado.
- [ ] 8.2 (post-archive) `/business-rules:promote` para cristalizar la nueva regla 1:1 documento↔factura (`business-partner-portal/supplier-document`).
