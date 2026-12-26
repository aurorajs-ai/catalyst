# Business Partner Portal

## Purpose

Portal de proveedores. Recibe las facturas de compra que los proveedores envian a cada sociedad
(por buzon de correo, por alta manual en el back office o por subida del propio proveedor), las lee
con extraccion automatica en dos pasos con agentes de IA (el paso 1 lee y clasifica el documento;
el paso 2 revisa la duda de una factura dudosa y lee los campos del perfil), las identifica contra
los maestros de proveedores y sociedades, las somete a controles y a una tabla de reglas de negocio, las
deja a revision de una persona cuando hace falta y las envia al ERP de la instalacion y al archivo de la
sociedad. Los proveedores y las sociedades se mantienen en el portal; el ERP origen (SAP S/4) alimenta el
maestro de proveedores por proyeccion (ver *SAP Supplier Projection*).

**Casos de uso principales:**

- Ingesta de facturas por buzon de sociedad, alta manual y subida del proveedor
- Extraccion en dos pasos, identificacion de proveedor y sociedad, controles y revision humana
- Envio al ERP y archivado de las facturas confirmadas, con trazabilidad de cada paso
- Gestion de datos de contacto, direcciones y formas de pago de los proveedores
- Perfiles de extraccion (global, por sociedad y por proveedor) sobre un diccionario de campos

## Modules

| Module                    | Aggregate                                    | Responsibility                                                                                                                                                                                                                                                                          |
| ------------------------- | --------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `business-partner`        | BusinessPartnerPortalBusinessPartner         | Entidad central de socios comerciales. Su identidad (`code`, `name`, `isActive`) vive en el `IamTenant` hijo (`tenantId`); aqui estan la clasificacion (`type`, array), el `tin`, el email, el telefono, la posicion fiscal de compras (`purchasesFiscalPositionId`) y las sociedades a las que esta asignado (`legalEntities`, many-to-many por el pivote `business-partner-legal-entity`, obligatorio). Punto de integracion ERP via `externalId`. `tinKeys` (calculado por el sistema) guarda las claves de comparacion del `tin`. Sus contactos, direcciones y perfil de extraccion se editan en su detalle. |
| `partner-contact`         | BusinessPartnerPortalPartnerContact          | Personas de contacto asociadas a cada partner (`hasTenant: true`). Nombre, cargo, departamento, email, telefono, movil, contacto principal (`isPrincipal`) y acceso al portal (`isUser`, `accountId` hacia `iam/account`). |
| `partner-address`         | BusinessPartnerPortalPartnerAddress          | Direcciones fisicas de partners. Tipos: BILLING, SHIPPING, OFFICE, WAREHOUSE, HEADQUARTERS, OTHER. La direccion de facturacion del partner es la direccion de tipo `BILLING`. Integracion con common/country y divisiones administrativas. Soporte geocodificacion. `externalId` guarda el id de la direccion en SAP (NULL cuando se crea a mano). Se crean y editan desde el detalle de `business-partner` (relacion `addresses`, grid embebido como `partner-contact`). |
| `payment-method`          | BusinessPartnerPortalPaymentMethod           | Catalogo maestro de formas de pago disponibles. Tipos: ELECTRONIC (push), CASH, CHECK, CARD, WIRE, DIRECT_DEBIT (pull, domiciliacion), DIGITAL_WALLET, OTHER. Direccion (`direction`, obligatoria, sin valor por defecto): INCOMING (forma usada para cobrar a los partners) u OUTGOING (forma usada para pagar a los partners). Define requisitos (cuenta, routing) y capacidades (recurrente). |
| `partner-payment-method`  | BusinessPartnerPortalPartnerPaymentMethod    | Formas de pago de cada partner. Vincula partner con payment-method y almacena credenciales: titular, banco y los cuatro datos bancarios `accountNumber`, `routingNumber`, `iban` y `swiftCode`, que son `type: encrypted` (se guardan cifrados, ninguna lectura de la API los devuelve, no se pueden filtrar ni ordenar y el formulario los trata como solo escritura; ver BR-BPP-PARTNER-PAYMENT-METHOD-001). Soporte multi-moneda. Pantalla propia (no va embebida en el detalle del partner); ningun otro modulo lee estos registros. |
| `purchase-invoice-header` | BusinessPartnerPortalPurchaseInvoiceHeader   | Facturas de compra recibidas de proveedores. Incluye numero factura proveedor (`supplierInvoiceNumber`), sociedad receptora (`legalEntityId`), posicion fiscal (`fiscalPositionId`, de `fiscal/position`), forma de pago impresa en la factura (`paymentMethodLabel`, NULL cuando la factura no muestra forma de pago o la extraccion no la detecta) y su entrada del catalogo (`paymentMethodId`, NULL si el texto no coincide), fecha de registro (`registrationDate`) y una copia congelada de los datos fiscales del proveedor y de la sociedad (`supplier*`, `legalEntityLegalName`, `legalEntityTin`): nacen tal como los leyo la extraccion y, al asignar proveedor o sociedad, el maestro los sustituye, incluida la direccion del proveedor (BR-BPP-PURCHASE-INVOICE-HEADER-063). `externalId` guarda el identificador de acuse que devuelve el adaptador de envio al confirmar el envio (NULL hasta el envio; ver *Purchase Invoice Sending*). Importes en la moneda leida de la factura (`currencyCode`, sin valor por defecto), sin conversion de moneda. El estado actual (`stateId`) lo gobierna la maquina de estados (ver *Purchase Invoice Lifecycle*). `issues` (varchar[], `readOnly`) guarda los motivos por los que esta en ese estado y `stepTwoDiscrepancies` (jsonb, `readOnly`) los campos que el paso 2 leyo distintos del paso 1. `meta` (jsonb) es el plan B para campos no estandar: nada lo lee ni lo escribe mientras los campos personalizados sean el camino activo. `hasManualTaxAmounts` indica si las cuotas del desglose son manuales o automaticas (la extraccion lo pone a `true`, `business-partner-portal-map-invoice-ocr-result-to-purchase-invoice.function.ts:119`). `extractedData` (jsonb, `readOnly`) es la instantanea estructurada de lo que extrajo el pipeline, `{ header, positions[], taxBreakdowns[], extraFields[], doubt, readings[] }` sin ninguna confianza: `doubt` guarda los motivos de duda y la revision del paso 2, y `readings` una entrada por cada lectura de un modelo (BR-BPP-PURCHASE-INVOICE-HEADER-017, -068 y -069); el OCR en bruto sigue en `supplier-document.ocrData`. La pantalla de revision se describe en *Purchase Invoice Review*. |
| `purchase-invoice-position` | BusinessPartnerPortalPurchaseInvoicePosition | Lineas de detalle de facturas de compra. Incluye categoria de gasto (`expenseCategory`) para clasificacion contable, sus impuestos como registros hijos (`taxes`, `purchase-invoice-position-tax`) y `meta` (jsonb), almacen de reserva para atributos no estandar de cada cliente que el core nunca lee ni escribe. Sin endpoints de escritura (el YAML excluye `create`/`update`/`delete` de REST, GraphQL y UI): las escribe el guardado de la revision y la extraccion, por servicios. |
| `purchase-invoice-position-tax` | BusinessPartnerPortalPurchaseInvoicePositionTax | Impuestos de una linea de factura de compra, tal como constan en la factura en papel (IVA, retencion, suplido...): texto (`label`), porcentaje (`percentage`) e importe (`amount`) impresos. `taxId` es una FK nullable, sin restriccion (`avoidConstraint`), a `fiscal/tax`: NULL cuando el impuesto leido no coincide con el catalogo (todavia) y un revisor puede asignarlo despues sin tocar los datos leidos. Un suplido es un impuesto cuya entrada del catalogo tiene categoria `PASS_THROUGH`; la linea no tiene bandera propia. Sin endpoints de escritura, igual que la posicion. |
| `purchase-invoice-tax-breakdown` | BusinessPartnerPortalPurchaseInvoiceTaxBreakdown | Desglose de impuestos de la factura: una fila por impuesto con base y cuota (`taxId` nullable, sin restriccion, a `fiscal/tax`). Sin endpoints de escritura, igual que la posicion. |
| `purchase-invoice-trace` | BusinessPartnerPortalPurchaseInvoiceTrace | Registro de lo que ocurre a cada factura (`eventType`, `detail` jsonb, `accountId` opcional). Sin auditoria (`auditing` block absent). Solo se lee: ninguna decision del flujo lee la traza. |
| `supplier-document` | BusinessPartnerPortalSupplierDocument | Documento RECIBIDO en bruto (PDF/imagen), antes de procesar. Llega por uno de tres canales (`receptionChannel`): EMAIL (buzon de una sociedad, sin identificar), MANUAL (alta a mano en back office, sin identificar) o PORTAL (proveedor autenticado, con supplier y tenant desde el alta). `tenantId`/`businessPartnerId` son opcionales hasta identificar el documento; `legalEntityId` referencia la sociedad receptora. Su ciclo en el codigo: subida o ingesta (`UPLOADED`), extraccion por OCR en el propio portal (`PROCESSING`, luego `DISCARDED` o `ERROR`) y vinculo con la `purchase-invoice-header` resultante (`LINKED`); la validacion, el rechazo y la recuperacion son operaciones manuales del back office (ver *Supplier Document Workflow*). |
| `legal-entity`            | BusinessPartnerPortalLegalEntity             | La "Sociedad": compania de la holding que recibe facturas de proveedor. Tabla de configuracion (sin tenant, sin sincronizacion ERP mas alla del cruce por `externalId`). Codigo de sociedad del ERP (`externalId`), tolerancias de los controles fiscales (`rowAmountTolerance`, `totalAmountTolerance`, `sendWithUnmatchedTaxes`, `sendWithAmbiguousTaxes` para filas con dos o mas candidatos del catalogo; sin casar = cero) y la referencia al buzon de recepcion (`mailboxId`, FK unica hacia el catalogo `tools/mailbox`; la sociedad no guarda proveedor, direccion ni credenciales de correo; ver *Ingesta de buzones*). La pantalla de detalle prueba la conexion del buzon vinculado (`test-mailbox-connection`) y, cuando el adaptador de archivado esta activo, la del archivo (`test-archive-connection`, `get-archiving-status`). Sin SFTP propio: fuera del alcance de este modulo. `countryId` y `administrativeAreaLevel1/2/3Id` son relaciones many-to-one hacia `common/country` y `common/administrative-area-level-1/2/3`, sin restriccion FK (`avoidConstraint`). |
| `legal-entity-contact` | BusinessPartnerPortalLegalEntityContact | Contactos de una sociedad (`name`, `email`, `langId` hacia `common/lang`) y los tipos de aviso a los que estan suscritos (`notificationTypes`: DUPLICATE_INVOICE, BLOCKED_WITHOUT_SUPPLIER, INVOICE_IN_REVIEW, SAP_SEND_ERROR, HOLD_RELEASED, INCOMPLETE_LEGAL_ENTITY_CONFIGURATION, SUPPLIER_TIN_MISMATCH). Sin pantalla propia en el menu: se gestionan en la pestana Contactos del detalle de la sociedad. |
| `extraction-field` | BusinessPartnerPortalExtractionField | Diccionario de extraccion: un registro por campo que la extraccion puede leer, identificado por `(scope, origin, code)`. Los campos de factura (`FIXED`) los siembra el sistema una vez; los campos personalizados (`CUSTOM`) se reconcilian con las definiciones activas de `tools`. `scope`, `code` y `origin` son `createOnly` en el YAML y el YAML excluye `create` y `deleteById`; solo `context` se edita. |
| `extraction-template-field` | BusinessPartnerPortalExtractionTemplateField | Nivel global de los perfiles de extraccion: una fila por campo del diccionario con `isRequired`, `context` propio y `admittedValues`. Sin propietario; se administra desde su propio listado. Ver "Perfiles de extraccion". |
| `legal-entity-extraction-field` | BusinessPartnerPortalLegalEntityExtractionField | Nivel sociedad de los perfiles de extraccion: la configuracion de un campo del diccionario para una sociedad (`legalEntityId`). Se administra desde la cuadricula `extractionFields` del detalle de la sociedad. |
| `partner-extraction-field` | BusinessPartnerPortalPartnerExtractionField | Nivel proveedor de los perfiles de extraccion: la configuracion de un campo del diccionario para un proveedor (`businessPartnerId`). Se administra desde la cuadricula `extractionFields` del detalle del proveedor. |

> Nota de nomenclatura: los modulos de factura se llaman `*-header`/`*-position` en el esquema actual
> (`purchase-invoice-header.module.yaml`, `purchase-invoice-position.module.yaml`), no
> `purchase-invoice`/`purchase-invoice-line` como en versiones previas de esta doc. Corregido en toda la
> fusion contra `blueprint/business-partner-portal/*.module.yaml`.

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

  SUPPLIER DOCUMENT FLOW (raw received document, in-process OCR)

  +----------+    +----------+    +---------+    +----------+    +----------+
  | EMAIL /  |    | RAW      |    | OCR     |    | PURCHASE |    | LINKED   |
  | MANUAL / |--->| RECEIVED |--->| (job)   |--->| INVOICE  |--->| document |
  | PORTAL   |    | DOCUMENT |    +---------+    | (RECEIVED)|   +----------+
  +----------+    +----------+                   +----------+
       |          (only PORTAL knows
       |           supplier/tenant
       |           at this point)
```

> **Nota (addresses)**: el bloque `ADDRESSES (1:N)` de este diagrama esta activo. `business-partner`
> declara la relacion `addresses` (one-to-many hacia `partner-address` por `businessPartnerId`) y el
> detalle del partner la muestra como grid embebido con alta y edicion, igual que `contacts`.
> `partner-address` tiene `hasTenant: false` pero `tenantId` obligatorio: el formulario embebido lo toma
> del `tenantId` del partner padre.

## Business rules and process catalog

Este documento es solo contexto de desarrollador. Las leyes del dominio viven en el catalogo de reglas
(`blueprint/business-partner-portal/business-rules/`, indice `blueprint/business-rules-index.json`) y los
recorridos de usuario entre pantallas en `blueprint/business-partner-portal/processes.yaml`. Donde este
documento describe un comportamiento cubierto por una regla, cita su id y no lo repite.

### Portal Access (Partner Contacts)

- Cuenta de acceso al portal, contacto principal, aprovisionamiento del `IamTenant` del partner y
  sincronizacion del perfil: BR-BPP-001, BR-BPP-002, BR-BPP-003, BR-BPP-004, BR-BPP-005 y BR-BPP-006.
- `partner-contact.accountId` es unico (indice) y apunta a `iam/account`.
- API con alcance de tenant (portal del proveedor): el YAML declara `tenant/*` para `supplier-document`
  (paginate, find-by-id, upload-files; BR-BPP-SUPPLIER-DOCUMENT-011 y -021). Ningun otro modulo declara
  API de tenant. Los endpoints estandar de `partner-address` son de back office y no filtran por tenant.

## Invoice Workflow

### Purchase Invoice Lifecycle

El ciclo de vida de la cabecera (`purchase-invoice-header`) lo gobierna la maquina de estados
configurable del BC `automation` (PRD F9 y seccion 3). `stateId` es `readOnly` en el YAML: ninguna
creacion ni edicion generica lo escribe. Una factura nueva entra por el puerto `enter` en el estado
inicial (`RECEIVED`) y cada cambio posterior pasa por la operacion `transition`, que valida la arista
contra el estado almacenado y deja una fila de historial en la misma transaccion.

Estados, categorias e issues: BR-BPP-PURCHASE-INVOICE-HEADER-051 (10 estados, 7 categorias, 15 issues) y
BR-BPP-PURCHASE-INVOICE-HEADER-052 (quien pone y quien quita cada issue). Los codigos de issue y de
estado son constantes tipadas en `purchase-invoice-header/shared/services/`
(`business-partner-portal-purchase-invoice-header-issue.types.ts` y
`business-partner-portal-purchase-invoice-header-state-machine.registration.ts`). Los **estados** y sus
transiciones son datos que el cliente edita sin despliegue; las **categorias** (`ENTRY`, `REVIEW`,
`WAITING`, `READY_TO_SEND`, `SENT`, `ERROR`, `ARCHIVED`) son el vocabulario fijo sobre el que razona el
codigo.

Cada estado se declara con su nombre en espanol e ingles (`nameI18n`) y el cliente puede editarlo por idioma; la tabla siguiente muestra el nombre en ingles, y las pantallas muestran el del idioma del panel.

| Estado (codigo)         | Categoria       | Notas                                                                                     |
| ----------------------- | --------------- | ----------------------------------------------------------------------------------------- |
| Received (`RECEIVED`)   | `ENTRY`         | Inicial, minimo no eliminable; aqui termina la extraccion (ver *Purchase Invoice Extraction*) |
| Extending (`EXTENDING`) | `ENTRY`         | Corre el paso 2 de extraccion; al entrar se encola su job (ver *Extraction Step 2*)       |
| Extracted (`EXTRACTED`) | `ENTRY`         | Espera al job de procesamiento; al entrar se encola                                       |
| Processing (`PROCESSING`) | `ENTRY`       | Corre todos los controles y, sin issues, la tabla de negocio (ver *Purchase Invoice Identification*) |
| In review (`IN_REVIEW`) | `REVIEW`        | Una persona actua; al entrar avisa por issue                                              |
| Blocked (`BLOCKED`)     | `WAITING`       | Espera el plazo de la retencion                                                           |
| Approved (`APPROVED`)   | `READY_TO_SEND` | Minimo no eliminable; al entrar se encola el envio (ver *Purchase Invoice Sending*)       |
| Sent (`SENT`)           | `SENT`          | Minimo no eliminable                                                                      |
| Archived (`ARCHIVED`)   | `ARCHIVED`      | Minimo no eliminable; estado final                                                        |
| Error (`ERROR`)         | `ERROR`         | Minimo no eliminable; sin salida automatica                                               |

Transiciones de la configuracion inicial (`...state-machine.registration.ts:145-175`, ninguna con roles):

- Automaticas: `RECEIVED` a `EXTENDING`, `EXTRACTED`, `IN_REVIEW` y `ERROR`; `EXTENDING` a `EXTRACTED`,
  `IN_REVIEW` y `ERROR`; `EXTRACTED` a `PROCESSING`; `PROCESSING` a `IN_REVIEW`, `BLOCKED`, `APPROVED` y
  `ERROR`; `IN_REVIEW` a `EXTRACTED` y `EXTENDING` (liberacion por el alta de un proveedor);
  `BLOCKED` a `APPROVED`; `APPROVED` a `SENT` y `ERROR`; `SENT` a `ARCHIVED`.
- Manuales: `IN_REVIEW` a `EXTRACTED` y a `EXTENDING`; `ERROR` a `EXTRACTED` y a `EXTENDING`;
  `BLOCKED` a `APPROVED`.

- El registro de arranque (`BusinessPartnerPortalPurchaseInvoiceHeaderStateMachineRegistration`)
  asegura la maquina, las categorias y el conjunto minimo en cada arranque y siembra una sola vez
  el resto de estados y transiciones; despues pertenecen al cliente.
- Ninguna transicion se siembra con roles (`...registration.ts:11`): una transicion manual no la puede
  ejecutar nadie hasta que un administrador le asigne roles por el pivote de roles de la transicion.
  Las automaticas ignoran los roles.
- **Transicion generica**: es un movimiento literal, no decide nada ni corre controles. Sus rechazos y lo
  que limpia cada entrada manual: BR-BPP-PURCHASE-INVOICE-HEADER-046, -052 y -054.
- **Procesar**: al entrar en `EXTRACTED` se encola el job de procesamiento (id `process-<invoiceId>`,
  BR-BPP-PURCHASE-INVOICE-HEADER-053). Los controles y la tabla de negocio se describen en
  *Purchase Invoice Identification*.
- **Retencion**: BR-BPP-PURCHASE-INVOICE-HEADER-092.
- **Reprocesar** es una sola operacion (mutacion GraphQL y endpoint REST, permiso propio
  `businessPartnerPortal.purchaseInvoiceHeader.reprocess`; BR-BPP-PURCHASE-INVOICE-HEADER-056). No corre
  los controles de `PROCESSING`: eso lo hace el job que encola la entrada en `EXTRACTED`. Reintentar un
  envio fallido es reprocesar la factura entera (BR-BPP-PURCHASE-INVOICE-HEADER-050).
- **Aceptar revision** es una sola operacion (`accept-review`, mutacion GraphQL y endpoint REST, permiso propio
  `businessPartnerPortal.purchaseInvoiceHeader.acceptReview`; BR-BPP-PURCHASE-INVOICE-HEADER-075). Mueve a mano a
  `EXTRACTED` una factura en `IN_REVIEW` con `DOUBTFUL_DOCUMENT`, sin `EXTRACTION_FAILED` y con proveedor asignado;
  cualquier otra recibe 409. Como Reprocesar, no corre controles: los corre el `PROCESSING` que encola la entrada.
  Escribe `isDoubtResolved = true` en el mismo movimiento: con la marca, ninguna vuelta posterior al flujo
  pide la revision de la duda ni pone `DOUBTFUL_DOCUMENT`.
- **Barrido de facturas atascadas**: cron horario del scheduler
  `business-partner-portal-purchase-invoice-timeout.scheduler.ts` (BR-BPP-PURCHASE-INVOICE-HEADER-055).
  Gotcha: una factura que ninguna regla de negocio mueve se queda en `PROCESSING` hasta que el barrido
  la lleva a `ERROR`; con el modo lote del paso 2 activo una espera puede superar el plazo por defecto y
  el operador sube la clave `businessPartnerPortal.processing.timeoutMinutes`, no hay otra via.
- **Edicion**: BR-BPP-PURCHASE-INVOICE-HEADER-057. Error de rechazo:
  `business-partner-portal.error.purchaseInvoiceNotEditable`.
- **Avisos**: los emite `business-partner-portal-purchase-invoice-header-state-entered.service.ts` tras
  confirmar el movimiento (a `IN_REVIEW` y a `ERROR`). Que avisos salen y a quien esta en ese servicio
  (`:41-42`, `:92-107`); los nombres de los tipos de aviso no dependen de los estados.
- El listado muestra el nombre y el color del estado y filtra por estado y por categoria.

### Purchase Invoice Extraction

De cada `supplier-document` que el job de extraccion clasifica como `INVOICE` o `DOUBTFUL` nace una
factura (BR-BPP-SUPPLIER-DOCUMENT-027): una sola transaccion escribe el resultado del documento, la
cabecera, sus lineas con los impuestos leidos, el desglose de impuestos y el vinculo 1:1
(`purchaseInvoiceHeaderId`, BR-BPP-SUPPLIER-DOCUMENT-003). Un documento `NOT_INVOICE` no genera factura.

- La factura copia lo que el OCR leyo y nada mas. `businessPartnerId`, `invoiceDate` y `currencyCode`
  son nullable porque el OCR puede no leerlos: el proveedor se resuelve despues por `supplierTin`, y
  una fecha o moneda ausente se completa en revision. `fiscalPositionId`, `paymentMethodId` y los
  datos `supplier*` que el OCR no devuelve quedan a `NULL`; ningun impuesto se casa con el catalogo.
- **Paso 1 y clasificacion**: el agente `invoice-step-one` lee el documento (PDF o imagen) y lo clasifica, sin
  confianza ni umbrales (BR-BPP-SUPPLIER-DOCUMENT-027): `NOT_INVOICE` solo si responde `isInvoice = false`;
  `DOUBTFUL` solo si salta la comprobacion de duda (el modelo pide revision, falta el numero, la fecha o el
  total, o la diferencia entre base mas cuota y total supera 0,01; la base suma solo las filas `TAX` del resumen
  de impuestos, porque las de retencion y recargo de equivalencia repiten esa base); `INVOICE` en otro caso. El
  proveedor y el modelo son los de la version activa del agente: sin version, sin credencial, con el limite
  mensual agotado o con una negativa del modelo, el job falla con `CONFIG_INVALID` y sin reintentos
  (BR-BPP-SUPPLIER-DOCUMENT-045). No se guarda ninguna confianza (BR-BPP-PURCHASE-INVOICE-HEADER-068):
  `extractedData` lleva los motivos de duda y una entrada por lectura con su agente, la version del agente,
  el id de la ejecucion y el modelo (BR-BPP-PURCHASE-INVOICE-HEADER-069). Las lecturas anteriores a los
  agentes llevan solo el modelo y la version del prompt.
- **Descuento de linea en el paso 2** (BR-BPP-PURCHASE-INVOICE-HEADER-083): la peticion del paso 2 lista cada
  posicion con cantidad, precio unitario, total e impuesto, y una posicion con descuento dice ademas que su
  precio unitario es el anterior al descuento de linea (`unit price 82.24 before a line discount of 15, total
  67.24`, con `(10 %)` si hay porcentaje impreso). Sin descuento la linea se lista como siempre. El prompt de
  sistema explica que precio unitario x cantidad - descuento = total, para que el modelo no corrija una linea
  con descuento. El esquema de la respuesta no cambia.
- **IVA de linea por la naturaleza del cargo** (BR-BPP-SUPPLIER-DOCUMENT-035): cuando las lineas no imprimen
  porcentaje y el resumen imprime una base exenta o excluida (`Escluso art.15`, `Esente`), el prompt del paso 1
  pide el `taxRate` de cada linea segun el cargo: una penalizacion, una cancelacion, una no presentacion o una
  tasa turistica va a la base exenta (`taxRate` nulo) y solo el servicio en si, como el alojamiento, toma el
  porcentaje de la fila gravada.
- **Descuento de una linea** (BR-BPP-SUPPLIER-DOCUMENT-041): cada linea de la lectura lleva `discountAmount` (el
  descuento o la comision impresos en ella) y `discountPercent` (el porcentaje impreso, 0 si no hay), ambos
  numeros no anulables que valen 0 sin descuento. Si la linea imprime un porcentaje, el modelo rellena
  `discountPercent` Y `discountAmount`; cuando la linea no imprime el importe del descuento, lo calcula como lo que
  ese porcentaje quita a la linea (precio unitario x cantidad - importe). `unitPrice` es el precio antes del
  descuento y `amount` el importe neto. El prompt no nombra columnas de proveedor ni lleva cifras de una factura
  real: manda cuadrar una linea (precio x cantidad - descuento
  = importe) para deducir cual es el precio, cual el descuento y cual una base de calculo que no entra en el
  importe. La posicion guarda `unitPrice` y `subtotal` brutos, el descuento y `positionTotal` neto.
- **Descuentos, comisiones globales y anticipos deducidos**: el modelo los lee como una linea mas, con importe negativo, la
  descripcion impresa y su impuesto (BR-BPP-SUPPLIER-DOCUMENT-041, que sustituye a BR-BPP-SUPPLIER-DOCUMENT-041); la cabecera no tiene descuento. Un anticipo,
  un deposito o un pago es linea solo cuando una fila de base impresa del resumen de impuestos ya lo refleja; si no,
  solo reduce el importe a pagar, es informativo y no es una linea (BR-BPP-SUPPLIER-DOCUMENT-038).
- `invoiceNumber` (numero interno, `readOnly`) lo genera un trigger `BEFORE INSERT` sobre una
  secuencia (BR-BPP-PURCHASE-INVOICE-HEADER-001).
- La factura nace en `RECEIVED`. Tras confirmar la transaccion se guardan, por `key`, los valores extraidos
  que casan con una definicion activa de campo personalizado de la cabecera (las de linea las completa un
  oyente de cliente; los nombres que se piden al OCR son las `key` de las definiciones activas de cabecera
  y linea, el nucleo no nombra ninguno), y despues se emite y se espera el evento
  `businessPartnerPortal.purchaseInvoiceHeader.extracted` (se invoca a todos los oyentes y se espera con
  `Promise.allSettled`); las extensiones de cliente lo escuchan con el decorador
  `BusinessPartnerPortalOnPurchaseInvoiceExtracted` (`suppressErrors: false`) para completar campos no
  estandar. El destino de la factura al terminar (`IN_REVIEW`, `EXTENDING` o `EXTRACTED`) lo fija
  BR-BPP-PURCHASE-INVOICE-HEADER-072 (una factura dudosa va siempre a `EXTENDING`, con o sin proveedor); un fallo del guardado de los valores o de un oyente deja la traza
  `EXTRACTION_HANDLER_ERROR` (no es un fallo del OCR, que se queda en el documento: `ERROR`, `OCR_FAILED`).
- La direccion del proveedor que lee el modelo se escribe en
  `supplierAddressLine1/2`, `supplierCity`, `supplierPostalCode`, `supplierProvince` y
  `supplierCountryCode`, cada campo cortado a la longitud de su columna; `supplierCountryCode` se escribe
  solo con exactamente dos letras (en mayusculas). Al asignar un proveedor con una direccion `BILLING`
  activa, la copia desde el maestro sustituye esta direccion entera por la suya (la principal; sin
  principal, la primera por `rowId`), con el pais como ISO alfa-2; sin direccion `BILLING` activa se
  conserva la leida (BR-BPP-PURCHASE-INVOICE-HEADER-063).

### Invoice Agents

Los tres agentes (`invoice-step-one`, `invoice-fields`, `invoice-review`) se declaran en
`blueprint/business-partner-portal/agents/*.agent`, se generan en
`backend/src/@app/business-partner-portal/agents/` y los registra
`BusinessPartnerPortalInvoiceAgentsRegistration`. El contenido (proveedor, modelo, esfuerzo, instrucciones)
lo manda la version activa en la base de datos, que se cambia desde el gestor de agentes de `tools`; el
portal no tiene codigo de ningun proveedor de IA.

- **Valores finales**: al entrar una factura en `APPROVED` (una persona, la tabla de reglas o la liberacion
  de una retencion), y despues de confirmar la transaccion, el portal envia para cada ejecucion de
  `extractedData.readings` los valores aceptados, y las diferencias quedan como correcciones. El envio no
  bloquea ni retrasa el envio al ERP; un fallo solo se registra. Solo viaja lo que coincide con certeza
  (una diferencia tiene que ser obra de una persona):
  - Paso 1: un valor viaja solo si la instantanea sigue diciendo lo que dijo la respuesta
    (`supplier-document.ocrData`), es decir, sin corte, normalizacion, conversion ni sustitucion del paso 2.
    Los totales, el descuento y el importe de linea solo si ademas no han cambiado. Nunca proveedor, cliente,
    condiciones de pago ni campos adicionales. Las lineas y el resumen de impuestos, solo si siguen siendo
    los leidos.
  - Paso 2: se nombra todo campo pedido y solo lleva valor el que la ejecucion escribio y despues cambio. No
    viaja la revision de la duda, ni nada si la factura tiene mas de una lectura de paso 2.
  - Un campo `ENCRYPTED` nunca viaja. Una segunda aprobacion sustituye las diferencias pendientes; si una
    persona ya clasifico alguna, se quedan como estan.
- **Borrado**: borrar un documento de proveedor, solo o con su factura, borra en la misma transaccion el
  contenido de todas las ejecuciones que lo leyeron, tambien las fallidas, sus correcciones y los casos de
  prueba hechos con ellas (BR-BPP-PURCHASE-INVOICE-HEADER-090).
- **Migracion de los modelos**: la migracion `0008_move_portal_models_to_agent_versions` (se activa y se
  ejecuta con `run-scripts` despues del primer arranque) lleva a versiones de los agentes el modelo que una
  instalacion tuviera configurado en las antiguas claves de key-value, y borra esas claves.

### Purchase Invoice Identification

La identificacion asigna proveedor (`businessPartnerId`) y sociedad (`legalEntityId`) por los CIF de la
factura y copia los datos fiscales de los maestros. Se compone de pasos que se llaman uno tras otro y
deciden siempre desde los datos actuales, sin marcas de evaluaciones previas; ningun paso lee la traza de
la factura para decidir. Reglas: BR-BPP-PURCHASE-INVOICE-HEADER-059 (resolver), -063 (copia desde el
maestro), -040 (donde corre y liberacion por el alta de un proveedor), -041 (divergencia del canal PORTAL),
-042 (duplicados), -043 (veredicto), -079 (validacion fiscal), -047 (campos obligatorios), -049 (tabla de
negocio) y -053 (orden en `PROCESSING`).

**Donde corre** (llamadas explicitas; ninguna llama al OCR): al terminar la extraccion en `RECEIVED`
(origen `IDENTIFICATION`), y en cada `PROCESSING` (origen `RE_IDENTIFICATION`). Las tres vueltas al flujo
que pueden cambiar el proveedor (final de la extraccion, liberacion por el alta de un proveedor y
reprocesar) comparten una rutina: identificar, decidir el paso 2 con el proveedor guardado y mover, solo si
la fila bloqueada sigue en el estado esperado, a `EXTENDING` o a `EXTRACTED`. La transicion manual generica
a `EXTRACTED` no la usa.

**`PROCESSING`**: el job (ver *Purchase Invoice Lifecycle*) ejecuta, con los datos actuales y en este
orden: identificacion (resolver y tabla de identificacion de proveedor), comprobacion de campos
obligatorios, veredicto, control de duplicados y validacion fiscal. Corren todos, aunque uno encuentre un
problema.

- **Reglas**: entre el resolver y el veredicto se evalua la tabla de identificacion de proveedor
  (`BusinessPartnerPortalPurchaseInvoiceSupplierIdentificationRulesEngineRegistration`): sin maquina de
  estados, su unica accion es `ASSOCIATE_TO_SUPPLIER` (equivalencia de CIF).
- **Tabla de negocio** (`BusinessPartnerPortalPurchaseInvoiceHeaderRulesEngineRegistration`): acciones y
  limites en BR-BPP-PURCHASE-INVOICE-HEADER-091 y -092. Las dos tablas comparten los campos de factura,
  los del maestro del proveedor y `SUPPLIER_EXISTS` (declarados una vez); la condicion proveedor/sociedad,
  los campos personalizados y los campos `DISCREPANCY_*` (BR-BPP-PURCHASE-INVOICE-HEADER-048) son solo de la
  tabla de negocio. Cada evaluacion y su traza se confirman en una transaccion propia. La regla final
  «`APPROVE` sin condiciones» es configuracion del cliente, no codigo. Gotcha: `APPROVE` declara que un `HOLD` o un
  `REVIEW` recogido en la misma evaluacion lo excluye: no se ejecuta y la traza lo registra como
  excluido (`ACTION_EXCLUDED`), sea cual sea el orden e incluso si el propio `HOLD` falla; no se
  deshace nada de lo anterior.
- **Duplicados**: la operacion `force-duplicate` (permiso propio) fija `isDuplicateForced`
  (BR-BPP-PURCHASE-INVOICE-HEADER-042).

**CIF**: la comparacion por claves es BR-BPP-PURCHASE-INVOICE-HEADER-003. El socio guarda las claves de su
`tin` en `tinKeys` (varchar[], `readOnly`, indice GIN `bpp_business_partner_tin_keys`): los handlers de
crear y actualizar la calculan desde el `tin` resultante y nunca la escribe el cliente. Las sociedades se
comparan en memoria con la misma funcion.

**Asignacion manual**: `update` por id y el guardado de la revision copian los datos del maestro solo si
el id cambia a un valor no nulo (o si el guardado de la revision lo selecciona explicitamente en el
selector, aunque sea el mismo); la copia gana sobre los valores `supplier*`/`legalEntity*` del mismo payload
y se persiste en la misma transaccion que el resto de la actualizacion (BR-BPP-PURCHASE-INVOICE-HEADER-063
y -057). Cada copia escribe una traza `SUPPLIER_DATA_COPIED` o `LEGAL_ENTITY_DATA_COPIED` con origen
(`IDENTIFICATION`, `MANUAL_ASSIGNMENT`, `RE_IDENTIFICATION`), id asignado y valor anterior y nuevo de cada
campo.

### Extraction Step 2

Segunda lectura del documento que corre en `EXTENDING`, antes del procesamiento. Hace una sola ejecucion
de un agente que cubre dos cosas: leer los campos del perfil efectivo de la factura (`invoice-fields`) y, si
la factura es dudosa y nadie ha resuelto la duda, ademas revisarla (`invoice-review`)
(BR-BPP-PURCHASE-INVOICE-HEADER-080). No hay disparador por confianza: no se guarda ninguna. Es un puerto
propio del portal (`BusinessPartnerPortalExtractionStepTwoService`) con dos adaptadores: el de los agentes
(con modo lote opcional) y uno vacio que no responde nada y deja los valores del paso 1. El punto de
composicion `@config/business-partner-portal` cablea el de los agentes, igual que el del paso 1
(`BusinessPartnerPortalInvoiceOcrService`).

- **Cuando hace falta**: se decide al terminar la extraccion, en `RECEIVED`, y de nuevo cada vez que una
  factura `IN_REVIEW` o `ERROR` vuelve al flujo por la liberacion de un proveedor o por reprocesar, siempre
  tras la identificacion (el perfil lee las filas del proveedor solo si la factura lo tiene). Hace falta si
  el perfil efectivo tiene algun campo que ningun paso 2 terminado bien haya pedido ya con la misma
  peticion, o si la factura es dudosa sin resolver (su documento es `DOUBTFUL` e `isDoubtResolved` es
  falso): una factura dudosa pasa siempre por `EXTENDING`, tenga o no proveedor. La misma peticion es la
  que coincide en ambito, origen, codigo, contexto del diccionario, contexto del perfil y valores
  admitidos, de modo que Reprocesar una factura cuyo perfil no cambio no llama al modelo
  (BR-BPP-PURCHASE-INVOICE-HEADER-080).
  `PROCESSING` y la transicion manual generica a `EXTRACTED` nunca llaman al modelo. La version activa del
  agente y la clave `.batchMode` se leen en cada intento.
- **El job** (cola `business-partner-portal-extraction-step-two`) se encola despues de confirmar el
  movimiento a `EXTENDING`, desde el servicio de entrada en estado, y lleva solo el id de la factura. En
  cada intento arma el contexto desde lo guardado (documento, instantanea, cabecera, posiciones, filas del
  desglose, valores personalizados, perfil y opciones activas, y el `tin` de la sociedad del documento, que la peticion da al modelo como id fiscal del cliente: BR-BPP-SUPPLIER-DOCUMENT-031) y llama al modelo solo si hay algo que
  leer: campos de perfil sin pedir o una revision pendiente. En modo lote se aplaza con `DelayedError` sin
  registrar fallo, y lo pedido al enviar viaja con la referencia del lote: al recoger solo se concilia lo
  que el envio pidio, no el perfil de ese momento. Un fallo del modelo se reintenta con espera exponencial (`BPP_EXTRACTION_STEP_TWO_MAX_ATTEMPTS`,
  `BPP_EXTRACTION_STEP_TWO_BACKOFF_MS`, leidas en `@config/bullmq/business-partner-portal-queue.module.ts`);
  agotar los intentos o un error irrecuperable (rechazo, respuesta cortada, agente sin version) deja la
  factura en `IN_REVIEW` con `EXTENDING_FAILED` y la traza `EXTRACTION_HANDLER_ERROR`.
- **Revision de la duda** (BR-BPP-PURCHASE-INVOICE-HEADER-086, -081 y -080): la peticion lleva los motivos de duda, la
  lectura del paso 1, el tipo de impuesto que lleva cada posicion, las filas del resumen de impuestos que
  imprime el documento y, solo con proveedor localizado (asignado y con direccion de facturacion), los
  porcentajes del catalogo de compras de su pais y territorio, sin retenciones; la respuesta trae los
  valores revisados, las acciones (`confirm`, `correct`, `discard` o `reclassify`, cada una con evidencia
  literal del documento y una operacion aritmetica), `reconciled`, `humanReviewReason`, `reasonAnswers` (una
  entrada por motivo, por su posicion, con `answered` y una explicacion que cita los fragmentos literales) y
  `lineTaxCorrections` (`positionNumber`, `to` y `evidence`, un solo texto; `to` es un porcentaje del catalogo o
  `null` si la linea no lleva impuesto; el porcentaje de partida se lee de la posicion guardada, nunca del
  modelo). El codigo solo comprueba la aritmetica (con medio centimo de
  tolerancia): un valor numerico solo se aplica si una accion que nombra su campo tiene una operacion que se
  cumple (`add` o `subtract` sobre sus operandos, o `none` con un unico operando, la cifra impresa) y su
  resultado es ese valor; si no, no se aplica y deja el motivo `OPERATION_INVALID` (operacion falsa, valor
  que no es el resultado, o ninguna operacion que lo respalde). Con varias acciones sobre un campo respalda
  la ultima. Las evidencias no se verifican en codigo: las ve la persona junto al documento. La
  revision se pide una sola vez por factura, mientras `extractedData.doubt.review` es nulo, y solo la
  repeticion tras `EXTENDING_FAILED` (que no llego a guardarla) la vuelve a pedir. Esfuerzo `high` con
  revision de la duda y `low` solo con perfil.
- **Esquema de la respuesta**: una llamada sin revision de la duda envia un esquema sin `review` (solo
  `header` y `lines`); el esquema completo, con `review` requerido, se envia solo cuando se pide la revision.
  La API rechazo el esquema completo de `step-two-v6` en cada llamada («The compiled grammar is too large»,
  medido el 2026-11-18) y las dos variantes funcionan por separado. En el de la revision, los valores que
  cambia son textos planos: `fields.lines` y `fields.taxBreakdowns` son listas planas con una entrada por valor
  y el numero de su linea o fila, que el codigo agrupa por numero; un texto vacio significa «ninguno» en
  `humanReviewReason` y en el `from` y el `to` de una accion, y se guarda como nulo, de modo que la revision
  guardada no cambia.
- **Correccion del IVA de linea** (BR-BPP-PURCHASE-INVOICE-HEADER-080): el modelo propone, el codigo decide y
  aplica todo o nada. Un conjunto vacio se aplica sin comprobaciones. Si no esta vacio, el codigo repite la
  conversion a neto con los importes impresos (los de `supplier-document.ocrData`, porque las posiciones ya
  guardan el importe convertido) el porcentaje corregido en las lineas corregidas y el que la posicion guarda ahora en las demas, y exige: proveedor con direccion de
  facturacion (`NO_SUPPLIER`); cifras impresas con tantas lineas como posiciones (`NO_PRINTED_FIGURES`);
  posiciones que existen (`UNKNOWN_POSITION`); porcentajes que estan en el catalogo del pais del proveedor
  (`TAX_NOT_IN_CATALOG`; `to = null` no lo necesita); una conversion que cuadre (`CONVERSION_UNMATCHED`); la
  base de cada porcentaje igual a su fila impresa del resumen dentro de `rowAmountTolerance` de la sociedad
  (`ROW_BASE_MISMATCH`; una linea sin porcentaje y una al 0 % cuentan contra la fila exenta, y solo
  cuentan las filas `TAX`); base neta mas cuotas impresas igual al total impreso dentro de
  `totalAmountTolerance` (`TOTAL_MISMATCH`); y que ninguna posicion que cambiaria la haya corregido una
  persona tras el paso 1 (`HUMAN_CORRECTION`). El writer aplica el conjunto en la transaccion del movimiento
  con los servicios generados: columnas de importe de la posicion; la fila de impuesto de linea con el
  porcentaje nuevo y `taxId` nulo (la validacion fiscal de `PROCESSING` la casa de nuevo); la baja de la fila
  si `to` es nulo; el alta si la linea no tenia fila. Es la unica excepcion a que el paso 2 no crea filas de
  impuesto de posicion ni las borra.
- **Filas del desglose que no son un impuesto** (BR-BPP-PURCHASE-INVOICE-HEADER-086, prompt `step-two-v8`): la
  revision lista en `removedTaxBreakdowns` (`breakdownNumber` y `evidence`, un solo texto) las filas de la
  primera lectura que no son un impuesto, en lugar de corregirlas a cero. El codigo valida el conjunto entero y
  lo aplica todo o nada: toda fila existe (`UNKNOWN_BREAKDOWN`), ninguna lleva una correccion humana
  (`HUMAN_CORRECTION`) y, sin ellas y con los valores que la revision deja en las restantes, las bases suman el
  subtotal y subtotal mas cuotas es el total dentro de `totalAmountTolerance` (`TOTALS_MISMATCH`). Si se cumple,
  el writer borra las filas por id en la misma transaccion y se quitan de `extractedData.taxBreakdowns`; si no,
  no se borra ninguna, queda el motivo `TAX_BREAKDOWN_REMOVAL_REJECTED` y la duda no se resuelve.
- **Conciliacion**: el valor del paso 2, del perfil o de la revision, solo sustituye al actual mientras
  siga igual al que extrajo el pipeline (BR-BPP-PURCHASE-INVOICE-HEADER-080). Rige tambien para las filas
  del desglose que existen, identificadas por `breakdownNumber` (desde 1, en el orden guardado) y solo en
  `base`, `amount` y `percentage`; una respuesta para una fila o una linea que no existe se lista como
  descartada (`droppedTaxBreakdowns`, `droppedLines`) y el paso 2 no crea ni borra posiciones ni crea filas del
  desglose; solo borra las que valida `removedTaxBreakdowns`. Cada
  ejecucion deja una traza `EXTRACTION_STEP_TWO_FIELDS_READ` con, por campo (y posicion), el valor del
  paso 1, el del paso 2, el resultado (`KEPT_HUMAN_CORRECTION`, `NOT_FOUND`...) e `isDiscrepant`, mas la
  revision con sus acciones, las filas del desglose y las descartadas. Un campo `SELECT` se escribe como el
  id de la opcion activa cuyo codigo es la respuesta; un `MULTISELECT` conserva los codigos validos,
  descarta el resto y lo registra.
- **Resultado**: una factura dudosa sin resolver termina en `IN_REVIEW` con `DOUBTFUL_DOCUMENT` salvo que
  este paso 2 resuelva la duda; cualquier otra termina en `EXTRACTED`. El paso 2 resuelve la duda solo si, en
  esa misma pasada, la revision se pidio y llego, todos los motivos estan respondidos con `answered`, el
  conjunto de correcciones se aplico o estaba vacio, no hay `OPERATION_INVALID`, `reconciled` es verdadero y
  el proveedor esta localizado (asignado y con direccion de facturacion). Entonces, en la misma
  transaccion, escribe `isDoubtResolved = true` y mueve a `EXTRACTED` sin `DOUBTFUL_DOCUMENT`; si falta
  cualquiera, `IN_REVIEW` con `DOUBTFUL_DOCUMENT`. Ninguna regla de la tabla de negocio resuelve la duda.
  Tambien la resuelve aceptar la revision (BR-BPP-PURCHASE-INVOICE-HEADER-075).
- **Historial**: `extractedData.doubt` guarda los motivos de duda y, tras el paso 2, la revision y los
  motivos que esta anade (`OPERATION_INVALID`, `NOT_RECONCILED`, `REASON_UNANSWERED` por cada motivo sin
  responder y `LINE_TAX_CORRECTION_REJECTED` con su causa; los dos se ven como avisos `DOUBT_REASON`),
  con las respuestas por motivo y las correcciones propuestas; `extractedData.readings` guarda una
  entrada por lectura con su agente, su version, el id de la ejecucion, el modelo y los campos que sustituyo, y
  `extractedData.stepTwo.requested` las peticiones de campos de perfil que hicieron los pasos 2 terminados
  bien (BR-BPP-PURCHASE-INVOICE-HEADER-069). En modo lote la referencia guardada es
  `<agente>:<referencia del gestor de agentes>`.
- **Discrepancias**: la columna `stepTwoDiscrepancies` (jsonb, `readOnly`, no nula, `[]` por defecto)
  guarda `{ scope, origin, code, positionId }` por campo y posicion (`positionId` nulo en un campo de
  cabecera) y sin valores; los campos `DISCREPANCY_*` de la tabla de negocio la leen
  (BR-BPP-PURCHASE-INVOICE-HEADER-048). Un paso 2 que lee solo parte del perfil sustituye las entradas de los
  campos que lee y conserva las de los demas (BR-BPP-PURCHASE-INVOICE-HEADER-076).
- **Escritura**: columnas, correcciones del IVA de linea, valores personalizados, instantanea (con
  `positions[N].taxes` y `positions[N].positionTotal` en `replacedFields`), discrepancias, `isDoubtResolved`,
  traza y el movimiento a `EXTRACTED` o a `IN_REVIEW` se confirman en una sola transaccion. Si el almacen de valores personalizados
  rechaza la escritura no se reintenta: se registra `EXTRACTION_HANDLER_ERROR` con el paso
  `EXTRACTION_STEP_TWO_CUSTOM_FIELD_VALUES`; un encolado fallido se registra con el paso
  `EXTRACTION_STEP_TWO_ENQUEUE`. En ambos casos la factura queda en `IN_REVIEW` con `EXTENDING_FAILED`.

### Purchase Invoice Sending

An invoice that enters a state of category `READY_TO_SEND` (`APPROVED`) is sent to the ERP of the installation by a
queue job, one invoice per call (BR-BPP-PURCHASE-INVOICE-HEADER-050). The trigger is the **category**, not a
state code, so a client-configured ready state sends too; every path that moves an invoice there (the
`APPROVE` action of the business table, hold release, manual transition) reaches it through the
state-entered service, after the move commits. A client-configured ready state needs automatic edges to
`SENT` and `ERROR`, because the worker moves the invoice through them; without them the final move is
rejected (the call already happened, and the target system is expected to answer a repeat with the same id).

- **Port**: `IBusinessPartnerPortalPurchaseInvoiceSender` (token `BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_SENDER`,
  in `@bridges/business-partner-portal/purchase-invoice-sending`) receives a neutral, fully loaded snapshot
  (header, supplier and legal entity references, lines with taxes and custom values, tax breakdown, and an
  `isWithholding` flag per tax row that the portal resolves from the fiscal catalog) and returns an
  acknowledgement. It fails with `BusinessPartnerPortalPurchaseInvoiceSendError`: `TRANSPORT` (a retry can
  help) or `REJECTED` (it cannot).
- **Adapters**: the composition point `@config/business-partner-portal` binds ONE adapter by code. The
  product binds the empty adapter (a simulated send: no network, a unique synthetic id), so the whole flow
  runs without an ERP. A customer installation removes that entry and spreads the bindings exported by its
  own extension BC (under `@bridges/<customer-bc>/purchase-invoice-sending/adapters`) into the array; that
  adapter owns its endpoint and credentials, validates them at boot and fails the boot naming the missing
  variables. The product file never imports a customer BC.
- **The job** (queue `business-partner-portal-purchase-invoice-send`, job id `send-<invoiceId>`): a repeated
  enqueue while a job is live is absorbed by the deterministic job id; a finished job of an earlier entry is
  removed before adding, so the retry after a reprocess is never swallowed. A job that runs again after the
  invoice left the ready category calls nothing and writes nothing.
- **Confirmed send**: in ONE transaction the worker writes the acknowledgement in `externalId`, writes a
  `SENT_TO_ERP` trace row and moves the invoice to `SENT`. After the commit it emits
  `businessPartnerPortal.purchaseInvoiceHeader.sentToErp` with `{ invoiceId, legalEntityId, externalId }`,
  which the archiving listener consumes.
- **Failures**: a retryable failure is retried inside the job with exponential backoff
  (`BPP_PURCHASE_INVOICE_SEND_MAX_ATTEMPTS`, default 5, and `BPP_PURCHASE_INVOICE_SEND_BACKOFF_MS`, default
  2000). Which failures are retryable is decided by the adapter (`TRANSPORT` retries, `REJECTED` never). A
  rejection or the last failed attempt writes a `SEND_FAILED` trace row (kind, HTTP status, messages, error
  name and message; never headers or credentials) and moves the invoice to `ERROR` adding the
  `SEND_ERP_ERROR` issue in the same transaction, only while it is still ready; entering `ERROR` with that
  issue sends the `SAP_SEND_ERROR` notice. A failed enqueue is traced with kind `ENQUEUE` and also ends in
  `ERROR` with `SEND_ERP_ERROR`.
- **Retry**: reprocess of the invoice (BR-BPP-PURCHASE-INVOICE-HEADER-050 and -056). There is no `ERROR` to
  `APPROVED` edge, no automatic edge out of `ERROR` and no periodic sweep.
- **`externalId` is the acknowledgement of the adapter**: two portal invoices that the target system keys
  identically (for instance a duplicate accepted with "Aceptar duplicada") may share one `externalId`; how
  the target system treats the repeat is up to the adapter.

### Purchase Invoice Archiving

An invoice the ERP confirmed (category `SENT`) is copied to the archive of its legal entity by a queue
job (BR-BPP-PURCHASE-INVOICE-HEADER-058). The archive copies, never deletes: the stored file and the
invoice rows stay where they are.

- **Port**: `IBusinessPartnerPortalPurchaseInvoiceArchiver` (token `BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_ARCHIVER`,
  in `@bridges/business-partner-portal/purchase-invoice-archiving`) has `isEnabled`, `archive(payload)` and
  `testConnection(legalEntityId)`. The payload is neutral: invoice id and date, supplier invoice number,
  the ERP codes (`externalId`) of the supplier and the legal entity, the code of the payment method (null
  when the invoice has none) and the bytes of the original document. `archive` returns the `remotePath`
  or fails with `BusinessPartnerPortalPurchaseInvoiceArchiveError`: `CONFIGURATION_INCOMPLETE`,
  `INVALID_CREDENTIALS` and `HOST_KEY_MISMATCH` are configuration errors (never retried),
  `CONNECTION_FAILED` and `UPLOAD_FAILED` are retried. `testConnection` answers `{ success, errorCode? }`
  and never throws for an expected failure.
- **Adapters**: the composition point `@config/business-partner-portal` binds ONE adapter by code. The
  product binds the empty adapter: `isEnabled` is false, so nothing is enqueued, the invoice stays in
  `SENT` and the legal entity screen offers no connection test (`getArchivingStatus` returns
  `isEnabled: false`). A customer installation removes that entry and spreads the archiving bindings of
  its own extension BC (under `@bridges/<customer-bc>/purchase-invoice-archiving/adapters`), which may
  also seed custom field groups of the legal entity for its connection data.
- **Trigger**: a listener of `businessPartnerPortal.purchaseInvoiceHeader.sentToErp` enqueues the job
  (queue `business-partner-portal-purchase-invoice-archive`, job id `archive-<invoiceId>`) only while the
  adapter is enabled. A failed enqueue writes an `ARCHIVE_FAILED` trace of kind `ENQUEUE`.
- **The job**: reads the supplier document file through the file-manager port, calls the port once and, on
  confirmation, writes an `ARCHIVED` trace row (`remotePath`) and moves the invoice to `ARCHIVED` in ONE
  transaction.
- **Failures**: a connection or upload failure is retried inside the job with exponential backoff
  (`BPP_PURCHASE_INVOICE_ARCHIVE_MAX_ATTEMPTS`, default 5, and `BPP_PURCHASE_INVOICE_ARCHIVE_BACKOFF_MS`,
  default 60000). A configuration failure sends the `INCOMPLETE_LEGAL_ENTITY_CONFIGURATION` notice with the
  invoice, at most once per legal entity and day (Redis key `bpp:archive-config-notice:<legalEntityId>`,
  `business-partner-portal-purchase-invoice-archive-notice-guard.service.ts:6`; if Redis fails the notice is
  sent), and fails the job at once. An invoice without invoice date, supplier or legal entity external id
  or stored document file fails at once too. A configuration or data failure, or the last failed attempt,
  writes an `ARCHIVE_FAILED` trace row (kind, port code, error name and message; never credentials) and
  sets the `ARCHIVE_FAILED` issue (BR-BPP-PURCHASE-INVOICE-HEADER-058). The timeout sweep never watches
  `SENT`, and a reprocess never sends a `SENT` invoice again. A successful connection test of a legal
  entity releases its notice key and enqueues again every invoice of that entity still in the `SENT`
  category.

### Purchase Invoice ERP Status

Estado contable de una factura ya enviada (pendiente, contabilizada, pagada o anulada), informado por SAP. Es otra
dimensión distinta de `stateId`: el portal termina su trabajo en `ARCHIVED` y lo que pasa después lo cuenta el ERP
(BR-BPP-PURCHASE-INVOICE-HEADER-065 y -066).

- **Segunda máquina de estados**: `erpStatusId` (nullable, de solo lectura) es el estado de la máquina `entityType` +
  `field = erpStatusId`, declarada en el mismo registro que la de `stateId`
  (`business-partner-portal-purchase-invoice-header-state-machine.registration.ts`). `PENDING` es el único estado
  inicial y mínimo; `POSTED`, `PAID` y `CANCELLED` y sus cinco transiciones se siembran una sola vez y después son del
  cliente. Una factura con `erpStatusId` vacío es una factura de la que SAP todavía no ha informado.
- **Operación**: `POST business-partner-portal/purchase-invoice-header/report-erp-status` con `{ id, code }`; solo REST,
  sin GraphQL ni pantalla. Solo acepta facturas en `SENT` o `ARCHIVED`. El primer aviso hace `enter` a `PENDING` y
  `transition` al código informado en una transacción (la fila se bloquea con `SELECT ... FOR UPDATE`); los avisos
  siguientes solo hacen `transition`. Nunca escribe `stateId`. El servicio es
  `business-partner-portal-purchase-invoice-header-erp-status-reporter.service.ts`, no reutiliza el mover de estado
  (atado a `stateId` y a sus efectos de entrada).
- **Permiso y configuración del administrador**: la operación exige el permiso propio
  `businessPartnerPortal.purchaseInvoiceHeader.reportErpStatus`, sembrado sin roles. Las transiciones del estado del ERP
  se siembran manuales y sin roles (fail-closed), para que el historial guarde la cuenta de servicio de SAP
  (BR-AUTOMATION-STATE-MACHINE-004). Hasta que un administrador lo configure, SAP no puede informar. Hay que: 1) asignar a
  la cuenta SERVICE de SAP un rol que tenga el permiso `reportErpStatus`; 2) asignar ese mismo rol a las transiciones del
  estado del ERP que SAP puede ejecutar (en la pantalla de transiciones de la máquina `erpStatusId`). La cuenta de servicio
  de `client_credentials` recalcula sus permisos en cada token, así que el cambio vale desde el siguiente token.
- **Línea de tiempo**: el historial de la factura (`stateHistories`, unido por `itemId`) mezcla las filas de las dos
  máquinas; la línea de tiempo del detalle las pinta todas como cambios de estado con su cuenta. Ningún código toma la
  última fila del historial como el estado actual: el estado actual es siempre `stateId` o `erpStatusId`.
- **Front**: columna `erpStatus` en la lista y una segunda etiqueta en la cabecera del detalle, con el mismo componente
  que el estado del flujo; sin estado del ERP no se pinta nada.

### Purchase Invoice Review

La pantalla `purchase-invoice-header/edit/:id` es donde una persona corrige una factura mal leida
(no hay ruta de alta: las facturas nacen de la extraccion, `business-partner-portal.routes.ts:60-66`). Se
abre siempre en solo lectura, con el documento origen (`supplier-document`: PDF en el visor compartido,
JPG/PNG como imagen, URL firmada que se renueva, BR-BPP-SUPPLIER-DOCUMENT-022) junto a los datos.
**Modificar** pasa a edicion toda la factura: cabecera (sociedad, proveedor, numero de factura del
proveedor, fechas, forma de pago, posicion fiscal, notas), lineas (alta, baja, orden, descripcion, importe
e impuestos de catalogo de compras), impuestos de linea, desglose y campos personalizados. Cuando se puede
editar: BR-BPP-PURCHASE-INVOICE-HEADER-057 (la pantalla lo decide con `isInvoiceEditable`,
`purchase-invoice-review.derive.ts:523-528`).

La pantalla muestra los issues de la factura junto a su estado, cada uno con su etiqueta en ingles y
espanol. Ademas de **Guardar**, en solo lectura ofrece estos botones, cada uno visible solo en su caso
(lo decide `flowActionsOf`, una funcion pura del estado y los issues, `purchase-invoice-review.derive.ts:542`):

| Boton (es / en)                              | Ejecuta                                                                     |
| -------------------------------------------- | --------------------------------------------------------------------------- |
| **Reprocesar** / **Reprocess**               | la operacion `reprocess` (BR-BPP-PURCHASE-INVOICE-HEADER-056)               |
| **Aceptar duplicada** / **Accept duplicate** | la operacion `force-duplicate` (BR-BPP-PURCHASE-INVOICE-HEADER-042)         |
| **Aceptar revision** / **Accept review**     | la operacion `accept-review`, solo en `IN_REVIEW` con `DOUBTFUL_DOCUMENT`, sin `EXTRACTION_FAILED` y con proveedor asignado (BR-BPP-PURCHASE-INVOICE-HEADER-075) |
| **Liberar retención** / **Release hold**     | la operacion `release-hold` (BR-BPP-PURCHASE-INVOICE-HEADER-092)            |

La pantalla no decide el estado destino ni comprueba roles ni permisos: cada operacion la protege el
backend y una negativa se muestra como el error traducido, con la factura como estaba. Mientras una accion
corre, todos los botones de accion estan deshabilitados; al terminar bien se vuelve a leer la factura.
**Reprocesar** pide confirmacion antes de ejecutarse. **Aceptar revision** abre un dialogo que muestra el valor
actual del numero de factura del proveedor, la fecha y el importe total, y no deja aceptar hasta marcar los tres;
el resto de acciones corren de inmediato
(`purchase-invoice-header-detail.component.ts:491`).

El bloque «Datos detectados en el documento» sustituye a la antigua seccion de datos fiscales: va encima
de «Detalles», lee `extractedData.header` (no las columnas `supplier*`) y se muestra mientras la factura
guardada no tiene proveedor; sigue visible mientras el revisor elige uno en el selector y desaparece al
guardarlo.

Operaciones propias de la cabecera (`additionalApis`; el frontend no calcula ningun importe):

- `preview` (solo lectura): devuelve la derivacion completa de importes, avisos y veredictos de CIF
  (BR-BPP-PURCHASE-INVOICE-HEADER-018, -003 y -074) y las filas del desglose leidas que ninguna fila
  derivada explica («cuota leida sin asignar»: orientacion, no suman en ningun total).
  Tambien avisa, sin fila asociada, de cada motivo de duda guardado en `extractedData.doubt` (`DOUBT_REASON`)
  y de cada accion del paso 2 que cambia un valor (`DOUBT_ACTION`, BR-BPP-PURCHASE-INVOICE-HEADER-082,
  con `{ field, kind, from, to }`): las confirmaciones y las acciones cuyo valor no cambia no salen, y un
  motivo sin resolver (`REASON_UNANSWERED`) no es un aviso propio sino una marca `unanswered` en el motivo al
  que apunta. Es informativo, no bloquea nada. La pantalla los muestra en un panel de motivos (con la linea
  fija de un motivo sin resolver) y de acciones, una linea por valor cambiado: etiqueta del campo, valor
  anterior y valor nuevo. La revision completa (evidencia, operacion, explicacion) sigue en la traza
  `EXTRACTION_STEP_TWO_FIELDS_READ`.
- `save`: BR-BPP-PURCHASE-INVOICE-HEADER-057 (una sola transaccion; solo guarda) y, para la copia del
  maestro, BR-BPP-PURCHASE-INVOICE-HEADER-063.
- `download-supplier-document` (permiso propio `...downloadSupplierDocument`): descarga del documento origen.
- `report-erp-status` (permiso propio `...reportErpStatus`, solo REST): SAP informa el estado contable de una factura enviada
  (BR-BPP-PURCHASE-INVOICE-HEADER-065 y -066).

Los modulos `purchase-invoice-position`, `purchase-invoice-position-tax` y
`purchase-invoice-tax-breakdown` no tienen endpoints de escritura: el guardado es su unico camino de
escritura (la extraccion escribe por servicios).

### Invoice Calculations

Derivados en el servidor (preview y save comparten la misma funcion pura; ver
BR-BPP-PURCHASE-INVOICE-HEADER-018 para las formulas de cuota, desglose, subtotal y total, y
BR-BPP-PURCHASE-INVOICE-HEADER-011 y -074 para las tolerancias de aviso):

- `subtotal` = suma del importe neto (`positionTotal`) de las lineas que no llevan un impuesto
  `PASS_THROUGH`. Es la base imponible tras cualquier descuento o comision: un descuento o una comision
  global o un anticipo deducido es una linea propia con importe negativo (BR-BPP-SUPPLIER-DOCUMENT-041), asi que rebaja esta suma.
- `taxAmount` = suma de la aportacion de cada fila del desglose: un impuesto aporta `signo(base) x |cuota|`,
  una retencion `-signo(base) x |cuota|` y un suplido (`PASS_THROUGH`) su base tal cual.
- `totalAmount` = `subtotal` + `taxAmount`. La cabecera no tiene descuento (`discountAmount` no existe), asi
  que no se resta nada mas.
- En la extraccion estos tres importes se copian tal como el modelo los leyo del documento; el guardado de
  la revision los vuelve a derivar y el descuadre del total leido solo avisa.

### Line Item Calculations

- En el mapeo de la extraccion, `subtotal` de una linea = `quantity` x `unitPrice` redondeado, ambos brutos
  (el importe impreso mas su descuento cuando falta alguno de los dos; si falta el precio, `unitPrice` = ese bruto / `quantity`, nunca 0,
  BR-BPP-SUPPLIER-DOCUMENT-041). Excepcion, una linea convertida de
  impuesto incluido a neto (BR-BPP-SUPPLIER-DOCUMENT-033): sin descuento guarda el neto en `positionTotal` y
  `subtotal` (`unitPrice` = neto / `quantity`); con descuento escala el bruto impreso con el factor de la
  conversion, de modo que `subtotal` - `discountAmount` = `positionTotal` (BR-BPP-SUPPLIER-DOCUMENT-041), y `discountAmount` = `subtotal` - `positionTotal`. En una linea no
  convertida, `discountAmount` y `discountPercent` son los que la factura imprime en esa linea (0 sin descuento, y siempre 0 en un descuento o comision global, que es
  una linea con importe negativo; BR-BPP-SUPPLIER-DOCUMENT-041) y `positionTotal` es el neto y sale de la
  conciliacion con los totales leidos (BR-BPP-SUPPLIER-DOCUMENT-027)
  (`business-partner-portal-map-invoice-ocr-result-to-purchase-invoice.function.ts:255-264`). No existe
  `netSubtotal`.
- The taxes of a line are child records (`purchase-invoice-position-tax`), several per line, each with the
  label, percentage and amount as printed on the invoice; the line itself has no tax fields.
- A pass-through expense (suplido) is a line tax whose catalog entry (`fiscal/tax`) has category
  `PASS_THROUGH` (BR-BPP-PURCHASE-INVOICE-HEADER-018, -020).

### Fiscal Matching

Cada impuesto leido sin `taxId` (de linea o del desglose) se casa con el catalogo `fiscal/tax` de compras
activo del **pais del proveedor asignado**, no del de la sociedad: la factura trae los impuestos de ese
pais. El proveedor se localiza por su direccion de facturacion en el maestro (`partner_address` activa de
tipo `BILLING`, la principal o, si no, la primera por `rowId`; misma eleccion que
BR-BPP-PURCHASE-INVOICE-HEADER-063). El territorio es el `administrativeAreaLevel1Id` de esa direccion:
un proveedor canario casa con el IGIC. Regla: BR-BPP-PURCHASE-INVOICE-HEADER-079.

- **Sin proveedor** el control no corre: no casa ninguna fila, no escribe trazas y la factura no lleva
  `TAX_ERROR`; el unico fallo es el del proveedor no encontrado. La previsualizacion de la revision se
  comporta igual (sin avisos `TAX_*`) y tampoco corre sin sociedad; su catalogo es el del pais del
  proveedor con o sin sociedad.
- **Sin direccion de facturacion activa**, o con un pais sin impuestos de compra, el catalogo queda vacio y
  toda fila queda `TAX_UNMATCHED`.
- **`sendWithUnmatchedTaxes`** (de la sociedad) esta pensada para cuando los datos maestros del proveedor
  no son precisos y falta lo que lo situa fiscalmente (sin direccion de facturacion activa o sin territorio):
  sus filas no casan y la sociedad quiere enviar igualmente. `sendWithAmbiguousTaxes` cubre las filas con
  varios candidatos; son independientes y las tolerancias tambien vienen de la sociedad.
- **El envio al ERP** no relee el catalogo por pais: lee los `taxId` guardados por id
  (`findActivePurchaseTaxesByIds` del puerto `@bridges/business-partner-portal/purchase-tax`) y decide
  `isWithholding` por la categoria del impuesto hallado; un id no hallado o sin `taxId` decide por el signo
  (BR-BPP-PURCHASE-INVOICE-HEADER-078).

### Ingesta de buzones (PRD F1)

Un job programado lee el buzon de cada sociedad y recibe sus facturas como `supplier-document` de
canal `EMAIL`. Esta en `backend/src/@app/business-partner-portal/shared/mailbox-ingestion/`. Que sociedades
son elegibles y que pasa cuando el buzon rechaza las credenciales: BR-BPP-LEGAL-ENTITY-004 y, para el estado
del buzon y el secreto, BR-TOOLS-MAILBOX-001 y BR-TOOLS-MAILBOX-002.

- **Intervalo**: variable de entorno `BPP_MAILBOX_INGESTION_CRON` (expresion cron, UTC; por defecto
  `*/15 * * * *`). `BPP_MAILBOX_INGESTION_ENABLED` debe valer `true` para que el tick haga algo (por
  defecto apagado). Ambas se leen al arrancar la aplicacion, como el resto de los `@Cron`
  (`business-partner-portal-mailbox-ingestion.scheduler.ts:44-45,65-71`).
- **Un job por sociedad**: en cada tick, una sola replica (candado consultivo de Postgres) encola un
  job por sociedad activa con `externalId` y `mailboxId`, en la cola `business-partner-portal-mailbox-ingestion`
  (id `<sociedad>_<minuto>`); una sociedad cuyo job anterior sigue esperando o en ejecucion no se vuelve a
  encolar y el fallo de una sociedad no detiene a las demas.
- **Conexion**: el servicio obtiene la conexion del catalogo `tools` por el puerto `TOOLS_MAILBOX_INBOUND`
  con el `mailboxId` de la sociedad y lee con `MailboxReaderService`. La sociedad no guarda credenciales.
- **Carpetas**: se lee `Inbox` y un correo tratado se mueve a `Inbox/Processed`
  (`business-partner-portal-mailbox-ingestion.types.ts:5`). La prueba de conexion comprueba `Inbox`, crea
  `Inbox/Processed` si falta (si falta `Inbox` la prueba falla) y avisa al usuario. No hay columnas de
  carpeta por sociedad.
- **Adjuntos**: solo PDF, JPG y PNG crean un documento (`business-partner-portal-mailbox-attachment.function.ts`).
  Una imagen *inline* (un logo de firma) se ignora; un PDF *inline* no. Un adjunto declarado
  `application/octet-stream` toma el tipo de la extension de su nombre. Cada adjunto ignorado deja una linea
  en el log. El documento nace `UPLOADED` por el servicio de recepcion (BR-BPP-SUPPLIER-DOCUMENT-009, que
  encola su extraccion), con el SHA-256 del fichero en `fileHash`; un fichero cuyo `fileHash` ya existe en
  CUALQUIER sociedad no crea documento (`...mailbox-ingestion.service.ts:201-205`).
- **Correo tratado**: se mueve solo cuando todos sus adjuntos estan guardados; un correo que falla queda
  donde esta y se reintenta en el siguiente tick (los adjuntos ya guardados salen como duplicados).

### Supplier Document Workflow

#### Document States

Enum `status` verificado contra `supplier-document.module.yaml`: `PENDING_UPLOAD`, `UPLOADED`,
`VALIDATED`, `SENT_FOR_PROCESSING`, `PROCESSING`, `PROCESSED`, `LINKED`, `ERROR`, `REJECTED`, `DISCARDED`.
Son estados del documento recibido, distintos de los de la factura (ver *Purchase Invoice Lifecycle*).
`PROCESSED` solo lo devuelve el helper `classify` antes de que la misma transaccion fije `LINKED`.
Transiciones que el codigo escribe hoy:

| Camino                                   | Quien                                                              | Regla / evidencia |
| ---------------------------------------- | ------------------------------------------------------------------ | ----------------- |
| alta, ingesta o subida a `UPLOADED`      | servicio de recepcion (`upload-files`, ingesta de buzon, portal)   | BR-BPP-SUPPLIER-DOCUMENT-009 |
| `UPLOADED` a `PROCESSING`                | job de extraccion (`...extraction.worker.ts:143`)                  | BR-BPP-SUPPLIER-DOCUMENT-028 |
| `PROCESSING` a `DISCARDED`               | job de extraccion, documento `NOT_INVOICE` (`classify`, `...extraction.worker.ts:274-285`) | BR-BPP-SUPPLIER-DOCUMENT-027 |
| `PROCESSING` a `LINKED`                  | job de extraccion, documento `INVOICE` o `DOUBTFUL`: factura y vinculo en la misma transaccion | BR-BPP-SUPPLIER-DOCUMENT-027 |
| `PROCESSING` a `ERROR`                   | job de extraccion al agotar intentos (`...extraction.worker.ts:252`) | BR-BPP-SUPPLIER-DOCUMENT-028 |
| `UPLOADED` a `VALIDATED`                 | operacion `validate` (back office)                                 | BR-BPP-SUPPLIER-DOCUMENT-001 |
| a `REJECTED`                             | operacion `reject` (back office)                                   | sin regla (ver informe) |
| `REJECTED` a `UPLOADED`                  | operacion `recover` (back office)                                  | BR-BPP-SUPPLIER-DOCUMENT-002 |

`PENDING_UPLOAD`, `SENT_FOR_PROCESSING` y `VALIDATED` no tienen ningun camino que los procese:
`PENDING_UPLOAD` es el valor por defecto de un alta sin fichero, `SENT_FOR_PROCESSING` solo aparece en la
lista de estados rechazables, y la extraccion solo toma `UPLOADED` o `PROCESSING`
(`...extraction.worker.ts:264-268`). `recover` no vuelve a encolar la extraccion (el servicio de recepcion
solo encola al crear, BR-BPP-SUPPLIER-DOCUMENT-009; `recover` actualiza el estado directamente).

#### Flujo de recepcion y extraccion

```
0. RECEPCION (uno de tres canales, receptionChannel)
   - EMAIL: extraido del buzon de una sociedad (legalEntityId) por el job de
     ingesta. Sin supplier ni tenant conocidos todavia.
   - MANUAL: subido a mano en el back office (`upload-files`). Tampoco conoce
     supplier ni tenant en el alta.
   - PORTAL: subido por un proveedor autenticado (`tenant/upload-files`). Unico canal que
     aporta businessPartnerId, tenantId y legalEntityId desde la creacion.
   - Los documentos EMAIL/MANUAL se vinculan a un supplier/tenant despues, a traves de la
     identificacion de la factura (ver *Purchase Invoice Identification*).

1. SUBIDA
   - documentNumber unico (indice unico), fichero en el almacenamiento privado (BR-BPP-SUPPLIER-DOCUMENT-022)
   - tipo de contenido admitido: `BUSINESS_PARTNER_PORTAL_SUPPLIER_DOCUMENT_ALLOWED_MIME_TYPES` en
     `business-partner-portal-upload-files-supplier-document.handler.ts:66-72` (PDF, PNG, JPEG, WebP, GIF;
     un tipo fuera de la lista se rechaza antes de escribir, `:79`); el nombre se fija a la extension
     canonica del tipo validado
   - fileHash (SHA-256) para detectar duplicados en la ingesta de buzon

2. EXTRACCION (paso 1: el agente `invoice-step-one`, cola `business-partner-portal-document-extraction`)
   - lee el fichero, llama al puerto de OCR (adaptador de los agentes), clasifica (INVOICE / DOUBTFUL /
     NOT_INVOICE) sin confianza ni umbrales y guarda ocrData y classification
   - ocrData es la extraccion ORIGINAL y de solo lectura en la API: solo la escribe el pipeline, una vez (BR-BPP-SUPPLIER-DOCUMENT-040)

3. CREACION PURCHASE INVOICE
   - en la misma transaccion: factura, lineas, impuestos, desglose, vinculo
     purchaseInvoiceHeaderId y estado LINKED con linkedAt (BR-BPP-SUPPLIER-DOCUMENT-027)
```

Las columnas `externalDocumentId`, `externalCompanyCode`, `externalProcessingStatus` y `sentForProcessingAt`
(esta ultima la escribe el job de extraccion al pasar a `PROCESSING`, `...extraction.worker.ts:144`)
quedan del diseno original de procesamiento en un sistema externo; las tres primeras no las escribe ningun
codigo.

#### Reintentos

Los reintentos de la extraccion (BR-BPP-SUPPLIER-DOCUMENT-028) se configuran con
`BPP_DOCUMENT_EXTRACTION_MAX_ATTEMPTS` y `BPP_DOCUMENT_EXTRACTION_BACKOFF_MS` (por defecto 5 y 2000, en
`@config/bullmq/business-partner-portal-queue.module.ts:121-124`). `retryCount` y `lastRetryAt` los escribe
el manejador de fallo del job (`...extraction.worker.ts:247-249`); no existe un limite de 3 intentos ni una
operacion de reintento manual.

## ERP Integration Design

### External ID Pattern

Los modulos `business-partner`, `partner-address`, `legal-entity` y `payment-method` incluyen un `externalId`
para trazabilidad ERP (varchar(64), nullable, indexado):

```yaml
# En business-partner y legal-entity: identificador del registro en el ERP
- name: externalId
  type: varchar
  maxLength: 64
  nullable: true
  index: index

# En purchase-invoice-header, externalId tiene otro sentido: el identificador de acuse
# que devuelve el adaptador de envio al confirmar el envio (NULL hasta el envio).
```

Hay un unico SAP para toda la holding, por lo que no existe un codigo de sistema origen.

### Standalone vs Integrated Mode

- El campo `externalId` es `nullable: true`
- Portal funciona standalone sin integracion ERP: los puertos de envio y archivado traen un adaptador
  vacio por defecto
- Integracion es opcional y aditiva

### SAP Supplier Projection

SAP S/4 owns the supplier master. Every `A_BusinessPartner` whose `Supplier` field is a non-empty
string is projected into `business-partner` by `BusinessPartnerPortalSapSupplierProjectionService`
(`@app/business-partner-portal/shared/sap-supplier-projection/`). Two paths reach the same service:

- **Event path**: `BusinessPartnerPortalBusinessPartnerProjectorAdapter` (`@Handler` on the
  BusinessPartner Created/Changed/Deleted events, `@bridges/business-partner-portal/business-partner/adapters/`).
  Its fetch spec expands `to_BusinessPartnerTax`, `to_BusinessPartnerAddress/to_AddressUsage` and
  `to_Supplier/to_SupplierCompany`. A `Deleted` event sets the tenant inactive.
- **Delta pull path**: the pull worker of `sap-integration` rings the doorbell
  (`sapPullPendingEvent('BusinessPartner')`); `BusinessPartnerPortalSapSupplierPullListener` reads
  the pending and retryable rows through the `BUSINESS_PARTNER_PORTAL_SAP_PULL_QUEUE` port, projects
  each payload and marks the row `PROCESSED` or `FAILED`.

Required `sap-pull-source` row (operator configuration, created from the panel, never seeded):

| Field | Value |
| --- | --- |
| `businessObjectCode` | `BusinessPartner` |
| `service` / `entitySet` | `API_BUSINESS_PARTNER` / `A_BusinessPartner` |
| `keyField` | `BusinessPartner` |
| `creationDateField` / `creationTimeField` | `CreationDate` / `CreationTime` |
| `changeDateField` / `changeTimeField` | `LastChangeDate` / `LastChangeTime` |
| `expand` | `to_BusinessPartnerTax,to_BusinessPartnerAddress/to_AddressUsage,to_Supplier/to_SupplierCompany` |

A payload that arrives without one of these navigations expanded fails its row with a message that
names the missing expand and the `sap-pull-source` `expand` field to fix; there is no fallback
(`business-partner-portal-sap-supplier.parser.ts:40-50`).

What the projection writes, always through the handlers of the master (so the
`businessPartnerPortal.businessPartner.created/updated` events reach the invoice release listener,
BR-BPP-PURCHASE-INVOICE-HEADER-040):

- **Identity**: found by `externalId` = SAP number. Found: the update handler, no new tenant. Not
  found: the create handler with a fresh `IamTenant` (`name` = trimmed `BusinessPartnerFullName`).
- **`type`** is written with `SUPPLIER`; on update the other types already present are kept
  (`...projection.service.ts:164,173`).
- **`tin`**: `to_BusinessPartnerTax` by priority `ES1`, `ES0`, first type ending in `0`, first of
  any type; `null` when there is none (`...sap-supplier.parser.ts:57-70`).
- **Legal entities**: each `to_SupplierCompany.CompanyCode` matches `legal-entity.externalId`; a code
  without legal entity is ignored and logged (`...projection.service.ts:138`). `business-partner.legalEntityIds`
  requires at least one, so a supplier with no matching legal entity fails its row. The pull queue retries
  a failed row only while `attempts < maxAttempts`; after that the supplier is projected again only when SAP
  changes that business partner.
- **Deactivation**: `BusinessPartnerIsBlocked` or `IsMarkedForArchiving` sets `IamTenant.isActive`
  to false (`...sap-supplier.parser.ts:153`); the projection never deletes.
- **Address**: only the address with `AddressUsage = XXDEFAULT`, as the primary active `BILLING`
  address matched by `externalId` = `AddressID`. A SAP address that is no longer the default is set
  inactive and not primary (`...projection.service.ts:228-232`). An address with empty `externalId`
  (created by hand) is not touched. An XXDEFAULT address without street, city or a resolvable country is not
  projected: it is logged and the stored addresses are left as they are (`...projection.service.ts:204`).

Portal-owned fields (for instance `purchasesFiscalPositionId`, email, phones) are not part of the
projection. The projection does not write the supplier data already copied into invoices. No synchronized
field is locked: a later SAP change overwrites the local edit.

## Extraction Field Dictionary

El diccionario de extraccion (`extraction-field`) lista los campos que la extraccion de facturas puede leer
del documento y guarda, para cada uno, un `context`: texto libre que explica que es el campo y donde suele
aparecer, para que la extraccion se lo diga al modelo. Cada registro se identifica por `(scope, origin, code)`
(indice unico `bpp_extraction_field_scope_origin_code`).

- `scope`: `HEADER` (cabecera de factura) o `LINE` (linea de factura).
- `origin`: `FIXED` (campo de factura propio del portal) o `CUSTOM` (campo personalizado definido en `tools`).
- `code`: nombre del campo en la extraccion; para `CUSTOM` es la `key` inmutable de la definicion.
- `context`: unico dato editable; nullable.

**Contenido fijo.** El sistema siembra 21 registros `FIXED` (17 `HEADER`, 4 `LINE`) con `context` vacio
(`business-partner-portal-extraction-field-fixed-seed.data.ts:3`), una sola vez
(BR-BPP-EXTRACTION-FIELD-003).

**Reconciliacion de los `CUSTOM`.** Un servicio compara las definiciones activas de campos personalizados de
la cabecera y de la linea de la factura de compra con las filas `CUSTOM` y las deja iguales
(BR-BPP-EXTRACTION-FIELD-001 y -002). Una clave activa en cabecera y linea produce dos filas, una por
`scope`. Las filas `FIXED` no se leen ni se tocan. Se ejecuta:

- en el arranque de la aplicacion;
- ante cada evento `tools.customFieldDefinition.created|updated|deleted` y
  `tools.customFieldGroup.created|updated|deleted` (un cambio de grupo cuenta: sus `entityTypes` deciden si la
  definicion aplica a la cabecera o a la linea).

El borrado de una fila `CUSTOM` inactiva lo hace la reconciliacion, no un usuario, y arrastra las filas de
los tres niveles de perfil que apuntan a ella (BR-BPP-EXTRACTION-FIELD-004; ver "Perfiles de extraccion").
Una clave personalizada igual a un codigo `FIXED` del mismo `scope` no es un conflicto: son campos
distintos (un valor fijo es una columna de la factura y uno personalizado vive en el almacen de campos
personalizados) y el indice unico incluye `origin`. Reglas del catalogo `tools` que respeta:
`BR-TOOLS-CUSTOM-FIELD-001` y `BR-TOOLS-CUSTOM-FIELD-004`.

**Edicion desde el panel.** El listado no tiene boton de alta ni accion de borrado; el dialogo de edicion
muestra `scope`, `code` y `origin` deshabilitados y deja editable solo `context`.

**Consulta para la extraccion.** `BusinessPartnerPortalExtractionFieldContextService.main(scope, origin, codes)` devuelve
un `Map<code, context | null>` con los registros encontrados para ese `scope` y `origin`: un codigo sin fila no aparece en el
mapa y un `context` nulo se devuelve tal cual, de modo que quien consulta trata ambos casos igual. Con una lista de
codigos vacia devuelve un mapa vacio sin consultar.

## Perfiles de extraccion

Un perfil de extraccion afina, para cada campo del diccionario, como se extrae: si es obligatorio
(`isRequired`), un `context` propio que se suma a la explicacion del campo y la lista de valores admitidos
(`admittedValues`). Se configura en tres niveles, cada uno en su modulo:

| Nivel     | Modulo                          | Propietario                   | Donde se administra                          |
| --------- | ------------------------------- | ----------------------------- | -------------------------------------------- |
| Global    | `extraction-template-field`     | ninguno                       | su propio listado                            |
| Sociedad  | `legal-entity-extraction-field` | `legalEntityId`               | cuadricula `extractionFields` de la sociedad |
| Proveedor | `partner-extraction-field`      | `businessPartnerId`           | cuadricula `extractionFields` del proveedor  |

**Unicidad y herencia.** Una fila por propietario y campo, el campo del diccionario y el propietario
inmutables tras el alta, y el calculo del perfil efectivo (la fila mas concreta gana entera, sin mezclar
columnas ni sumar contextos): BR-BPP-PARTNER-EXTRACTION-FIELD-001 y BR-BPP-PARTNER-EXTRACTION-FIELD-002. Los
indices unicos son `bpp_le_extraction_field_owner_field` y `bpp_partner_extraction_field_owner_field` (en el
nivel global, una fila por campo). `context` y `admittedValues` son nullables; un `admittedValues` nulo o
vacio significa que no se declara restriccion.

**Perfil efectivo.** `BusinessPartnerPortalExtractionProfileService.main(invoiceId)` calcula, para una factura, las
entradas de configuracion que aplican, leyendo la sociedad (`legalEntityId`) y el proveedor (`businessPartnerId`)
de su cabecera. Es de solo lectura. Detalles de implementacion:

- Cada entrada devuelve aparte el `context` del diccionario (`dictionaryContext`) y el de la fila ganadora
  (`profileContext`); decidir como se combinan es cosa de quien consume el perfil.
- `admittedValues` nulo se devuelve como lista vacia, de modo que quien consulta trata un solo caso vacio.
- Un campo sin fila en ningun nivel no aparece en el resultado.
- Las entradas salen ordenadas por `scope`, luego por `code` y luego por `origin` (un mismo `code` puede
  existir como `FIXED` y como `CUSTOM`).
- Con `businessPartnerId` nulo no se lee el nivel proveedor y con `legalEntityId` nulo no se lee el nivel
  sociedad (ambos son nulos hasta identificar la factura, BR-BPP-PURCHASE-INVOICE-HEADER-059); con ambos
  nulos solo aplica el nivel global. Una factura inexistente propaga el error de no encontrada.

**Prefill como guia.** Al dar de alta una fila desde la cuadricula de una sociedad o de un proveedor, al elegir el
campo del diccionario el formulario propone `isRequired`, `context` y `admittedValues` a partir del nivel
inmediatamente superior: la fila global para una sociedad; para un proveedor, la fila de la primera sociedad
asociada que tenga una para ese campo y, si no la hay, la fila global. Solo ocurre en modo `new` y solo rellena
el formulario (BR-BPP-PARTNER-EXTRACTION-FIELD-002).

**Borrado.** Ninguna API ni panel borra masivamente filas por campo del diccionario: el borrado en bloque lo
hace la reconciliacion de los campos `CUSTOM` (ver "Extraction Field Dictionary"). Una fila suelta se borra
por id desde su cuadricula. El borrado de una sociedad o de un proveedor no limpia sus filas de configuracion;
nunca se leen para una factura cuya sociedad o proveedor es otro.

## Dependencies

### Uses (imports from)

- **iam/tenant**: identidad del partner (`business-partner.tenantId`, `partner-address.tenantId`, `partner-contact.tenantId`).
- **iam/account**: cuenta de portal de un contacto (`partner-contact.accountId`, avoidConstraint: true).
- **fiscal/position**: Posicion fiscal de compras por defecto de `business-partner` (`purchasesFiscalPositionId`) y posicion fiscal de cada `purchase-invoice-header` (`fiscalPositionId`, editable por factura), ambas con `avoidConstraint: true`.
- **fiscal/tax**: Impuesto del catalogo asignado a cada impuesto leido de una linea de factura (`purchase-invoice-position-tax.taxId`) y de una fila del desglose (`purchase-invoice-tax-breakdown.taxId`), nullable, `avoidConstraint: true`.
- **common/country**: Pais de la direccion legal de `legal-entity` y de `partner-address` (avoidConstraint: true).
- **common/administrative-area-level-1**: Estados/provincias de la direccion de `legal-entity` y de `partner-address` (avoidConstraint: true).
- **common/administrative-area-level-2**: Condados/distritos, mismo modulo y misma relacion.
- **common/administrative-area-level-3**: Municipios/localidades, mismo modulo y misma relacion.
- **common/lang**: idioma de `legal-entity-contact` (`langId`).
- **tools/mailbox**: buzon de recepcion de `legal-entity` (`mailboxId`, FK real que restringe el borrado, BR-TOOLS-MAILBOX-005); ademas `tools` aporta campos personalizados, claves de configuracion (key-value) y semillas.
- **automation/state-machine-state** y **automation/state-machine-history**: estado e historial de la factura (`@bridges/automation`); el motor de reglas de `automation` evalua las dos tablas de reglas.
- **storage-account**: almacenamiento privado de los ficheros de `supplier-document` y URL firmada (`@bridges/storage-account`).
- **sap-integration**: cola de pull de `BusinessPartner` (`@bridges/sap-integration`, ver *SAP Supplier Projection*).

> Las cuatro dependencias hacia `common/*` (`country` y `administrativeAreaLevel1/2/3`) estan activas
> en `legal-entity` y en `partner-address` (mismas cuatro relaciones).

### Planned (not yet declared)

- Ninguna dependencia pendiente. La referencia nullable a `fiscal/tax` desde el desglose de impuestos de la
  factura (antes prevista como T-127) ya esta declarada (`purchase-invoice-tax-breakdown.module.yaml`, `taxId`).

### Used by (potential consumers)

- Las extensiones de cliente, a traves de los puertos y adaptadores de `@bridges/business-partner-portal`
  (envio, archivado, campos personalizados de factura) y del evento `businessPartnerPortal.purchaseInvoiceHeader.extracted`.
- `sap-integration`, que entrega las filas del pull de `BusinessPartner` por el puerto `sap-pull`.

## Technical Notes

### Aggregate Roots

- `BusinessPartnerPortalBusinessPartner` - Root principal
- `BusinessPartnerPortalPaymentMethod` - Catalogo independiente
- `BusinessPartnerPortalPurchaseInvoiceHeader` - Documento de compra
- `BusinessPartnerPortalSupplierDocument` - Documento RECIBIDO en bruto (canales EMAIL/MANUAL/PORTAL)
- `BusinessPartnerPortalLegalEntity` - Sociedad de la holding (configuracion)

### Comportamiento declarado en el YAML y no aplicado por el codigo

Declarado como intencion; ningun handler ni pantalla lo hace cumplir hoy (comprobado en
`partner-payment-method/` y `partner-address/application/`, sin coincidencias de `isPrimary`):

- Un solo `partner-payment-method` por partner con `isPrimary = true`.
- `accountNumber` requerido cuando `paymentMethod.isAccountNumberRequired`, y `routingNumber` o `swiftCode`
  cuando `isRoutingInfoRequired` (`partner-payment-method.module.yaml:73`).
- Una sola `partner-address` por partner con `isPrimary = true`.
- `deletedAt` (borrado logico): el YAML lo declara como columna en casi todos los modulos, pero ningun codigo
  de `@app/business-partner-portal` lo escribe ni lo filtra; los borrados son fisicos
  (`business-partner-portal-delete-business-partner-by-id.service.ts:19`).

### Indices Importantes

| Modulo                    | Campo                 | Tipo   | Proposito                  |
| ------------------------- | --------------------- | ------ | -------------------------- |
| business-partner          | externalId            | index  | Sync ERP                   |
| business-partner          | tin / tinKeys         | index  | Busqueda por CIF (`tinKeys` GIN) |
| business-partner          | email                 | index  | Busqueda por email         |
| partner-contact           | accountId             | unique | Relacion 1:1 con iam/account |
| partner-contact           | email                 | index  | Busqueda por email         |
| partner-contact           | lastName              | index  | Busqueda por apellido      |
| purchase-invoice-header   | invoiceNumber         | unique | Identificacion interna     |
| purchase-invoice-header   | supplierInvoiceNumber | index  | Referencia proveedor       |
| purchase-invoice-header   | externalId            | index  | Sync ERP                   |
| purchase-invoice-header   | issues                | index  | GIN `bpp_pur_inv_hdr_issues` |
| supplier-document         | documentNumber        | unique | Referencia documento       |
| supplier-document         | purchaseInvoiceHeaderId | unique | Vinculo 1:1 con la factura |
| supplier-document         | status                | index  | Filtros por estado         |
| supplier-document         | externalDocumentId    | index  | Callback sistema externo (declarado, sin uso) |
| supplier-document         | fileHash              | index  | Deteccion duplicados       |
| supplier-document         | errorCode             | index  | Analisis errores           |
| legal-entity              | code                  | unique | Clave de negocio del portal |
| legal-entity              | mailboxId             | unique | Un buzon por sociedad      |
| legal-entity              | externalId            | index  | Codigo de sociedad SAP     |
| legal-entity              | name                  | index  | Busqueda por nombre        |
| legal-entity              | tin                   | index  | Busqueda por NIF/CIF       |

> `business-partner` no tiene `code` ni `name`: la identidad vive en el `IamTenant` hijo (`tenant.code`,
> `tenant.name`, ver `business-partner-form.component.ts:113-197`).

### Excluded Operations

Cada modulo declara sus `excludedOperations` en su `*.module.yaml`; no hay una lista comun. Todos excluyen
`count`, `getRaw`, `max`, `min`, `sum`, `updateAndIncrement` y `upsert`. `update` (masivo) esta excluido en
`business-partner`, `extraction-field`, `legal-entity`, `partner-address`, `partner-payment-method`, `payment-method`,
`purchase-invoice-*` y `supplier-document`; `delete` (masivo) en esos mismos y en `legal-entity-contact`.
Lo que un modulo excluye de REST, GraphQL o UI se lee en su YAML.

### Security

- OAuth habilitado en todos los modulos (`hasOAuth: true`)
- Auditing habilitado (`auditing.isActive: true`) salvo en `purchase-invoice-trace`
- Sin multi-tenancy (`hasTenant: false`) salvo en `partner-contact` (`hasTenant: true`); `partner-address`
  y `supplier-document` llevan `tenantId` como columna propia, y solo `supplier-document` declara API de tenant

### Varchar Lengths (Byte-Optimized)

| Longitud | Uso en este contexto                  |
| -------- | ------------------------------------- |
| 11       | swiftCode (ISO 9362; limite del texto en claro, la columna es `text` por ser `encrypted`) |
| 16       | externalCompanyCode                   |
| 34       | iban (ISO 13616; limite del texto en claro, la columna es `text` por ser `encrypted`) |
| 64       | codes, externalId, phone, postalCode, tin, routingNumber (limite del texto en claro, columna `text`) |
| 128      | names, email, labels, expenseCategory, accountNumber (limite del texto en claro, columna `text`) |
| 255      | addressLine1, addressLine2            |
| 510      | description (lineas factura)          |
| 1022     | website                               |

### Decimal Precision

| Campo          | Precision   | Uso                          |
| -------------- | ----------- | ---------------------------- |
| Money amounts  | [12, 2]     | Importes monetarios estandar |
| Tax/Discount % | [5, 2]      | Porcentajes (0.00 - 100.00)  |
| Quantity       | [10, 4]     | Cantidades con fracciones    |
| Coordinates    | [9, 7] / [10, 7] | Lat/Lng (`partner-address`) |

## API Patterns (Expected)

La API es la generada por Aurora con el prefijo del BC: GraphQL `businessPartnerPortal<Operacion><Agregado>`
(por ejemplo `businessPartnerPortalFindSupplierDocumentById`, `businessPartnerPortalCreateSupplierDocument`)
y REST `POST|DELETE business-partner-portal/<modulo>/<operacion>` (por ejemplo
`business-partner-portal/supplier-document/upload-files`), no el estilo de recursos
`GET /business-partners/:id`.

### GraphQL Resolvers

Operaciones adicionales de `supplier-document` declaradas en el YAML e implementadas
(`supplier-document.module.yaml:303-321`): `uploadFiles` (back office y variante `tenant/`), `validate`,
`reject`, `recover` y las lecturas `tenant/paginate` y `tenant/find-by-id`. No existe una operacion de
reintento de procesamiento (`retrySupplierDocument`). Operaciones adicionales de la cabecera de factura:
`transition`, `force-duplicate`, `accept-review`, `reprocess`, `release-hold`, `preview`, `save` y
`download-supplier-document` y `report-erp-status`. De la sociedad: `test-mailbox-connection`, `test-archive-connection` y
`get-archiving-status`.

### Webhook Endpoints

Intencion declarada, no construida: una notificacion de fin de procesamiento de un sistema externo
(webhook) que rellenaria `externalDocumentId` y `externalProcessingStatus`. Ningun `additionalApi`, controlador
ni oyente de webhook existe hoy en `backend/src/@api/business-partner-portal` ni en
`backend/src/@app/business-partner-portal`; las menciones que quedan estan en las descripciones de los
campos del YAML.

### REST Endpoints

Ver arriba: las rutas son `business-partner-portal/<modulo>/<operacion>`. La descarga firmada del documento
de una factura es `business-partner-portal/purchase-invoice-header/download-supplier-document`.

## Catálogo por defecto de formas de pago

`BusinessPartnerPortalPaymentMethodCatalogSeeder` siembra el catálogo de `payment-method` al arrancar, **solo si la tabla está vacía**, en una única transacción y con ids fijos (uuidv5).

- **17 filas**: 8 `OUTGOING` (pagos a proveedores) y 9 `INCOMING` (cobros a clientes). Datos en `business-partner-portal-payment-method-catalog-seed.data.ts`, dentro de `backend/src/@app/business-partner-portal/shared/services/`.
- **Sin campo de país, a propósito**: la mayoría de métodos son multipaís. Los locales nombran su país en la `description` (Confirming: España; RiBa: Italia; Multibanco: Portugal).
- **Bizum y MB WAY quedan fuera a propósito**: son métodos de consumidor / P2P y el portal es B2B.
- **Stripe solo `INCOMING`**: es una pasarela de cobro, no un medio con el que se pague a proveedores.
- **Tras la primera siembra la instalación es la dueña de los datos**: una ampliación futura de la lista por defecto no llega a instalaciones que ya tienen filas.

## Future Considerations

1. **Pagos**: Modulo de payment-transaction para registrar pagos individuales
2. **Notificaciones**: Alertas de vencimiento y recordatorios de pago (los avisos actuales son los de
   `legal-entity-contact.notificationTypes`)
3. **Reporting**: Aging reports, balance statements, metricas de procesamiento OCR
4. **Multi-currency**: Exchange rates y conversion automatica
5. **Approval workflows**: Flujos de aprobacion para purchase invoices (PRD seccion 6, preparacion del
   evolutivo de aprobacion)
6. **Document versioning**: Multiples versiones de un mismo documento si se rechaza y reenvía
7. **Validaciones de upload de `supplier-document`** aun no construidas (la subida valida hoy solo el tipo
   de contenido, ver *Flujo de recepcion y extraccion*):
   - **Formato**: TIFF y el recorte exacto de tipos que el producto decida
   - **Tamaño**: tope por archivo (hoy el tope lo fija `APP_MAX_FILE_SIZE_UPLOADED` en la ingesta de buzon)
   - **Antivirus**: Escaneo del archivo subido antes de aceptarlo
   - **Proveedor**: Restringir el alta a partners de tipo SUPPLIER/VENDOR
8. **Webhook de sistema externo**: declarar el `additionalApi` de tipo webhook para recibir la notificacion
   de fin de procesamiento (hoy no existe en el esquema)
