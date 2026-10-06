# Business Partner Portal

## Purpose

Portal de autoservicio para socios comerciales (clientes y proveedores) que proporciona visibilidad
sobre documentos comerciales sincronizados desde sistemas ERP externos. Permite a los partners
consultar sus facturas de compra, gestionar datos de contacto, direcciones y configuraciones
de pago. Actua como una vista de lectura de datos maestros y transaccionales mantenidos en sistemas
ERP origen (SAP, Oracle, Dynamics, etc.).

**Casos de uso principales:**

- Consulta de facturas recibidas (cuentas por pagar al partner)
- Gestion de datos de contacto y direcciones
- Configuracion de formas de pago (para cobrar y para pagar al partner)
- Trazabilidad bidireccional con sistemas ERP

## Modules

| Module                    | Aggregate                                    | Responsibility                                                                                                                                                                                                                                                                          |
| ------------------------- | --------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `business-partner`        | BusinessPartnerPortalBusinessPartner         | Entidad central de socios comerciales. Datos maestros: identificacion, clasificacion (CUSTOMER/SUPPLIER/VENDOR/AFFILIATE/PARTNER), limite de credito, terminos de pago. Punto de integracion ERP via `externalId`.                                                                    |
| `partner-contact`         | BusinessPartnerPortalPartnerContact          | Personas de contacto asociadas a cada partner. Nombre, cargo, departamento, email, telefono, idioma preferido. Soporta contacto primario por partner. Relacion 1:1 opcional con iam/user para acceso al portal (`isUser`, `userId`).                                                  |
| `partner-address`         | BusinessPartnerPortalPartnerAddress          | **Fase 2 (modulo sin generar)**. Direcciones fisicas de partners. Tipos: BILLING, SHIPPING, OFFICE, WAREHOUSE, HEADQUARTERS, OTHER. Integracion con common/country y divisiones administrativas. Soporte geocodificacion. El YAML ya existe en `cliter/`, pero no esta generado ni conectado a `business-partner` en fase 1 (ver nota debajo del diagrama). |
| `payment-method`          | BusinessPartnerPortalPaymentMethod           | Catalogo maestro de formas de pago disponibles. Tipos: ELECTRONIC (push), CASH, CHECK, CARD, WIRE, DIRECT_DEBIT (pull, domiciliacion), DIGITAL_WALLET, OTHER. Direccion (`direction`, obligatoria, sin valor por defecto): INCOMING (forma usada para cobrar a los partners) u OUTGOING (forma usada para pagar a los partners). Define requisitos (cuenta, routing) y capacidades (recurrente). |
| `partner-payment-method`  | BusinessPartnerPortalPartnerPaymentMethod    | Formas de pago de cada partner, usadas tanto para cobrarle como para pagarle. Vincula partner con payment-method y almacena credenciales: numero cuenta, IBAN, SWIFT, titular, banco. Soporte multi-moneda. |
| `purchase-invoice-header` | BusinessPartnerPortalPurchaseInvoiceHeader   | Facturas de compra recibidas de proveedores. Incluye numero factura proveedor (`supplierInvoiceNumber`), sociedad receptora (`legalEntityId`), posicion fiscal (`fiscalPositionId`, de `fiscal/position`), forma de pago impresa en la factura (`paymentMethodLabel`, NULL cuando la factura no muestra forma de pago o la extraccion no la detecta) y su entrada del catalogo (`paymentMethodId`, solo formas OUTGOING, NULL si el texto no coincide), fecha de registro (`registrationDate`) y una copia congelada de los datos fiscales del proveedor y de la sociedad tal como constan en la factura (`supplier*`, `legalEntityLegalName`, `legalEntityTin`). `externalId` guarda el identificador de acuse que devuelve SAP cuando el portal envia la factura por la API de BTP (NULL hasta el envio). Importes en la moneda leida de la factura (`currencyCode`, sin valor por defecto), sin conversion de moneda. El estado actual (`stateId`) lo gobierna la maquina de estados (ver *Purchase Invoice Lifecycle*). `meta` (jsonb) es el plan B para campos no estandar: nada lo lee ni lo escribe mientras los campos personalizados sean el camino activo.                                                                                                                     |
| `purchase-invoice-position` | BusinessPartnerPortalPurchaseInvoicePosition | Lineas de detalle de facturas de compra. Incluye categoria de gasto (`expenseCategory`) para clasificacion contable, sus impuestos como registros hijos (`taxes`, `purchase-invoice-position-tax`) y `meta` (jsonb), almacen de reserva para atributos no estandar de cada cliente que el core nunca lee ni escribe. |
| `purchase-invoice-position-tax` | BusinessPartnerPortalPurchaseInvoicePositionTax | Impuestos de una linea de factura de compra, tal como constan en la factura en papel (IVA, retencion, suplido...). La factura es un documento historico: cada registro conserva el texto (`label`), el porcentaje (`percentage`) y el importe (`amount`) impresos, aunque no coincidan con el catalogo. `taxId` es una FK nullable, sin restriccion (`avoidConstraint`), a `fiscal/tax`: NULL cuando el impuesto leido no coincide con el catalogo (todavia) y un revisor puede asignarlo despues sin tocar los datos leidos. Un suplido es un impuesto cuya entrada del catalogo tiene categoria `PASS_THROUGH`; la linea no tiene bandera propia. |
| `supplier-document`       | BusinessPartnerPortalSupplierDocument        | Documento RECIBIDO en bruto (PDF/imagen), antes de procesar. Llega por uno de tres canales (`receptionChannel`): EMAIL (buzon de una sociedad, sin identificar), MANUAL (alta a mano en back office, sin identificar) o PORTAL (proveedor autenticado, con supplier y tenant desde el alta). `tenantId`/`businessPartnerId` son opcionales hasta identificar el documento; `legalEntityId` referencia la sociedad receptora. Trackea ciclo completo: recepcion, envio a procesamiento OCR/ERP externo, vinculacion con purchase-invoice-header resultante.                                                         |
| `legal-entity`            | BusinessPartnerPortalLegalEntity             | La "Sociedad" del PRD IAG7: compania de la holding que recibe facturas de proveedor. Tabla de configuracion (sin tenant, sin sincronizacion ERP mas alla del cruce por `externalId`). Codigo de sociedad SAP (`externalId`), buzon de recepcion (`mailboxAddress`) y sus credenciales cifradas (`mailboxCredentials`). El indicador `isConfigurationComplete` (calculado por el backend) marca si `externalId`, `mailboxAddress` y `mailboxCredentials` estan completos; el proceso de ingesta automatica de facturas (tarea futura) omite las sociedades incompletas. Sin SFTP: fuera del alcance de este modulo. `countryId` y `administrativeAreaLevel1/2/3Id` son relaciones many-to-one hacia `common/country` y `common/administrative-area-level-1/2/3`, sin restriccion FK (`avoidConstraint`). |

> Nota de nomenclatura: los modulos de factura se llaman `*-header`/`*-position` en el esquema actual
> (`purchase-invoice-header.aurora.yaml`, `purchase-invoice-position.aurora.yaml`), no
> `purchase-invoice`/`purchase-invoice-line` como en versiones previas de esta doc. Corregido en toda la
> fusion contra `cliter/business-partner-portal/*.aurora.yaml`.

## Entity Relationships

```
                        BUSINESS PARTNER (Centro)
                                   |
     +------------+----------------+------------------+-------------+
     |            |                |                  |             |
     v            v                v                  v             v
+---------+ +-----------+  +---------------+  +-------------+ +----------+
|CONTACTS | | ADDRESSES |  | PARTNER PAY.  |  |  SUPPLIER   | | INVOICES |
|  (1:N)  | |   (1:N)   |  |   METHODS     |  |  DOCUMENTS  | |  (1:N)   |
+---------+ +-----------+  |    (1:N)      |  |    (1:N)    | +----+-----+
                  |        +-------+-------+  +------+------+      |
            +-----+-----+          |                 |             v
            v           v          v                 |         +---------+
       +--------+  +--------+ +----------+           |         |PURCHASE |
       |Country |  |AdmArea | | PAYMENT  |           |         | INVOICE |
       |(common)|  |(common)| |  METHOD  |           |         +----+----+
       +--------+  +--------+ |(Catalog) |           |              |
                              +----------+           |              v
                                                     |          +---------+
                                                     |          |  LINES  |
                                                     |          +---------+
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
  sin proveedor identificado)

### Partner Payment Methods

- **Metodo primario**: Solo un partner-payment-method por partner puede ser `isPrimary=true`
- **Validacion condicional**: Si `paymentMethod.isAccountNumberRequired=true`, el `accountNumber` es
  requerido
- **Validacion routing**: Si `paymentMethod.isRoutingInfoRequired=true`, el `routingNumber` o
  `swiftCode` es requerido
- **Datos bancarios internacionales**: Campos `iban` (34 chars, ISO 13616) y `swiftCode` (11 chars,
  ISO 9362)

### Invoice Workflow

#### Purchase Invoice Lifecycle

El ciclo de vida de la cabecera (`purchase-invoice-header`) lo gobierna la maquina de estados
configurable del BC `automation` (PRD IAG7 F9 y seccion 3). `stateId` es `readOnly`: ninguna creacion
ni edicion generica lo escribe. Una factura nueva entra por el puerto `enter` en el estado inicial
(`Recibida`) y cada cambio posterior pasa por la operacion `transition`, que valida la arista contra
el estado almacenado y deja una fila de historial en la misma transaccion.

Las **categorias** son el vocabulario fijo sobre el que razona el codigo; los **estados** y sus
transiciones son datos que el cliente edita sin despliegue. Categorias: `ENTRY`, `REVIEW`,
`WAITING`, `READY_TO_SEND`, `SENT`, `ERROR`, `ARCHIVED`.

| Estado (codigo)                            | Categoria       | Notas                                                         |
| ------------------------------------------ | --------------- | ------------------------------------------------------------- |
| Recibida (`RECEIVED`)                      | `ENTRY`         | Inicial, minimo no eliminable                                 |
| Extraida (`EXTRACTED`)                     | `ENTRY`         |                                                               |
| En revision (`IN_REVIEW`)                  | `REVIEW`        | Emite el aviso `INVOICE_IN_REVIEW`                            |
| Bloqueada - sin proveedor (`BLOCKED_WITHOUT_SUPPLIER`) | `REVIEW` | Tiene su propio aviso (`BLOCKED_WITHOUT_SUPPLIER`)    |
| Duplicada (`DUPLICATE`)                    | `REVIEW`        | Tiene su propio aviso (`DUPLICATE_INVOICE`)                   |
| Retenida (`HELD`)                          | `WAITING`       | Sale por vencimiento (automatica) o liberacion manual         |
| Lista para envio (`READY_TO_SEND`)         | `READY_TO_SEND` | Minimo no eliminable                                          |
| Pendiente de aprobacion (`PENDING_APPROVAL`) | `WAITING`     | Reservado: ninguna transicion entra ni sale                   |
| Enviada a SAP (`SENT_TO_SAP`)              | `SENT`          | Minimo no eliminable                                          |
| Error de envio (`SEND_ERROR`)              | `ERROR`         | Minimo no eliminable; reintento manual o automatico           |
| Archivada (`ARCHIVED`)                     | `ARCHIVED`      | Minimo no eliminable; estado final                            |

- El registro de arranque (`BusinessPartnerPortalPurchaseInvoiceHeaderStateMachineRegistration`)
  asegura la maquina, las categorias y el conjunto minimo en cada arranque y siembra una sola vez
  el resto de estados y transiciones; despues pertenecen al cliente.
- Ninguna transicion se siembra con roles: una transicion manual no la puede ejecutar nadie hasta
  que un administrador le asigne roles. Las automaticas ignoran los roles.
- `Pendiente de aprobacion` existe pero nada lo activa: es el punto de gate previo al envio a SAP
  que usara el evolutivo de aprobacion.
- Una factura cuyo estado actual pertenece a la categoria `SENT` o `ARCHIVED` rechaza la edicion
  (`update` por id) con el error `business-partner-portal.error.purchaseInvoiceNotEditable`.
- Al entrar en un estado de categoria `REVIEW` se emite el aviso `INVOICE_IN_REVIEW` a los contactos
  de la sociedad, salvo que el estado tenga aviso propio (`BLOCKED_WITHOUT_SUPPLIER`, `DUPLICATE`) o
  la factura no tenga sociedad (`legalEntityId` nulo). El aviso se envia despues de confirmar la
  transaccion del cambio de estado.
- El listado muestra el nombre y el color del estado y filtra por estado y por categoria.

#### Purchase Invoice Extraction

De cada `supplier-document` que el job de extraccion clasifica como `INVOICE` o `DOUBTFUL` nace una
factura (BR-BPP-SUPPLIER-DOCUMENT-012): una sola transaccion escribe el resultado del documento, la
cabecera, sus lineas con los impuestos leidos, el desglose de impuestos y el vinculo 1:1
(`purchaseInvoiceHeaderId`). Un documento `NOT_INVOICE` no genera factura.

- La factura copia lo que el OCR leyo y nada mas. `businessPartnerId`, `invoiceDate` y `currencyCode`
  son nullable porque el OCR puede no leerlos: el proveedor se resuelve despues por `supplierTin`, y
  una fecha o moneda ausente se completa en revision. `fiscalPositionId`, `paymentMethodId` y los
  datos `supplier*` que el OCR no devuelve quedan a `NULL`; ningun impuesto se casa con el catalogo.
- `invoiceNumber` (numero interno, `readOnly`) lo genera un trigger `BEFORE INSERT` sobre una
  secuencia, con formato `YYYY/NNNNNN` y reinicio anual (BR-BPP-PURCHASE-INVOICE-HEADER-001).
- La factura nace en `RECEIVED`. Tras confirmar la transaccion se emite y se espera el evento
  `businessPartnerPortal.purchaseInvoiceHeader.extracted` (se invoca a todos los oyentes y se espera con
  `Promise.allSettled`); las extensiones de cliente lo escuchan con el decorador
  `BusinessPartnerPortalOnPurchaseInvoiceExtracted` (`suppressErrors: false`) para completar
  campos no estandar. Despues la factura pasa a `EXTRACTED` y, si el documento era `DOUBTFUL` o un
  oyente fallo, a `IN_REVIEW`; el fallo de un oyente se escribe en la traza
  (`EXTRACTION_HANDLER_ERROR`) (BR-BPP-PURCHASE-INVOICE-HEADER-002).

### Invoice Calculations

- `subtotal` = SUM(lines.subtotal)
- `taxAmount` = tax total of the invoice, stored on the header; the taxes of each line live in its `purchase-invoice-position-tax` records
- `discountAmount` = SUM(lines.discountAmount) + invoice-level discounts
- `totalAmount` = subtotal + taxAmount - discountAmount
- `outstandingBalance` = totalAmount - paidAmount

### Line Item Calculations

- `subtotal` = quantity \* unitPrice
- `discountAmount` = subtotal \* (discountPercent / 100)
- `netSubtotal` = subtotal - discountAmount
- The taxes of a line are child records (`purchase-invoice-position-tax`), several per line, each with the
  label, percentage and amount as printed on the invoice; the line itself has no tax fields.
- A pass-through expense (suplido) is a line tax whose catalog entry (`fiscal/tax`) has category
  `PASS_THROUGH`: its amount is outside the taxable base and adds to the total.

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
# En business-partner y legal-entity: identificador del registro en el ERP
- name: externalId
  type: varchar
  maxLength: 64
  nullable: true
  index: index

# En purchase-invoice-header, externalId tiene otro sentido: el identificador de acuse
# que devuelve SAP al recibir la factura por la API de BTP (NULL hasta el envio).
```

Hay un unico SAP para toda la holding, por lo que no existe un codigo de sistema origen.

### Standalone vs Integrated Mode

- El campo `externalId` es `nullable: true`
- Portal funciona standalone sin integracion ERP
- Integracion es opcional y aditiva

## Dependencies

### Uses (imports from)

- **iam/user**: Credenciales de portal para contactos (avoidConstraint: true)
- **fiscal/position**: Posicion fiscal de compras por defecto de `business-partner` (`purchasesFiscalPositionId`) y posicion fiscal de cada `purchase-invoice-header` (`fiscalPositionId`, editable por factura), ambas con `avoidConstraint: true`.
- **fiscal/tax**: Impuesto del catalogo asignado a cada impuesto leido de una linea de factura (`purchase-invoice-position-tax.taxId`, nullable, `avoidConstraint: true`).
- **common/country**: Pais de la direccion legal de `legal-entity` (avoidConstraint: true).
- **common/administrative-area-level-1**: Estados/provincias de la direccion legal de `legal-entity` (avoidConstraint: true).
- **common/administrative-area-level-2**: Condados/distritos, mismo modulo y misma relacion.
- **common/administrative-area-level-3**: Municipios/localidades, mismo modulo y misma relacion.

> Las cuatro dependencias hacia `common/*` (`country` y `administrativeAreaLevel1/2/3`) estan activas
> en `legal-entity`. `partner-address` sigue en **fase 2**, sin generar.

### Planned (not yet declared)

- **fiscal/tax**: T-127 anadira una referencia nullable a `fiscal/tax` desde el desglose de impuestos de la factura. Todavia no esta declarada en `cliter/business-partner-portal/*.aurora.yaml`.

### Used by (potential consumers)

- Sistemas ERP externos (via API sync)
- Modulos de reporting/analytics
- Notificaciones y comunicaciones

## Technical Notes

### Aggregate Roots

- `BusinessPartnerPortalBusinessPartner` - Root principal
- `BusinessPartnerPortalPaymentMethod` - Catalogo independiente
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
| 34       | iban (ISO 13616)                      |
| 64       | codes, externalId, phone, postalCode, tin |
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
> (`purchase-invoice-header`). `additionalApis` concretas (upload-files,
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

GET    /business-partner-portal/supplier-documents
GET    /business-partner-portal/supplier-documents/:id
POST   /business-partner-portal/supplier-documents           # Initiate upload
POST   /business-partner-portal/supplier-documents/:id/retry # Retry processing
GET    /business-partner-portal/supplier-documents/:id/download # Get signed URL
```

## Catálogo por defecto de formas de pago

`BusinessPartnerPortalPaymentMethodCatalogSeeder` siembra el catálogo de `payment-method` al arrancar, **solo si la tabla está vacía**, en una única transacción y con ids fijos (uuidv5).

- **17 filas**: 8 `OUTGOING` (pagos a proveedores) y 9 `INCOMING` (cobros a clientes). Datos en `business-partner-portal-payment-method-catalog-seed.data.ts`, dentro de `backend/src/@app/business-partner-portal/shared/services/`.
- **Sin campo de país, a propósito**: la mayoría de métodos son multipaís. Los locales nombran su país en la `description` (Confirming: España; RiBa: Italia; Multibanco: Portugal).
- **Bizum y MB WAY quedan fuera a propósito**: son métodos de consumidor / P2P y el portal es B2B.
- **Stripe solo `INCOMING`**: es una pasarela de cobro, no un medio con el que se pague a proveedores.
- **Tras la primera siembra la instalación es la dueña de los datos**: una ampliación futura de la lista por defecto no llega a instalaciones que ya tienen filas.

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
