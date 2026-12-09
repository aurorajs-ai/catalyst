## Why

Hoy la relación entre un `supplier-document` (documento subido por el proveedor)
y la `purchase-invoice-header` (factura de compra) que se genera a partir de él
es **de sentido único**: la FK `purchaseInvoiceHeaderId` vive en el documento, así
que desde el documento se navega a la factura, pero **desde la factura no hay forma
de ver el documento original**. Funcionalmente, quien revisa una factura de compra
necesita poder ver y abrir el documento que la originó (número, estado y el fichero
escaneado). Este change añade la navegación inversa y fuerza la cardinalidad 1:1.

## What Changes

- **Esquema — navegación inversa en la factura**: se añade en
  `blueprint/business-partner-portal/purchase-invoice-header.aurora.yaml` un campo
  `supplierDocument` de `type: relationship` / `relationship.type: one-to-one`
  (navegación pura, SIN FK — la FK sigue viviendo solo en el documento), con
  `key: purchaseInvoiceHeaderId`, `field: purchaseInvoiceHeader`,
  `avoidConstraint: true`. Sigue la regla de Aurora: el lado "uno" solo declara
  navegación, el lado "muchos" mantiene la FK.
- **Esquema — 1:1 estricto**: en
  `blueprint/business-partner-portal/supplier-document.aurora.yaml` el índice de
  `purchaseInvoiceHeaderId` pasa de `index: index` a `index: unique` (impide que
  dos documentos apunten a la misma factura). Antes de aplicar se comprueba que no
  existan duplicados históricos, o el índice único fallaría al crearse.
- **Regeneración** de ambos stacks para el módulo `purchase-invoice-header`
  (`catalyst generate`), que expande la nueva relación en el GraphQL, columnas y
  resolvers. El drift histórico del codegen con `one-to-one` está verificado como
  **ya corregido** (caso `o-auth/access-token.refreshToken`), por lo que no se
  prevén retoques manuales por ese motivo; se auditará el diff igualmente.
- **Frontend — sección "Documento origen"** en el detalle de la factura
  (`purchase-invoice-header-detail.component.ts`, generado y editable): muestra
  `documentNumber` + `status` del documento enlazado y un botón "Abrir documento"
  que abre el fichero vía `file.url` (poblado por el storage al subir). El
  `fields` del GraphQL de la factura selecciona
  `supplierDocument { documentNumber status file }`.
- **i18n**: claves nuevas para las etiquetas ("Documento origen", "Abrir
  documento", "Sin documento asociado").
- **Limpieza menor** (oportunista, mismo fichero): se eliminan de
  `supplier-document.aurora.yaml` las entradas muertas de `excludedFiles` que
  referencian la ruta legacy inexistente `frontend/src/app/modules/...` (drift).

### Fuera de alcance (explícito)

- El **pipeline OCR** (`SENT_FOR_PROCESSING → … → LINKED` y la creación automática
  de la factura desde el documento) — es producto nuevo, su propio change.
- Ampliar el **port de storage** con lectura/descarga: se reutiliza el `file.url`
  ya persistido; NO se añade método al port.
- **URLs firmadas para Azure privado**: si el contenedor Azure es privado, el
  `file.url` saneado (sin token SAS) puede no abrir. Es una limitación
  preexistente de la capa de storage, ajena a este change.

## Capabilities

### New Capabilities

- `business-partner-portal-purchase-invoice-document-link`: la navegación inversa
  factura → documento origen (relación 1:1) y la visualización/apertura del
  documento y su fichero desde el detalle de la factura de compra.

### Modified Capabilities

<!-- Ninguna capability existente cambia sus requisitos: purchase-invoice-header
     y supplier-document son módulos CRUD generados sin spec de comportamiento
     previa que este change modifique. -->

## Business rules affected

- `BR-BPP-SUPPLIER-DOCUMENT-001` — **mantiene**. Gobierna la transición de
  validación (`UPLOADED → VALIDATED`); ortogonal a este change, que solo añade
  relación y unicidad de FK. No se toca su lógica.
- `BR-BPP-SUPPLIER-DOCUMENT-002` — **mantiene**. Gobierna la recuperación
  (`REJECTED → UPLOADED`); igualmente ortogonal. No se toca su lógica.

### Nuevas

- en `business-partner-portal/supplier-document` — Un `supplier-document` se
  enlaza con como máximo una `purchase-invoice-header`, y una factura de compra
  proviene de como máximo un documento (cardinalidad 1:1, forzada por índice único
  sobre `purchaseInvoiceHeaderId`).

## Harness rules applicable

- `HR-CODEGEN-001` — **COMPLY**. Se editan los ficheros generados directamente
  (detalle de factura) dentro de `#region customizations`; `.origin` reconcilia en
  la siguiente regeneración. No se crea ningún módulo sombra.
- `HR-MODES-001` — **COMPLY**. Solution mode: editar los generados es el camino
  correcto; no se propone cambio al CLI.
- `HR-ACL-001` — **COMPLY**. La selección GraphQL consume el tipo canónico del
  agregado (`@api/graphql`); no hay double cast `as unknown as`.
- `HR-BARRELS-001` / `HR-BARRELS-002` — **COMPLY**. Los imports siguen la
  convención de barrels; la regeneración gestiona los barrels del módulo.
- `HR-FLOWS-001` — **COMPLY** (no aplica): este change no introduce ningún
  protocol-flow hand-written; es una relación de agregado estándar.

Ninguna regla de severidad `blocking` resulta violada → sin halt.

## Impact

- **Esquema (source of truth)**: `blueprint/business-partner-portal/purchase-invoice-header.aurora.yaml`,
  `blueprint/business-partner-portal/supplier-document.aurora.yaml`.
- **Backend (regenerado)**: `backend/src/@api/business-partner-portal/purchase-invoice-header/**`
  (graphql, resolvers, dto), `backend/src/@app/business-partner-portal/business-partner-portal.relations.ts`
  (nueva relación `supplierDocument`), schema Drizzle de `supplier-document`
  (índice único).
- **Frontend (regenerado + custom)**: módulo
  `frontend/src/app/domains/admin/apps/business-partner-portal/purchase-invoice-header/**`
  (graphql `fields`, columnas, detalle con la sección "Documento origen"), i18n.
- **Datos**: ninguna migración de columnas; se añade una restricción de unicidad
  sobre datos existentes (requiere verificación previa de no-duplicados).
- **Dependencias**: reutiliza `file.url` del storage; sin cambios en el port de
  `@bridges/storage-account`.
