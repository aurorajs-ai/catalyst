# Business Partner Portal

## Purpose

Portal de autoservicio para socios comerciales (clientes y proveedores) que proporciona visibilidad
sobre documentos comerciales sincronizados desde sistemas ERP externos. Permite a los partners
consultar sus facturas de venta y compra, gestionar datos de contacto, direcciones y configuraciones
de pago. Actua como una vista de lectura de datos maestros y transaccionales mantenidos en sistemas
ERP origen (SAP, Oracle, Dynamics, etc.).

**Casos de uso principales:**

- Consulta de facturas emitidas (cuentas por cobrar del partner)
- Consulta de facturas recibidas (cuentas por pagar al partner)
- Gestion de datos de contacto y direcciones
- Configuracion de metodos de cobro/pago
- Trazabilidad bidireccional con sistemas ERP

## Modules

| Module                    | Aggregate                                    | Responsibility                                                                                                                                                                                                                                                                          |
| ------------------------- | --------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `business-partner`        | BusinessPartnerPortalBusinessPartner         | Entidad central de socios comerciales. Datos maestros: identificacion, clasificacion (CUSTOMER/SUPPLIER/VENDOR/AFFILIATE/PARTNER), limite de credito, terminos de pago. Punto de integracion ERP via `externalId`.                                                                    |
| `partner-contact`         | BusinessPartnerPortalPartnerContact          | Personas de contacto asociadas a cada partner. Nombre, cargo, departamento, email, telefono, idioma preferido. Soporta contacto primario por partner. Relacion 1:1 opcional con iam/user para acceso al portal (`isUser`, `userId`).                                                  |
| `partner-address`         | BusinessPartnerPortalPartnerAddress          | **Fase 2 (modulo sin generar)**. Direcciones fisicas de partners. Tipos: BILLING, SHIPPING, OFFICE, WAREHOUSE, HEADQUARTERS, OTHER. Integracion con common/country y divisiones administrativas. Soporte geocodificacion. El YAML ya existe en `cliter/`, pero no esta generado ni conectado a `business-partner` en fase 1 (ver nota debajo del diagrama). |
| `payment-mode`            | BusinessPartnerPortalPaymentMode             | Catalogo maestro de metodos de pago disponibles. Tipos: ELECTRONIC (push), CASH, CHECK, CARD, WIRE, DIRECT_DEBIT (pull, domiciliacion), DIGITAL_WALLET, OTHER. Define requisitos (cuenta, routing) y capacidades (recurrente).                                                        |
| `payment-collection-mode` | BusinessPartnerPortalPaymentCollectionMode   | Configuracion especifica de cobro por partner. Vincula partner con payment-mode y almacena credenciales: numero cuenta, IBAN, SWIFT, titular, banco. Soporte multi-moneda.                                                                                                            |
| `sales-invoice-header`    | BusinessPartnerPortalSalesInvoiceHeader      | Facturas de venta emitidas a clientes. Cabecera con totales, impuestos, descuentos, estado, fechas. Integracion ERP via `externalId` y `externalSystemCode`.                                                                                                                          |
| `sales-invoice-position`  | BusinessPartnerPortalSalesInvoicePosition    | Lineas de detalle de facturas de venta. Producto, cantidad, precio unitario, descuentos, impuestos, subtotales.                                                                                                                                                                        |
| `purchase-invoice-header` | BusinessPartnerPortalPurchaseInvoiceHeader   | Facturas de compra recibidas de proveedores. Incluye numero factura proveedor (`supplierInvoiceNumber`). Integracion ERP via `externalId` y `externalSystemCode`.                                                                                                                     |
| `purchase-invoice-position` | BusinessPartnerPortalPurchaseInvoicePosition | Lineas de detalle de facturas de compra. Incluye categoria de gasto (`expenseCategory`) para clasificacion contable.                                                                                                                                                                 |
| `supplier-document`       | BusinessPartnerPortalSupplierDocument        | Documento RECIBIDO en bruto (PDF/imagen), antes de procesar. Llega por uno de tres canales (`receptionChannel`): EMAIL (buzon de una sociedad, sin identificar), MANUAL (alta a mano en back office, sin identificar) o PORTAL (proveedor autenticado, con supplier y tenant desde el alta). `tenantId`/`businessPartnerId` son opcionales hasta identificar el documento; `legalEntityId` referencia la sociedad receptora. Trackea ciclo completo: recepcion, envio a procesamiento OCR/ERP externo, vinculacion con purchase-invoice-header resultante.                                                         |
| `legal-entity`            | BusinessPartnerPortalLegalEntity             | La "Sociedad" del PRD IAG7: compania de la holding que recibe facturas de proveedor. Tabla de configuracion (sin tenant, sin sincronizacion ERP mas alla del cruce por `externalId`). Codigo de sociedad SAP (`externalId`), buzon de recepcion (`mailboxAddress`) y sus credenciales cifradas (`mailboxCredentials`). El indicador `isConfigurationComplete` (calculado por el backend) marca si `externalId`, `mailboxAddress` y `mailboxCredentials` estan completos; el proceso de ingesta automatica de facturas (tarea futura) omite las sociedades incompletas. Sin SFTP: fuera del alcance de este modulo. `countryId` y `administrativeAreaLevel1/2/3Id` son relaciones many-to-one hacia `common/country` y `common/administrative-area-level-1/2/3`, sin restriccion FK (`avoidConstraint`). |
| `fiscal-position`         | BusinessPartnerPortalFiscalPosition          | Catalogo maestro de posiciones fiscales (sociedad nacional, intracomunitaria, extracomunitaria, inversion del sujeto pasivo, ...): la relacion fiscal entre la empresa y la contraparte de una factura, que decide su tratamiento fiscal. Decide que impuestos son elegibles en una factura. Campos: `code` unico, `name`, `description`, `isActive`. No declara relaciones propias: el many-to-many lo declara `tax.fiscalPositions` a traves del pivot `tax-fiscal-position`. |
| `tax-group`               | BusinessPartnerPortalTaxGroup                | Catalogo maestro de grupos de impuesto: la familia que dice QUE impuesto es un impuesto del catalogo (IVA, recargo de equivalencia, IGIC, IPSI, IRPF, otros), y organiza en secciones el selector de impuestos de una linea de factura. Maestro en vez de texto libre para que un grupo no exista bajo dos grafias distintas. Campos: `code` unico, `name`, `isActive`. Sin relaciones propias: la referencia la declara `tax.taxGroupId`. |
| `tax`                     | BusinessPartnerPortalTax                     | Catalogo maestro de impuestos que la empresa contabiliza en SAP, cada uno mapeado a su codigo de impuesto SAP via `externalId`, y organizado por pais. NO es un registro legal de los tipos impositivos: refleja los codigos de impuesto ya configurados en el SAP de la empresa. `taxGroupId` es many-to-one hacia `business-partner-portal/tax-group` (sin restriccion FK) y dice QUE impuesto es; el nombre del grupo se lee a traves de la relacion y nunca se copia. `category` (enum de 14 valores: STANDARD_VAT, EXEMPT_VAT, INTRA_COMMUNITY, REVERSE_CHARGE, EQUIVALENCE_SURCHARGE, WITHHOLDING, RENTAL_WITHHOLDING, PASS_THROUGH, EXPORT, EU_CONSUMER_VAT, IMPORT_CUSTOMS, IMPORT_SERVICES, IMPORT_PENDING_CUSTOMS, AGRICULTURE) dice COMO funciona; `scope` (enum PURCHASES/SALES, obligatorio, indice btree) dice en que lado del negocio aplica: exactamente uno por impuesto, como en SAP (campo MWART de T007A). `countryId` es many-to-one hacia `common/country` (sin restriccion FK). `fiscalPositions` es many-to-many hacia `business-partner-portal/fiscal-position` a traves del pivot `tax-fiscal-position`.  |

> Nota de nomenclatura: los modulos de factura se llaman `*-header`/`*-position` en el esquema actual
> (`purchase-invoice-header.aurora.yaml`, `sales-invoice-position.aurora.yaml`, etc.), no
> `sales-invoice`/`sales-invoice-line` como en versiones previas de esta doc. Corregido en toda la
> fusion contra `cliter/business-partner-portal/*.aurora.yaml`.

## Entity Relationships

```
                        BUSINESS PARTNER (Centro)
                                   |
     +------------+----------------+------------------+-------------+
     |            |                |                  |             |
     v            v                v                  v             v
+---------+ +-----------+  +---------------+  +-------------+ +----------+
|CONTACTS | | ADDRESSES |  | COLLECTION    |  |  SUPPLIER   | | INVOICES |
|  (1:N)  | |   (1:N)   |  |    MODES      |  |  DOCUMENTS  | |  (1:N)   |
+---------+ +-----------+  |    (1:N)      |  |    (1:N)    | +----+-----+
                  |        +-------+-------+  +------+------+      |
            +-----+-----+          |                 |             |
            v           v          v                 |     +-------+-------+
       +--------+  +--------+ +----------+           |     |               |
       |Country |  |AdmArea | | PAYMENT  |           |     v               v
       |(common)|  |(common)| |   MODE   |           | +--------+    +---------+
       +--------+  +--------+ |(Catalog) |           | | SALES  |    |PURCHASE |
                              +----------+           | |INVOICE |    | INVOICE |
                                                     | +---+----+    +----+----+
                                                     |     |              |
                                                     |     v              v
                                                     | +--------+   +---------+
                                                     | | LINES  |   |  LINES  |
                                                     | +--------+   +---------+
                                                     |              ^
                                                     |              |
                                                     +--------------+
                                                       (links to)

  SUPPLIER DOCUMENT FLOW (raw received document; SAP VIM Integration)

  +----------+    +----------+    +---------+    +----------+    +----------+
  | EMAIL /  |    | RAW      |    | SAP VIM |    | WEBHOOK  |    | PURCHASE |
  | MANUAL / |--->| RECEIVED |--->|   OCR   |--->| CALLBACK |--->| INVOICE  |
  | PORTAL   |    | DOCUMENT |    +---------+    +----------+    +----------+
  +----------+    +----------+                                        |
       |          (only PORTAL knows                                  |
       |           supplier/tenant                                    |
       |           at this point)                                     |
       +------------------------ Views --------------------------------+
```

> **Nota fase 1/fase 2 (addresses)**: el bloque `ADDRESSES (1:N)` de este diagrama representa el
> diseño de dominio completo, pero **no esta activo todavia**. El modulo `partner-address` no esta
> generado: su YAML existe en `cliter/` con su FK `businessPartnerId`, pero `business-partner` no
> declara el campo `addresses` y no hay codigo generado. Los modulos de `common` de los que depende
> (country y administrative areas 1/2/3) ya estan generados; generar `partner-address` y restaurar
> `addresses` es el trabajo de fase 2.

## Key Business Rules

### Partner Management

- **Unicidad de codigo**: Cada partner tiene un `code` unico que no puede cambiar una vez asignado
- **Integracion ERP**: Campo `externalId` permite vincular con ID del partner en sistema origen
- **Contacto primario**: Solo un contacto por partner puede tener `isPrimary=true`
- **Direccion primaria**: Solo una direccion por partner puede tener `isPrimary=true` (regla de
  dominio del modulo `partner-address`, **fase 2**, sin generar; no aplicable todavia en el codigo
  generado)
- **Soft delete**: Todos los registros usan `deletedAt` para preservar historial

### Portal Access (Partner Contacts)

- **Acceso al portal**: Contactos con `isUser=true` pueden autenticarse en el portal
- **Relacion 1:1**: Cada contacto puede tener maximo un usuario (`userId` unique)
- **Consistencia**: Si `isUser=true`, debe existir `userId`; si `isUser=false`, `userId` debe ser
  NULL
- **Operaciones permitidas**: Usuarios de contacto pueden subir documentos, ver facturas, gestionar
  datos del partner
- **Roles por tipo de partner**: Proveedores pueden subir documentos via el portal
  (supplier-document, canal PORTAL; el agregado tambien recibe documentos por EMAIL/MANUAL
  sin proveedor identificado), clientes pueden ver facturas de venta

### Collection Modes

- **Metodo primario**: Solo un payment-collection-mode por partner puede ser `isPrimary=true`
- **Validacion condicional**: Si `paymentMode.isAccountNumberRequired=true`, el `accountNumber` es
  requerido
- **Validacion routing**: Si `paymentMode.isRoutingInfoRequired=true`, el `routingNumber` o
  `swiftCode` es requerido
- **Datos bancarios internacionales**: Campos `iban` (34 chars, ISO 13616) y `swiftCode` (11 chars,
  ISO 9362)

### Invoice Workflow

#### Sales Invoice States

| Estado           | Descripcion            | Transiciones Permitidas                  |
| ---------------- | ---------------------- | ---------------------------------------- |
| `DRAFT`          | Borrador, no enviada   | SENT, CANCELLED                          |
| `SENT`           | Emitida al cliente     | PAID, PARTIALLY_PAID, OVERDUE, CANCELLED |
| `PAID`           | Pagada completamente   | REFUNDED                                 |
| `PARTIALLY_PAID` | Pago parcial recibido  | PAID, OVERDUE                            |
| `OVERDUE`        | Vencida sin pago total | PAID, PARTIALLY_PAID, CANCELLED          |
| `CANCELLED`      | Anulada                | - (terminal)                             |
| `REFUNDED`       | Reembolsada            | - (terminal)                             |

#### Purchase Invoice States

| Estado           | Descripcion                    | Transiciones Permitidas         |
| ---------------- | ------------------------------ | ------------------------------- |
| `DRAFT`          | En preparacion                 | RECEIVED, CANCELLED             |
| `RECEIVED`       | Recibida, pendiente aprobacion | APPROVED, CANCELLED             |
| `APPROVED`       | Aprobada para pago             | PAID, PARTIALLY_PAID            |
| `PAID`           | Pagada completamente           | REFUNDED                        |
| `PARTIALLY_PAID` | Pago parcial realizado         | PAID, OVERDUE                   |
| `OVERDUE`        | Vencida sin pago total         | PAID, PARTIALLY_PAID, CANCELLED |
| `CANCELLED`      | Anulada/rechazada              | - (terminal)                    |
| `REFUNDED`       | Reembolsada por proveedor      | - (terminal)                    |

### Invoice Calculations

- `subtotal` = SUM(lines.subtotal)
- `taxAmount` = SUM(lines.taxAmount)
- `discountAmount` = SUM(lines.discountAmount) + invoice-level discounts
- `totalAmount` = subtotal + taxAmount - discountAmount
- `outstandingBalance` = totalAmount - paidAmount
- Estado `PAID` cuando `paidAmount >= totalAmount`
- Estado `PARTIALLY_PAID` cuando `0 < paidAmount < totalAmount`

### Line Item Calculations

- `subtotal` = quantity \* unitPrice
- `discountAmount` = subtotal \* (discountPercent / 100)
- `netSubtotal` = subtotal - discountAmount
- `taxAmount` = netSubtotal \* (taxPercent / 100)
- `lineTotal` = netSubtotal + taxAmount

### Supplier Document Workflow (SAP VIM en el diseño original)

#### Document States

| Estado                | Descripcion                                                       | Transiciones Permitidas             |
| ---------------------- | ------------------------------------------------------------------ | ------------------------------------- |
| `PENDING_UPLOAD`       | Subida iniciada, archivo no recibido                                | UPLOADED, ERROR                       |
| `UPLOADED`             | Archivo recibido y almacenado                                       | VALIDATED, ERROR, REJECTED            |
| `VALIDATED`            | Documento validado manualmente por un operario, listo para envio    | SENT_FOR_PROCESSING, ERROR, REJECTED  |
| `SENT_FOR_PROCESSING`  | Documento transmitido al sistema externo de procesamiento           | PROCESSING, ERROR                     |
| `PROCESSING`           | Sistema externo procesando activamente (OCR, extraccion de datos)   | PROCESSED, ERROR, REJECTED            |
| `PROCESSED`            | Procesamiento completo, datos disponibles                          | LINKED, ERROR                         |
| `LINKED`               | Purchase invoice creada y vinculada                                 | - (terminal exitoso)                  |
| `ERROR`                | Procesamiento fallido (reintentable)                                | SENT_FOR_PROCESSING (retry)           |
| `REJECTED`             | Documento rechazado (no reintentable)                               | - (terminal fallido)                  |

> Enum verificado contra `supplier-document.aurora.yaml` (fuente de verdad, campo `status`). Ni
> `VALIDATING` (usado en una version anterior de esta doc) ni `SENT_TO_SAP` (usado en el legacy)
> existen en el codigo actual: el estado intermedio real es `VALIDATED` (validacion manual por un
> operario) y el envio a procesamiento es `SENT_FOR_PROCESSING`.

#### Flujo de Integracion con Sistema Externo (SAP VIM en el diseño original)

```
0. RECEPCION (uno de tres canales, receptionChannel)
   - EMAIL: extraido del buzon de una sociedad (legalEntityId) por el job de
     ingesta. Sin supplier ni tenant conocidos todavia.
   - MANUAL: dado de alta a mano en el back office. Tampoco conoce supplier
     ni tenant en el alta.
   - PORTAL: subido por un proveedor autenticado. Unico canal que aporta
     businessPartnerId y tenantId desde la creacion; legalEntityId queda
     null hasta identificar la sociedad receptora por el NIF del cliente.
   - Los documentos EMAIL/MANUAL se vinculan a un supplier/tenant mas tarde,
     por un flujo de identificacion posterior (fuera del alcance actual).

1. UPLOAD
   - Genera documentNumber unico
   - Almacena en storage (S3/Azure/local)
   - Calcula fileHash para detectar duplicados
   - Nota: la validacion de formato/tamaño/antivirus es ASPIRACIONAL, no implementada
     todavia (ver "Future Considerations")

2. ENVIO A PROCESAMIENTO
   - Sistema transmite documento al sistema externo (OCR/ERP; SAP VIM en el diseño original)
   - Registra externalCompanyCode destino
   - Actualiza sentForProcessingAt timestamp

3. PROCESAMIENTO EXTERNO (OCR)
   - El sistema externo ejecuta OCR sobre documento
   - Extrae: numero factura, fecha, lineas, importes, impuestos
   - Calcula ocrConfidenceScore
   - Almacena resultado en ocrData (jsonb) — la extraccion ORIGINAL, de
     escritura unica (BR-BPP-SUPPLIER-DOCUMENT-005): una segunda escritura
     que difiera del valor ya persistido se rechaza

4. WEBHOOK CALLBACK
   - El sistema externo notifica completion via webhook
   - Sistema recibe externalDocumentId
   - Actualiza externalProcessingStatus
   - Registra processedAt timestamp

5. CREACION PURCHASE INVOICE
   - Sistema consulta datos procesados en el sistema externo
   - Crea purchase-invoice-header con datos OCR
   - Crea purchase-invoice-position(s)
   - Vincula supplier-document via purchaseInvoiceHeaderId
   - Actualiza status a LINKED, registra linkedAt

6. VISTA PROVEEDOR
   - Proveedor ve documentos subidos con estado
   - Puede navegar a purchase-invoice-header vinculada
   - Ve relacion documento-enviado ↔ factura-registrada
```

#### Validaciones de Upload (Aspiracional — NO implementado)

> Estas validaciones describen el diseño de dominio previsto, pero **no estan implementadas en el
> codigo actual**. La logica de upload/validate/reject/recover sobre `supplier-document` esta fuera
> del alcance de la generacion base (solo se generan scaffolds sin logica); se implementara en un
> follow-up dedicado al flujo documental. Detalle completo en "Future Considerations".

#### Reintentos

- `retryCount` maximo: 3 intentos automaticos
- `lastRetryAt` controla backoff exponencial
- Errores transitorios (timeout, red) son reintentables
- Errores de validacion (formato invalido) no son reintentables

## ERP Integration Design

### External ID Pattern

Todos los modulos principales incluyen campos para trazabilidad ERP:

```yaml
# En business-partner, sales-invoice-header, purchase-invoice-header:
- name: externalId
  type: varchar
  maxLength: 64
  nullable: true
  index: index
  # ID del documento/registro en el ERP origen

- name: externalSystemCode # Solo en invoices
  type: varchar
  maxLength: 16
  nullable: true
  # Codigo del sistema/empresa origen (multi-ERP)
```

### Mapeo de Estados ERP

| ERP Tipico           | Sales Invoice Portal | Purchase Invoice Portal |
| -------------------- | -------------------- | ----------------------- |
| Draft/Parked         | DRAFT                | DRAFT                   |
| Posted/Released      | SENT                 | RECEIVED                |
| Approved             | -                    | APPROVED                |
| Cleared/Paid         | PAID                 | PAID                    |
| Partial Payment      | PARTIALLY_PAID       | PARTIALLY_PAID          |
| Overdue (calculated) | OVERDUE              | OVERDUE                 |
| Cancelled/Reversed   | CANCELLED            | CANCELLED               |
| Credit Memo Applied  | REFUNDED             | REFUNDED                |

### Standalone vs Integrated Mode

- Campos `externalId` y `externalSystemCode` son `nullable: true`
- Portal funciona standalone sin integracion ERP
- Integracion es opcional y aditiva

## Dependencies

### Uses (imports from)

- **iam/user**: Credenciales de portal para contactos (avoidConstraint: true)
- **common/country**: Pais de la direccion legal de `legal-entity` y pais del impuesto de `tax` (avoidConstraint: true).
- **common/administrative-area-level-1**: Estados/provincias de la direccion legal de `legal-entity` (avoidConstraint: true).
- **common/administrative-area-level-2**: Condados/distritos, mismo modulo y misma relacion.
- **common/administrative-area-level-3**: Municipios/localidades, mismo modulo y misma relacion.

> Las cuatro dependencias hacia `common/*` (`country` y `administrativeAreaLevel1/2/3`) estan activas
> en `legal-entity`; `country` tambien esta activa en `tax`. `partner-address` sigue en **fase 2**, sin generar.

### Used by (potential consumers)

- Sistemas ERP externos (via API sync)
- Modulos de reporting/analytics
- Notificaciones y comunicaciones

## Technical Notes

### Aggregate Roots

- `BusinessPartnerPortalBusinessPartner` - Root principal
- `BusinessPartnerPortalPaymentMode` - Catalogo independiente
- `BusinessPartnerPortalSalesInvoiceHeader` - Documento de venta
- `BusinessPartnerPortalPurchaseInvoiceHeader` - Documento de compra
- `BusinessPartnerPortalSupplierDocument` - Documento RECIBIDO en bruto (canales EMAIL/MANUAL/PORTAL)
- `BusinessPartnerPortalLegalEntity` - Sociedad de la holding (configuracion)

### Indices Importantes

| Modulo                    | Campo                 | Tipo   | Proposito                  |
| ------------------------- | --------------------- | ------ | -------------------------- |
| business-partner          | code                  | unique | Busqueda por codigo        |
| business-partner          | externalId            | index  | Sync ERP                   |
| business-partner          | name                  | index  | Busqueda por nombre        |
| partner-contact           | userId                | unique | Relacion 1:1 con iam/user  |
| partner-contact           | email                 | index  | Busqueda por email         |
| partner-contact           | lastName              | index  | Busqueda por apellido      |
| sales-invoice-header      | invoiceNumber         | unique | Identificacion legal       |
| sales-invoice-header      | externalId            | index  | Sync ERP                   |
| sales-invoice-header      | status                | index  | Filtros por estado         |
| purchase-invoice-header   | invoiceNumber         | unique | Identificacion interna     |
| purchase-invoice-header   | supplierInvoiceNumber | index  | Referencia proveedor       |
| purchase-invoice-header   | externalId            | index  | Sync ERP                   |
| supplier-document         | documentNumber        | unique | Referencia documento       |
| supplier-document         | status                | index  | Filtros por estado         |
| supplier-document         | externalDocumentId    | index  | Callback sistema externo (OCR/ERP) |
| supplier-document         | fileHash              | index  | Deteccion duplicados       |
| supplier-document         | errorCode             | index  | Analisis errores           |
| legal-entity              | code                  | unique | Clave de negocio del portal |
| legal-entity              | externalId            | index  | Codigo de sociedad SAP     |
| legal-entity              | name                  | index  | Busqueda por nombre        |
| legal-entity              | tin                   | index  | Busqueda por NIF/CIF       |

> Corregido `sapDocumentId` → `externalDocumentId`: el campo real en `supplier-document.aurora.yaml`
> usa nomenclatura generica multi-ERP, no especifica de SAP.

### Excluded Operations

Todos los modulos excluyen operaciones avanzadas para mantener simplicidad:

- `count`, `createBatch`, `delete`, `getRaw`, `max`, `min`, `sum`, `updateAndIncrement`, `upsert`
- `update` tambien excluido en todos los modulos salvo `partner-contact`

### Security

- OAuth habilitado en todos los modulos (`hasOAuth: true`)
- Auditing habilitado (`hasAuditing: true`)
- Sin multi-tenancy (`hasTenant: false`)

### Varchar Lengths (Byte-Optimized)

| Longitud | Uso en este contexto                  |
| -------- | ------------------------------------- |
| 11       | swiftCode (ISO 9362)                  |
| 16       | externalSystemCode                    |
| 34       | iban (ISO 13616)                      |
| 64       | codes, externalId, phone, postalCode  |
| 128      | names, email, labels, expenseCategory |
| 255      | addressLine1, addressLine2            |
| 510      | description (lineas factura)          |
| 1022     | website                               |

### Decimal Precision

| Campo          | Precision   | Uso                          |
| -------------- | ----------- | ---------------------------- |
| Money amounts  | [12, 2]     | Importes monetarios estandar |
| Tax/Discount % | [5, 2]      | Porcentajes (0.00 - 100.00)  |
| Quantity       | [10, 4]     | Cantidades con fracciones    |
| Coordinates    | [16/17, 14] | Lat/Lng alta precision       |

## API Patterns (Expected)

### GraphQL Resolvers

```graphql
# Queries esperadas
businessPartner(id: ID!): BusinessPartner
businessPartners(query: QueryStatement): [BusinessPartner]
salesInvoiceHeader(id: ID!): SalesInvoiceHeader
salesInvoiceHeaders(query: QueryStatement): [SalesInvoiceHeader]
purchaseInvoiceHeader(id: ID!): PurchaseInvoiceHeader
purchaseInvoiceHeaders(query: QueryStatement): [PurchaseInvoiceHeader]
supplierDocument(id: ID!): SupplierDocument
supplierDocuments(query: QueryStatement): [SupplierDocument]

# Mutations esperadas
createBusinessPartner(payload: BusinessPartnerInput!): BusinessPartner
updateBusinessPartner(payload: BusinessPartnerUpdateInput!): BusinessPartner
deleteBusinessPartner(id: ID!): BusinessPartner

# Supplier Document mutations
createSupplierDocument(payload: SupplierDocumentInput!): SupplierDocument
retrySupplierDocument(id: ID!): SupplierDocument  # Reintentar procesamiento
```

> Nombres de query/mutation alineados con `moduleName`/`aggregateName` reales
> (`sales-invoice-header`, `purchase-invoice-header`). `additionalApis` concretas (upload-files,
> reject, validate, recover, variantes tenant) estan declaradas en `supplier-document.aurora.yaml`;
> esta seccion sigue siendo "Expected" porque la logica de negocio detras de esos endpoints es un
> follow-up pendiente.

### Webhook Endpoints (SAP VIM Callback)

```
POST /business-partner-portal/webhooks/sap-vim/processing-complete
     Body: { externalDocumentId, status, ocrData, errorCode?, errorMessage? }
     Response: 200 OK | 400 Bad Request | 404 Not Found
```

> Este webhook es aspiracional: no hay ningun `additionalApi` de tipo webhook declarado hoy en
> `supplier-document.aurora.yaml`. El nombre de campo se corrigio a `externalDocumentId` (el campo
> real del esquema); el path `sap-vim/` se conserva porque describe el diseño original, aunque el
> esquema ya es generico multi-ERP.

### REST Endpoints (Expected)

```
GET    /business-partner-portal/business-partners
GET    /business-partner-portal/business-partners/:id
POST   /business-partner-portal/business-partners
PUT    /business-partner-portal/business-partners/:id
DELETE /business-partner-portal/business-partners/:id

GET    /business-partner-portal/sales-invoice-headers
GET    /business-partner-portal/sales-invoice-headers/:id

GET    /business-partner-portal/supplier-documents
GET    /business-partner-portal/supplier-documents/:id
POST   /business-partner-portal/supplier-documents           # Initiate upload
POST   /business-partner-portal/supplier-documents/:id/retry # Retry processing
GET    /business-partner-portal/supplier-documents/:id/download # Get signed URL
```

## Future Considerations

1. **Pagos**: Modulo de payment-transaction para registrar pagos individuales
2. **Notificaciones**: Alertas de vencimiento, recordatorios de pago, notificacion de procesamiento
   del sistema externo
3. **Reporting**: Aging reports, balance statements, metricas de procesamiento OCR
4. **Multi-currency**: Exchange rates y conversion automatica
5. **Approval workflows**: Flujos de aprobacion para purchase invoices
6. **Document versioning**: Multiples versiones de un mismo documento si se rechaza y reenvía
7. **Validaciones de upload de `supplier-document`** (aspiracional, NO implementado en el codigo
   actual — solo existen los campos de esquema que las soportarian, `file`, `fileHash`; la logica de
   validacion vive en el follow-up del flujo documental):
   - **Formato**: Solo PDF, JPEG, PNG, TIFF permitidos
   - **Tamaño**: Maximo 50 MB por archivo
   - **Antivirus**: Escaneo del archivo subido antes de aceptarlo
   - **Duplicados**: Hash SHA-256 (`fileHash`) para detectar documentos identicos
   - **Proveedor**: Restringir el alta a partners de tipo SUPPLIER/VENDOR
8. **`partner-address` (fase 2)**: generar el modulo, restaurar la relacion `addresses` en
   `business-partner.aurora.yaml`; sus dependencias de `common` (country + administrative areas
   1/2/3) ya estan generadas
9. **Webhook SAP VIM / callback de sistema externo**: declarar el `additionalApi` de tipo webhook
   para recibir la notificacion de fin de procesamiento (hoy no existe en el esquema)
