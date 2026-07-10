## Context

En el BC `business-partner-portal`, un `supplier-document` referencia a la
`purchase-invoice-header` que se genera a partir de él mediante la FK
`purchaseInvoiceHeaderId` (`many-to-one`, `avoidConstraint: true`, índice **no
único** hoy). La factura no tiene ninguna navegación de vuelta al documento, de
modo que su GraphQL, sus columnas y su detalle no exponen el documento origen.

Verificado en exploración: (1) el `file.url` del documento se puebla en la subida
(local: URL pública; Azure: URL de blob saneada), (2) el storage NO expone lectura
/descarga (solo `uploadFiles`/`deleteFile`), (3) el drift histórico del codegen con
`one-to-one` está **corregido**, (4) la ruta viva del frontend es `domains/`.

## Goals / Non-Goals

**Goals:**

- Desde el detalle de una factura de compra, ver el documento origen (número,
  estado) y abrir su fichero.
- Forzar la cardinalidad 1:1 documento↔factura a nivel de base de datos.
- Cero migración de columnas y cero cambios en el port de storage.

**Non-Goals:**

- Pipeline OCR y creación automática de factura desde el documento.
- Ampliar el port de storage con lectura/descarga.
- URLs firmadas (SAS) para contenedores Azure privados.
- Editar/gestionar el documento desde la factura (solo lectura + abrir).

## Decisions

### D1 — Navegación `one-to-one` en la factura, SIN mover la FK

La FK ya vive en el documento y está poblada. Se añade en la factura un campo
`supplierDocument` de `type: relationship` / `relationship.type: one-to-one`
(navegación pura, sin columna FK), con `aggregateName` + `modulePath` +
`avoidConstraint: true`, **SIN `field` ni `key`**.

> **Corrección durante apply (patrón canónico verificado en o-auth
> access-token/refresh-token)**: en un `one-to-one`, el lado DUEÑO de la FK lleva
> `field` + `key`; el lado INVERSO (navegación) NO los lleva. Declarar `field` en
> el inverso hace que el generador lo trate como dueño e intente crear una columna
> → crash `DRIZZLE_COLUMNS[property.type] is not a function`. Además, el lado dueño
> (`supplier-document.purchaseInvoiceHeaderId`) se cambia de `many-to-one` a
> `one-to-one` para que el inverso en `relations.ts` sea `r.one` (no `r.many`).

- **Alternativa descartada — `one-to-many`**: modelaría "varios documentos por
  factura"; devuelve array y contradice el 1:1 que pide el usuario.
- **Alternativa descartada — mover la FK a la factura** (`supplierDocumentId`):
  exigiría backfill de datos existentes y dejaría al documento sin su navegación
  actual. Coste y riesgo innecesarios: la FK donde está ya resuelve la lectura.

### D2 — 1:1 estricto por índice único sobre la FK existente

`supplier-document.purchaseInvoiceHeaderId` pasa de `index: index` a
`index: unique`. Es la forma honesta de garantizar el 1:1 (impide dos documentos
apuntando a la misma factura). Declara el invariante de dominio nuevo (ver
`## Business rules affected` del proposal). **Precondición**: no puede haber
duplicados históricos, o la creación del índice único fallará al boot.

### D3 — Selección GraphQL de la factura

El `fields` de `purchase-invoice-header.graphql.ts` selecciona
`supplierDocument { documentNumber status file }`. `file` es `jsonb` (escalar),
no una relación: se selecciona plano, sin subcampos. La regeneración debe
expandir la relación correctamente (drift corregido); se audita el diff.

### D4 — UI de solo lectura, reutilizando `file.url`

En `purchase-invoice-header-detail.component.ts` (generado, editable) se añade,
dentro de `#region customizations`, una sección "Documento origen":
`documentNumber` + `status` + botón "Abrir documento" que abre `file.url` en
pestaña nueva. Si `supplierDocument` es `null` (nullable), se muestra "Sin
documento asociado". No se crea fetcher ni método de storage: `file.url` ya
viaja en la respuesta GraphQL.

### D5 — Secuencia para no perder el custom en la regeneración (HR-CODEGEN-001)

Orden obligatorio: **(1)** editar los YAML, **(2)** `catalyst generate`, **(3)**
añadir la UI custom + i18n. La UI custom se aplica DESPUÉS de la última
regeneración, dentro de `#region customizations`; `.origin` reconcilia en
futuras regeneraciones. No se crea módulo sombra (HR-CODEGEN-001 COMPLY,
HR-MODES-001 COMPLY solution mode).

### D6 — Estrategia de test

El grueso del change es esquema + código generado por CLI (exento de TDD:
artefacto que la próxima `catalyst generate` reescribe). La única parte
hand-written es la sección de UI, presentacional, cuya lógica se reduce a un
guard de nulidad (`supplierDocument` nullable) y a construir el enlace a
`file.url`. Donde esa lógica tenga ramas verificables se cubre con test de
componente; runner frontend: `pnpm --filter aurora-front test` (acotado al
componente). El invariante 1:1 se garantiza por constraint de BD, no por lógica
de app, y se verifica por boot + comprobación del índice único.

## Risks / Trade-offs

- **Duplicados históricos rompen el índice único** → Mitigación: query previa
  `GROUP BY purchase_invoice_header_id HAVING count(*) > 1` (excluyendo `null` y
  soft-deleted); si hay duplicados, resolver antes de aplicar. Es un gate de la
  fase apply, no un supuesto.
- **La regeneración pisa la UI custom** → Mitigación: secuencia D5 (custom al
  final, dentro de `#region customizations`).
- **Azure contenedor privado**: `file.url` saneado sin SAS puede no abrir →
  Mitigación: fuera de alcance; limitación preexistente de la capa de storage.
  En local/público funciona.
- **El diff de regeneración del `one-to-one` sorprende** (aunque verificado
  corregido) → Mitigación: auditar el `fields`/columnas generados tras el
  generate; si reaparece el drift, aplicar el fix documentado en
  `#region customizations`.

## Migration Plan

> **Corrección durante apply — el índice único NO lo crea el boot-sync.** El
> `.env` tiene `DATABASE_SYNCHRONIZE_ALTER = false`: el sync crea lo que no existe
> pero NO altera un índice preexistente (el plain `bpp_sup_doc_pur_inv_hdr_id` ya
> existía). El mecanismo correcto de este proyecto para DDL de esquema es
> **drizzle-kit** (`generate` → el hook runtime `DrizzleMigrationsRunner` aplica
> las migraciones al arrancar), como documenta `backend/drizzle.config.ts`. Se
> genera una migración `DROP INDEX` + `CREATE UNIQUE INDEX`.

1. Verificar ausencia de duplicados en `supplier_document.purchase_invoice_header_id`.
2. Editar los dos `*.aurora.yaml` (relación + índice único + limpieza de
   `excludedFiles` muertos).
3. `catalyst generate` (back supplier-document + back/front purchase-invoice-header);
   auditar y reconciliar `.origin` quirúrgicamente (aceptar solo lo aditivo del
   cambio; rechazar seeder y drift de otros módulos).
4. `pnpm back:graphql:types` + `pnpm front:graphql:types`.
5. `drizzle-kit generate` para la migración del índice único. **Sanear el
   snapshot**: `generate` diffea el schema entero y arrastra drift acumulado
   ajeno (p. ej. `iam_tag` identity); revertir en el snapshot toda entrada que no
   sea el índice, para no "tragarse" migraciones pendientes de otros módulos.
6. Añadir UI custom + i18n en `#region customizations`.
7. Boot backend → `DrizzleMigrationsRunner` aplica la migración; verificar índice
   UNIQUE y comportamiento (rechazo de duplicado, NULLs conviven).
8. **Rollback**: revertir los YAML y regenerar; borrar la carpeta de migración
   drizzle y `DROP INDEX` / recrear plain si ya se aplicó.

## Open Questions

- Ninguna que bloquee la implementación. El comportamiento con Azure privado se
  documenta como limitación conocida, no como pregunta abierta.
