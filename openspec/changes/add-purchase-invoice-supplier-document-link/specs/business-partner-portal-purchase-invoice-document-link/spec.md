# business-partner-portal-purchase-invoice-document-link Specification

## Purpose

Navegación inversa 1:1 desde una `purchase-invoice-header` (factura de compra)
hacia el `supplier-document` que la originó, y la visualización/apertura de ese
documento y su fichero desde el detalle de la factura. La FK sigue viviendo en el
documento; la factura solo añade navegación de lectura. El pipeline OCR y la
creación automática de factura quedan fuera de alcance.

## ADDED Requirements

### Requirement: Navegación factura → documento origen

El sistema SHALL exponer en la `purchase-invoice-header` una navegación
`supplierDocument` de cardinalidad 1:1 que resuelve el `supplier-document` cuya FK
`purchaseInvoiceHeaderId` apunta a esa factura, sin declarar ninguna columna FK en
la factura.

#### Scenario: Factura con documento enlazado
- **WHEN** se consulta una factura de compra cuya FK entrante existe en un `supplier-document`
- **THEN** la respuesta incluye `supplierDocument` con `documentNumber`, `status` y `file`

#### Scenario: Factura sin documento
- **WHEN** se consulta una factura de compra a la que ningún `supplier-document` apunta
- **THEN** `supplierDocument` es `null`

### Requirement: Cardinalidad 1:1 forzada por índice único

El sistema SHALL garantizar que como máximo un `supplier-document` referencie una
misma `purchase-invoice-header`, mediante un índice único sobre
`supplier-document.purchaseInvoiceHeaderId`. Declara el invariante de dominio 1:1
documento↔factura.

#### Scenario: Segundo documento hacia la misma factura
- **WHEN** se intenta persistir un `supplier-document` con un `purchaseInvoiceHeaderId` ya usado por otro documento activo
- **THEN** la operación falla por violación del índice único

#### Scenario: Documentos sin factura no colisionan
- **WHEN** existen varios `supplier-document` con `purchaseInvoiceHeaderId` a `null`
- **THEN** el índice único no los considera en conflicto

### Requirement: Visualización del documento origen en el detalle de la factura

El sistema SHALL mostrar en el detalle de la factura de compra una sección
"Documento origen" con el `documentNumber` y el `status` del documento enlazado
cuando exista.

#### Scenario: Detalle con documento
- **WHEN** el usuario abre el detalle de una factura con documento enlazado
- **THEN** ve el número y el estado del documento origen

#### Scenario: Detalle sin documento
- **WHEN** el usuario abre el detalle de una factura sin documento enlazado
- **THEN** ve un texto de estado vacío ("Sin documento asociado") y ningún botón de apertura

### Requirement: Apertura del fichero del documento

El sistema SHALL ofrecer, cuando el documento enlazado tenga un `file.url`, una
acción "Abrir documento" que abre ese fichero; no se añade ningún método de
lectura/descarga al port de storage (se reutiliza el `file.url` ya persistido).

#### Scenario: Documento con fichero abrible
- **WHEN** el usuario pulsa "Abrir documento" y el documento tiene `file.url`
- **THEN** el fichero se abre en una pestaña nueva usando esa URL

#### Scenario: Documento sin fichero
- **WHEN** el documento enlazado no tiene `file.url`
- **THEN** la acción "Abrir documento" no se ofrece
