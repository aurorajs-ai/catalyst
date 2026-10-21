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
| `business-partner`        | BusinessPartnerPortalBusinessPartner         | Entidad central de socios comerciales. Datos maestros: identificacion, clasificacion (CUSTOMER/SUPPLIER/VENDOR/AFFILIATE/PARTNER), limite de credito, terminos de pago. Punto de integracion ERP via `externalId`. `tinKeys` (calculado por el sistema) guarda las claves de comparacion del `tin`.                                                                    |
| `partner-contact`         | BusinessPartnerPortalPartnerContact          | Personas de contacto asociadas a cada partner. Nombre, cargo, departamento, email, telefono, idioma preferido. Soporta contacto primario por partner. Relacion 1:1 opcional con iam/user para acceso al portal (`isUser`, `userId`).                                                  |
| `partner-address`         | BusinessPartnerPortalPartnerAddress          | Direcciones fisicas de partners. Tipos: BILLING, SHIPPING, OFFICE, WAREHOUSE, HEADQUARTERS, OTHER. La direccion de facturacion del partner es la direccion de tipo `BILLING`. Integracion con common/country y divisiones administrativas. Soporte geocodificacion. `externalId` guarda el id de la direccion en SAP (NULL cuando se crea a mano). Se crean y editan desde el detalle de `business-partner` (relacion `addresses`, grid embebido como `partner-contact`). |
| `payment-method`          | BusinessPartnerPortalPaymentMethod           | Catalogo maestro de formas de pago disponibles. Tipos: ELECTRONIC (push), CASH, CHECK, CARD, WIRE, DIRECT_DEBIT (pull, domiciliacion), DIGITAL_WALLET, OTHER. Direccion (`direction`, obligatoria, sin valor por defecto): INCOMING (forma usada para cobrar a los partners) u OUTGOING (forma usada para pagar a los partners). Define requisitos (cuenta, routing) y capacidades (recurrente). |
| `partner-payment-method`  | BusinessPartnerPortalPartnerPaymentMethod    | Formas de pago de cada partner, usadas tanto para cobrarle como para pagarle. Vincula partner con payment-method y almacena credenciales: numero cuenta, IBAN, SWIFT, titular, banco. Soporte multi-moneda. |
| `purchase-invoice-header` | BusinessPartnerPortalPurchaseInvoiceHeader   | Facturas de compra recibidas de proveedores. Incluye numero factura proveedor (`supplierInvoiceNumber`), sociedad receptora (`legalEntityId`), posicion fiscal (`fiscalPositionId`, de `fiscal/position`), forma de pago impresa en la factura (`paymentMethodLabel`, NULL cuando la factura no muestra forma de pago o la extraccion no la detecta) y su entrada del catalogo (`paymentMethodId`, solo formas OUTGOING, NULL si el texto no coincide), fecha de registro (`registrationDate`) y una copia congelada de los datos fiscales del proveedor y de la sociedad tal como constan en la factura (`supplier*`, `legalEntityLegalName`, `legalEntityTin`). `externalId` guarda el identificador de acuse que devuelve el adaptador de envio al confirmar el envio (para ACME, el id de la factura en la app de BTP; NULL hasta el envio; ver *Purchase Invoice Sending*). Importes en la moneda leida de la factura (`currencyCode`, sin valor por defecto), sin conversion de moneda. El estado actual (`stateId`) lo gobierna la maquina de estados (ver *Purchase Invoice Lifecycle*). `meta` (jsonb) es el plan B para campos no estandar: nada lo lee ni lo escribe mientras los campos personalizados sean el camino activo. `hasManualTaxAmounts` indica si las cuotas del desglose son manuales o automaticas (la extraccion lo pone a `true`). `extractedData` (jsonb, `readOnly`) es la instantanea estructurada de lo que extrajo el pipeline, `{ header, positions[], taxBreakdowns[], extraFields[] }`, donde `extraFields` lista los campos extra que devolvio el OCR (`name`, `value`, `confidence`; ausente en las instantaneas anteriores, que se leen como sin valor del paso 1 para ningun campo personalizado) y cada fila (cabecera, posicion, impuesto de posicion y desglose) lleva un objeto hermano `confidence` con la confianza del OCR (0 a 1) de cada valor copiado del OCR, o `null` si el OCR no dio ninguna o el valor se calculo, dedujo o fijo sin leerlo: solo la escribe la extraccion y cualquier paso intermedio del pipeline, nunca la revision humana; el OCR en bruto sigue en `supplier-document.ocrData`. La pantalla de revision se describe en *Purchase Invoice Review*.                                                                                                                     |
| `purchase-invoice-position` | BusinessPartnerPortalPurchaseInvoicePosition | Lineas de detalle de facturas de compra. Incluye categoria de gasto (`expenseCategory`) para clasificacion contable, sus impuestos como registros hijos (`taxes`, `purchase-invoice-position-tax`) y `meta` (jsonb), almacen de reserva para atributos no estandar de cada cliente que el core nunca lee ni escribe. Sin endpoints de escritura: solo la escribe el guardado de la revision y la extraccion (por servicios). |
| `purchase-invoice-position-tax` | BusinessPartnerPortalPurchaseInvoicePositionTax | Impuestos de una linea de factura de compra, tal como constan en la factura en papel (IVA, retencion, suplido...). La factura es un documento historico: cada registro conserva el texto (`label`), el porcentaje (`percentage`) y el importe (`amount`) impresos, aunque no coincidan con el catalogo. `taxId` es una FK nullable, sin restriccion (`avoidConstraint`), a `fiscal/tax`: NULL cuando el impuesto leido no coincide con el catalogo (todavia) y un revisor puede asignarlo despues sin tocar los datos leidos. Un suplido es un impuesto cuya entrada del catalogo tiene categoria `PASS_THROUGH`; la linea no tiene bandera propia. Sin endpoints de escritura: solo la escribe el guardado de la revision y la extraccion (por servicios). |
| `purchase-invoice-tax-breakdown` | BusinessPartnerPortalPurchaseInvoiceTaxBreakdown | Desglose de impuestos de la factura: una fila por impuesto con base y cuota. Sin endpoints de escritura: solo la escribe el guardado de la revision y la extraccion (por servicios). |
| `supplier-document`       | BusinessPartnerPortalSupplierDocument        | Documento RECIBIDO en bruto (PDF/imagen), antes de procesar. Llega por uno de tres canales (`receptionChannel`): EMAIL (buzon de una sociedad, sin identificar), MANUAL (alta a mano en back office, sin identificar) o PORTAL (proveedor autenticado, con supplier y tenant desde el alta). `tenantId`/`businessPartnerId` son opcionales hasta identificar el documento; `legalEntityId` referencia la sociedad receptora. Trackea ciclo completo: recepcion, envio a procesamiento OCR/ERP externo, vinculacion con purchase-invoice-header resultante.                                                         |
| `legal-entity`            | BusinessPartnerPortalLegalEntity             | La "Sociedad" del PRD ACME: compania de la holding que recibe facturas de proveedor. Tabla de configuracion (sin tenant, sin sincronizacion ERP mas alla del cruce por `externalId`). Codigo de sociedad SAP (`externalId`), proveedor de correo del buzon (`mailboxProvider`: `MICROSOFT_365` o `IMAP`), buzon de recepcion (`mailboxAddress`) y sus credenciales cifradas (`mailboxCredentials`). El indicador `isConfigurationComplete` (calculado por el backend) marca si `externalId`, `mailboxProvider`, `mailboxAddress` y `mailboxCredentials` estan completos, y el job de ingesta lo pone a `false` si el buzon rechaza las credenciales (ver *Ingesta de buzones*); el job omite las sociedades incompletas. La pantalla de detalle prueba la conexion del buzon con la configuracion guardada (`test-mailbox-connection`). Sin SFTP: fuera del alcance de este modulo. `countryId` y `administrativeAreaLevel1/2/3Id` son relaciones many-to-one hacia `common/country` y `common/administrative-area-level-1/2/3`, sin restriccion FK (`avoidConstraint`). |
| `extraction-field` | BusinessPartnerPortalExtractionField | Diccionario de extraccion: un registro por campo que la extraccion puede leer, identificado por `(scope, origin, code)`. Los campos de factura (`FIXED`) los siembra el sistema una vez; los campos personalizados (`CUSTOM`) se reconcilian con las definiciones activas de `tools`. Solo `context` es editable; sin alta ni baja desde API ni panel. |
| `extraction-template-field` | BusinessPartnerPortalExtractionTemplateField | Nivel global de los perfiles de extraccion: una fila por campo del diccionario con `isRequired`, `context` propio y `admittedValues`. Sin propietario; se administra desde su propio listado. Ver "Perfiles de extraccion". |
| `legal-entity-extraction-field` | BusinessPartnerPortalLegalEntityExtractionField | Nivel sociedad de los perfiles de extraccion: la configuracion de un campo del diccionario para una sociedad (`legalEntityId`). Se administra desde la cuadricula `extractionFields` del detalle de la sociedad. |
| `partner-extraction-field` | BusinessPartnerPortalPartnerExtractionField | Nivel proveedor de los perfiles de extraccion: la configuracion de un campo del diccionario para un proveedor (`businessPartnerId`). Se administra desde la cuadricula `extractionFields` del detalle del proveedor. |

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

> **Nota (addresses)**: el bloque `ADDRESSES (1:N)` de este diagrama esta activo. `business-partner`
> declara la relacion `addresses` (one-to-many hacia `partner-address` por `businessPartnerId`) y el
> detalle del partner la muestra como grid embebido con alta y edicion, igual que `contacts`. La
> direccion de facturacion del partner es la direccion de tipo `BILLING`. `partner-address` tiene
> `hasTenant: false` pero `tenantId` obligatorio: el formulario embebido lo toma del `tenantId` del
> partner padre.

## Key Business Rules

### Partner Management

- **Unicidad de codigo**: Cada partner tiene un `code` unico que no puede cambiar una vez asignado
- **Integracion ERP**: Campo `externalId` permite vincular con ID del partner en sistema origen
- **Contacto primario**: Solo un contacto por partner puede tener `isPrimary=true`
- **Direccion primaria**: Solo una direccion por partner deberia tener `isPrimary=true` (regla de
  dominio del modulo `partner-address`). El codigo generado aun no la hace cumplir: ningun handler
  la comprueba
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
configurable del BC `automation` (PRD ACME F9 y seccion 3). `stateId` es `readOnly`: ninguna creacion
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
| Extension en curso (`EXTENSION_IN_PROGRESS`) | `ENTRY`       | La factura espera al paso 2 de extraccion (ver *Extraction Step 2*) |
| Extension fallida (`EXTENSION_FAILED`)     | `REVIEW`        | El paso 2 agoto sus intentos; emite el aviso `INVOICE_IN_REVIEW`; dos salidas manuales excluyentes |
| En revision (`IN_REVIEW`)                  | `REVIEW`        | Emite el aviso `INVOICE_IN_REVIEW`                            |
| Bloqueada - sin proveedor (`BLOCKED_WITHOUT_SUPPLIER`) | `REVIEW` | Tiene su propio aviso (`BLOCKED_WITHOUT_SUPPLIER`)    |
| Duplicada (`DUPLICATE`)                    | `REVIEW`        | Tiene su propio aviso (`DUPLICATE_INVOICE`)                   |
| Retenida (`HELD`)                          | `WAITING`       | Sale por vencimiento (automatica) o liberacion manual         |
| Lista para envio (`READY_TO_SEND`)         | `READY_TO_SEND` | Minimo no eliminable; al entrar se encola el envio (ver *Purchase Invoice Sending*) |
| Pendiente de aprobacion (`PENDING_APPROVAL`) | `WAITING`     | Reservado: ninguna transicion entra ni sale                   |
| Enviada a SAP (`SENT_TO_SAP`)              | `SENT`          | Minimo no eliminable                                          |
| Error de envio (`SEND_ERROR`)              | `ERROR`         | Minimo no eliminable; emite el aviso `SAP_SEND_ERROR`; sale por reintento manual (ver *Purchase Invoice Sending*) |
| Archivada (`ARCHIVED`)                     | `ARCHIVED`      | Minimo no eliminable; estado final                            |

- El registro de arranque (`BusinessPartnerPortalPurchaseInvoiceHeaderStateMachineRegistration`)
  asegura la maquina, las categorias y el conjunto minimo en cada arranque y siembra una sola vez
  el resto de estados y transiciones; despues pertenecen al cliente.
- Ninguna transicion se siembra con roles: una transicion manual no la puede ejecutar nadie hasta
  que un administrador le asigne roles. Las automaticas ignoran los roles.
- `Pendiente de aprobacion` existe pero nada lo activa: es el punto de gate previo al envio a SAP
  que usara el evolutivo de aprobacion.
- Los dos estados del paso 2 y sus cinco transiciones forman parte de la configuracion inicial. Las
  automaticas son `EXTRACTED` a `EXTENSION_IN_PROGRESS`, `EXTENSION_IN_PROGRESS` a `EXTRACTED` y
  `EXTENSION_IN_PROGRESS` a `EXTENSION_FAILED`; las manuales, que salen de `EXTENSION_FAILED`, son a
  `EXTENSION_IN_PROGRESS` (reprocesar solo el paso 2) y a `EXTRACTED` (corregir a mano y volver a
  identificar). Una maquina que ya existia las recibe de la migracion
  `add-purchase-invoice-extension-states`, idempotente y sin roles.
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
- La factura nace en `RECEIVED`. Tras confirmar la transaccion se guardan, por `key`, los valores extraidos
  que casan con una definicion activa de campo personalizado de la cabecera (las de linea las completa un
  oyente de cliente; los nombres que se piden al OCR son las `key` de las definiciones activas de cabecera
  y linea, el nucleo no nombra ninguno), y despues se emite y se espera el evento
  `businessPartnerPortal.purchaseInvoiceHeader.extracted` (se invoca a todos los oyentes y se espera con
  `Promise.allSettled`); las extensiones de cliente lo escuchan con el decorador
  `BusinessPartnerPortalOnPurchaseInvoiceExtracted` (`suppressErrors: false`) para completar
  campos no estandar. Despues la factura pasa a `EXTRACTED` y, si el documento era `DOUBTFUL` o un
  oyente fallo, a `IN_REVIEW`; el fallo de un oyente se escribe en la traza
  (`EXTRACTION_HANDLER_ERROR`) (BR-BPP-PURCHASE-INVOICE-HEADER-015). Una factura que llega a
  `EXTRACTED` sin duda ni fallo de oyente pasa por la identificacion (ver abajo).
- La direccion del proveedor leida por el OCR (`VendorAddress` de Azure) se escribe en
  `supplierAddressLine1/2`, `supplierCity`, `supplierPostalCode`, `supplierProvince` y
  `supplierCountryCode`, cada campo cortado a la longitud de su columna. `supplierCountryCode` solo
  se escribe cuando el valor leido son exactamente dos letras (se guarda en mayusculas); cualquier
  otro valor lo deja a `NULL`. La copia desde el maestro nunca toca estos campos.

#### Purchase Invoice Identification

La identificacion asigna proveedor (`businessPartnerId`) y sociedad (`legalEntityId`) por los CIF de la
factura, copia los datos fiscales de los maestros y decide si la factura sigue, se bloquea o va a
revision. Se compone de pasos que se llaman uno tras otro y deciden siempre desde los datos
actuales, sin marcas de evaluaciones previas. El orden es: resolver, reglas de identificacion de
proveedor, decision del paso 2 (solo en la primera pasada) y, con la factura ya identificada,
comprobacion de campos obligatorios, reglas de negocio, veredicto, control de duplicados y validacion
fiscal. Se parte en dos mitades: la primera (resolver, reglas de identificacion y decision del paso 2)
y `resume` (comprobacion de campos obligatorios y todo lo que sigue). Cada pasada ejecuta la primera y,
salvo que se haya pausado, la segunda en la misma llamada; el job del paso 2 ejecuta solo la segunda.

- **Pausa de la primera pasada**: cuando el paso 2 hace falta, una transaccion escribe la traza
  `EXTRACTION_STEP_TWO_REQUESTED` (resultado del resolver, si una regla asocio proveedor y los motivos)
  y mueve la factura a `EXTENSION_IN_PROGRESS`. `resume` lee esa traza para reconstruir la entrada del
  veredicto, sin repetir el resolver (que pisaria los CIF leidos al copiar los maestros) ni la tabla de
  identificacion; sin traza falla de forma visible.
- **Campos obligatorios**: en cada pasada, antes de las reglas de negocio, los campos `isRequired` del
  perfil efectivo se comparan con los valores actuales de la factura (columnas, posiciones y valores
  personalizados; un campo de linea falta si cualquier posicion lo tiene vacio). Si falta alguno, la
  factura pasa a `IN_REVIEW` con la traza `REQUIRED_EXTRACTION_FIELDS_MISSING`, en la misma
  transaccion, y la identificacion termina. El guardado manual no lo ejecuta.

- **Resolver**: asigna ids y copia datos del maestro en una sola transaccion con sus lineas de traza.
  Nunca mueve la factura ni envia avisos; devuelve un resultado (`outcome`) que es la unica entrada del
  veredicto.
- **Reglas**: entre el resolver y el veredicto se evalua la factura en el motor de reglas, en dos
  tablas con este orden fijo (lo fija el portal, no la prioridad de las reglas, que es por entidad):
  1. **Identificacion de proveedor**
     (`BusinessPartnerPortalPurchaseInvoiceSupplierIdentificationRulesEngineRegistration`): sin maquina
     de estados, su unica accion es `ASSOCIATE_TO_SUPPLIER` (equivalencia de CIF). Se evalua primero y
     confirma antes de que empiece la tabla de negocio, de modo que las reglas de negocio y el veredicto
     ven el proveedor que eligio.
  2. **Negocio** (`BusinessPartnerPortalPurchaseInvoiceHeaderRulesEngineRegistration`): acciones
     `DELETE`, `APPROVE`, `HOLD`, `FORWARD_PDF` y el `MOVE_TO_STATE` del motor.

  Las dos tablas comparten los campos de factura, los del maestro del proveedor y `SUPPLIER_EXISTS`
  (declarados una vez); `STATE`, la condicion proveedor/sociedad y los campos personalizados son solo de
  la tabla de negocio. Cada evaluacion y su traza se confirman en una transaccion propia; el efecto de
  entrar en el estado final (el aviso de revision), el de un `HOLD` y el reenvio del PDF van despues de
  confirmar la tabla de negocio. Si una `ASSOCIATE_TO_SUPPLIER` asigno proveedor, el veredicto lo ve como
  `ASSIGNED_BY_RULE` y sin discrepancia de CIF; si un `DELETE` de negocio borro la factura, la
  identificacion termina. Una accion de estado (`APPROVE`, `MOVE_TO_STATE`) que saca la factura de
  `EXTRACTED` hace que el veredicto (movimientos y aviso de bloqueo), el control de duplicados y la
  validacion fiscal no actuen sobre ella: solo actuan sobre una factura en `EXTRACTED`. Es intencionado;
  quien configura las reglas responde de sus efectos. Tras guardar una correccion manual la factura
  vuelve al motor con las dos tablas, en el mismo orden (identificacion y despues negocio), salvo al
  liberar una factura `BLOCKED_WITHOUT_SUPPLIER`, donde la identificacion completa ya las incluye, una
  vez cada una.
- **Veredicto**: sin proveedor la factura pasa a `BLOCKED_WITHOUT_SUPPLIER` y se envia el aviso del mismo
  nombre a la sociedad de la factura (gana sobre cualquier otro resultado); varios proveedores o un CIF
  de cliente sin sociedad la mandan a `IN_REVIEW`; en otro caso se queda en `EXTRACTED`. Solo mueve y
  avisa del bloqueo una factura que sigue en `EXTRACTED` (una accion de las reglas puede haberla movido
  ya). Las trazas se escriben antes del movimiento y los avisos despues de confirmarlo; sin sociedad no
  hay avisos. Los movimientos usan la transicion automatica.

**CIF**: se compara con dos claves por valor (mayusculas sin ningun caracter fuera de A-Z y 0-9, y el
mismo valor sin los dos primeros caracteres cuando ambos son letras); dos CIF coinciden si comparten
una clave. Una etiqueta impresa como `RNC` no se elimina: queda como letras. El socio guarda las claves
de su `tin` en `tinKeys` (varchar[], `readOnly`, indice GIN `bpp_business_partner_tin_keys`): los
handlers de crear y actualizar la calculan desde el `tin` resultante (NULL si no hay clave) y nunca la
escribe el cliente. Las facturas bloqueadas y las sociedades se comparan en memoria con la misma funcion.

**Proveedor**: (1) sin proveedor en la factura y con proveedor en el documento (canal PORTAL) se asigna
ese, aunque el CIF leido no coincida; (2) un proveedor asignado se mantiene si su CIF coincide o si el
maestro no tiene CIF; (3) en otro caso se busca por `supplierTin` con un solape de claves (`tinKeys &&`, servido por el indice
GIN) solo entre los socios cuyo `type` contiene `SUPPLIER`: uno se asigna, varios o ninguno dejan `businessPartnerId` a `NULL`. El proveedor
del canal PORTAL y la asignacion manual no filtran por tipo. **Sociedad**: se mantiene si el CIF de
cliente coincide con la asignada; un unico match por CIF de cliente la sustituye; con varios, ninguno o
sin CIF se conserva la asignada, se copian sus datos y el resultado informa del CIF leido.

**Puntos de entrada** (llamadas explicitas; repetir no vuelve a llamar al OCR, y solo la primera pasada y el reproceso llegan al modelo):
1. Al terminar la extraccion, salvo documento `DOUBTFUL` o fallo de oyente (origen `IDENTIFICATION`).
2. Tras cada transicion manual a `EXTRACTED` (origen `RE_IDENTIFICATION`); la operacion devuelve la
   factura como la dejo el veredicto.
3. Al asignar un proveedor a una factura `BLOCKED_WITHOUT_SUPPLIER` con la operacion de actualizacion:
   vuelve a `EXTRACTED` por la arista automatica (sin el control de rol de la transicion manual) y se
   identifica de nuevo.
4. Cuando el maestro crea o actualiza un socio con CIF y tipo `SUPPLIER`: las facturas bloqueadas cuyo
   `supplierTin` coincide se liberan igual; el fallo de una no detiene las demas ni la operacion del
   maestro.
5. Al terminar el job del paso 2: reanuda desde la traza `EXTRACTION_STEP_TWO_REQUESTED` (`resume`).

#### Extraction Step 2

Paso opcional que corre despues de la identificacion de proveedor: un modelo lee los campos del perfil
efectivo de la factura y los campos del diccionario con valor cuya confianza del paso 1 queda por debajo
del umbral. Es un puerto propio del portal (`BusinessPartnerPortalExtractionStepTwoService`) con dos
adaptadores: el de Anthropic (salida estructurada y modo lote opcional) y uno vacio que no responde nada
y deja los valores del paso 1. El punto de composicion `@config/business-partner-portal` cablea el de
Anthropic, que lee `ANTHROPIC_API_KEY` del `.env` cifrado con SOPS y hace fallar el arranque sin ella.

- **Cuando hace falta**: solo en la primera pasada (origen `IDENTIFICATION`) y al reprocesar; la
  re-identificacion nunca llama al modelo. Hace falta si el perfil efectivo tiene algun campo o si un
  campo del diccionario con valor tiene una confianza menor que la clave
  `businessPartnerPortal.extractionStepTwo.confidenceThreshold` (nula = ese disparador apagado).
  Las claves `.model` y `.batchMode` se leen en cada envio.
- **El job** (cola `business-partner-portal-extraction-step-two`) se encola despues de confirmar el
  movimiento a `EXTENSION_IN_PROGRESS`, desde el servicio de entrada en estado, y lleva solo el id de la
  factura: en cada intento arma el contexto desde lo guardado (documento, instantanea, cabecera,
  posiciones, valores personalizados, perfil y opciones activas). En modo lote se aplaza con
  `DelayedError` sin registrar fallo. Un fallo del modelo se reintenta con espera exponencial
  (`BPP_EXTRACTION_STEP_TWO_MAX_ATTEMPTS`, `BPP_EXTRACTION_STEP_TWO_BACKOFF_MS`); agotados los intentos,
  o ante un error irrecuperable (rechazo, respuesta cortada, modelo sin configurar), la factura pasa a
  `EXTENSION_FAILED`.
- **Conciliacion**: en los campos que lee, el valor del paso 2 sustituye al actual solo mientras este
  siga igual al que extrajo el pipeline; si difiere lo escribio una persona y se conserva
  (`KEPT_HUMAN_CORRECTION`). Una respuesta sin el dato es `NOT_FOUND` y nunca escribe. Un campo es
  discrepante cuando el valor del paso 1 y el del paso 2 existen y difieren. Un campo `SELECT` se escribe
  como el id de la opcion activa cuyo codigo es la respuesta; un `MULTISELECT` conserva los codigos
  validos, descarta el resto y lo registra. Cada ejecucion deja una traza `EXTRACTION_STEP_TWO_FIELDS_READ`
  con, por campo (y posicion), el valor y la confianza del paso 1, el del paso 2, el resultado y
  `isDiscrepant`.
- **Escritura**: columnas, valores personalizados, instantanea y traza se confirman en una sola
  transaccion. Si el almacen de valores personalizados rechaza la escritura (un obligatorio de otra
  definicion vacio, un tipo erroneo), no se reintenta: se registra `EXTRACTION_HANDLER_ERROR` con el paso
  `EXTRACTION_STEP_TWO_CUSTOM_FIELD_VALUES`, la factura va a `IN_REVIEW` y la identificacion termina.
- **Salidas de `EXTENSION_FAILED`**: reprocesar (vuelve a `EXTENSION_IN_PROGRESS` y repite solo el paso 2)
  o corregir a mano y volver a `EXTRACTED` (re-identifica). Un encolado fallido se registra como
  `EXTRACTION_HANDLER_ERROR` con el paso `EXTRACTION_STEP_TWO_ENQUEUE` y lleva la factura a
  `EXTENSION_FAILED`.

**Copia desde el maestro y congelacion**: al asignar un proveedor, `supplierLegalName` toma el nombre
del tenant del socio, `supplierTin` su CIF (un CIF nulo en el maestro no borra el de la factura) y
`fiscalPositionId` su `purchasesFiscalPositionId` solo si la factura no tiene posicion; al asignar una
sociedad, `legalEntityLegalName` toma `legalName` o, si no existe, `name`, y `legalEntityTin` su CIF.
En la asignacion manual la copia solo corre si el id cambia a un valor no nulo, gana sobre los valores
`supplier*`/`legalEntity*` del mismo payload y se persiste en la misma transaccion que el resto de la
actualizacion. Cada copia escribe una traza `SUPPLIER_DATA_COPIED` o `LEGAL_ENTITY_DATA_COPIED` con
origen (`IDENTIFICATION`, `MANUAL_ASSIGNMENT`, `RE_IDENTIFICATION`), id asignado y valor anterior y
nuevo de cada campo. Un cambio posterior del maestro no modifica ninguna factura asignada.

**Divergencia PORTAL**: si el proveedor del canal se asigna y el CIF leido existe y no coincide con el del
proveedor, se envia el aviso `SUPPLIER_TIN_MISMATCH` a los contactos de la sociedad suscritos y se escribe
una traza `SUPPLIER_TIN_MISMATCH` con ambos CIF; la factura no cambia de estado por ello. Un CIF de
cliente sin sociedad escribe `CUSTOMER_TIN_WITHOUT_LEGAL_ENTITY` con el CIF leido.

#### Purchase Invoice Sending

An invoice that enters a state of category `READY_TO_SEND` is sent to the ERP of the installation by a
queue job, one invoice per call. The trigger is the **category**, not a state code, so a client-configured
ready state sends too; every path that moves an invoice (pipeline, hold release, rules engine, manual
transition) reaches it through the state-entered service, after the move commits. A client-configured
ready state needs automatic edges to `SENT_TO_SAP` and `SEND_ERROR`, because the worker moves the invoice
through them; without them the final move is rejected (the call already happened, and a repeat is
idempotent in BTP).

- **Port**: `IBusinessPartnerPortalPurchaseInvoiceSender` (token `BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_SENDER`,
  in `@bridges/business-partner-portal/purchase-invoice-sending`) receives a neutral, fully loaded snapshot
  (header, supplier and legal entity references, lines with taxes and custom values, tax breakdown, and an
  `isWithholding` flag per tax row that the portal resolves from the fiscal catalog) and returns an
  acknowledgement. It fails with `BusinessPartnerPortalPurchaseInvoiceSendError`: `TRANSPORT` (a retry can
  help) or `REJECTED` (it cannot).
- **Adapters**: the composition point `@config/business-partner-portal` binds ONE adapter by code. The
  product binds the empty adapter (a simulated send: no network, a unique synthetic id), so the whole flow
  runs without an ERP. ACME binds the BTP adapter of the `acme` BC (`@app/acme` + `@bridges/acme`, not
  mirrored by the packager), which needs `ACME_BTP_INVOICE_URL`, `ACME_BTP_TOKEN_URL`, `ACME_BTP_CLIENT_ID`
  and `ACME_BTP_CLIENT_SECRET` and fails the boot naming the missing ones.
- **The job** (queue `business-partner-portal-purchase-invoice-send`, job id `send-<invoiceId>`) acts only
  while the stored state is still of category `READY_TO_SEND`. A repeated enqueue while a job is live is
  absorbed by the deterministic job id; a finished job of an earlier entry is removed before adding, so the
  manual retry is never swallowed. A job that runs again after the invoice left the ready category calls
  nothing and writes nothing.
- **Confirmed send**: in ONE transaction the worker writes the acknowledgement in `externalId`, writes a
  `SENT_TO_ERP` trace row and moves the invoice to `SENT_TO_SAP` (category `SENT`: locked against edition).
  After the commit it emits `businessPartnerPortal.purchaseInvoiceHeader.sentToErp` with
  `{ invoiceId, legalEntityId, externalId }`, which the archiving listener consumes.
- **Failures**: a transport failure (network, timeout, rejected token, HTTP 401 or 5xx) is retried inside the
  job with exponential backoff (`BPP_PURCHASE_INVOICE_SEND_MAX_ATTEMPTS`, default 5, and
  `BPP_PURCHASE_INVOICE_SEND_BACKOFF_MS`, default 2000). A rejection (a BTP `E` message, a 200 without an
  id, any other 4xx, or an invoice without `supplierInvoiceNumber` or `invoiceDate`) is never retried.
  A rejection or the last failed attempt writes a `SEND_FAILED` trace row (kind, HTTP status, BTP messages,
  error name and message; never headers or credentials) and moves the invoice to `SEND_ERROR`, only while
  it is still ready; entering `SEND_ERROR` sends the `SAP_SEND_ERROR` notice. A failed enqueue is traced
  with kind `ENQUEUE` and also ends in `SEND_ERROR`.
- **Retry**: only the manual transition `SEND_ERROR` to `READY_TO_SEND`, whose re-entry enqueues a new job.
  There is no periodic sweep: the seeded automatic edge `SEND_ERROR` to `READY_TO_SEND` stays unused.
- **`externalId` is the acknowledgement of the adapter**: for ACME it is the BTP id, which BTP keys on
  `reference` + supplier + year. Two portal invoices with the same key (a duplicate forced with "forzar
  duplicada") overwrite each other in BTP and may share one `externalId`.
- **BTP mapping** (owned by the adapter): the date is a UTC instant at midnight; a line is `H` when its net
  amount is negative and `S` otherwise, with every amount in absolute value and `referenceInvoice` the
  original supplier invoice number; taxes travel per line without `taxCode`, and a withholding travels as
  one more entry with negative percentage and amount; `assignment` is the line custom value `locator`
  (empty until T-169 defines it) and `pax` is empty.

#### Purchase Invoice Archiving

An invoice the ERP confirmed (category `SENT`) is copied to the archive of its legal entity by a queue
job. The archive copies, never deletes: the stored file and the invoice rows stay where they are.

- **Port**: `IBusinessPartnerPortalPurchaseInvoiceArchiver` (token `BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_ARCHIVER`,
  in `@bridges/business-partner-portal/purchase-invoice-archiving`) has `isEnabled`, `archive(payload)` and
  `testConnection(legalEntityId)`. The payload is neutral: invoice id and date, supplier invoice number,
  the SAP codes (`externalId`) of the supplier and the legal entity, the code of the payment method (null
  when the invoice has none) and the bytes of the original document. `archive` returns the `remotePath`
  or fails with `BusinessPartnerPortalPurchaseInvoiceArchiveError`: `CONFIGURATION_INCOMPLETE`,
  `INVALID_CREDENTIALS` and `HOST_KEY_MISMATCH` (the server key does not match the saved fingerprint) are
  configuration errors (never retried), `CONNECTION_FAILED` and `UPLOAD_FAILED` are retried.
  `testConnection` answers `{ success, errorCode? }` and never throws for an expected failure.
- **Adapters**: the composition point `@config/business-partner-portal` binds ONE adapter by code. The
  product binds the empty adapter: `isEnabled` is false, so nothing is enqueued, the invoice stays in
  `SENT_TO_SAP` and the legal entity screen offers no connection test (`getArchivingStatus` returns
  `isEnabled: false`). ACME binds the SFTP adapter of the `acme` BC (`acmeSftpPurchaseInvoiceArchiverBindings`),
  which also seeds the SFTP custom field group of the legal entity.
- **Trigger**: a listener of `businessPartnerPortal.purchaseInvoiceHeader.sentToErp` enqueues the job
  (queue `business-partner-portal-purchase-invoice-archive`, job id `archive-<invoiceId>`) only while the
  adapter is enabled. A failed enqueue writes an `ARCHIVE_FAILED` trace of kind `ENQUEUE`.
- **The job** acts only while the stored state is still of category `SENT`. It reads the supplier document
  file through the file-manager port, calls the port once and, on confirmation, writes an `ARCHIVED` trace
  row (`remotePath`) and moves the invoice to `ARCHIVED` in ONE transaction.
- **Failures**: a connection or upload failure is retried inside the job with exponential backoff
  (`BPP_PURCHASE_INVOICE_ARCHIVE_MAX_ATTEMPTS`, default 5, and `BPP_PURCHASE_INVOICE_ARCHIVE_BACKOFF_MS`,
  default 60000). A configuration failure sends the `INCOMPLETE_LEGAL_ENTITY_CONFIGURATION` notice with the
  invoice, at most once per legal entity and day (Redis key `bpp:archive-config-notice:<legalEntityId>`
  with a 24 h expiry; if Redis fails the notice is sent), and fails the job at once. An invoice without invoice date, supplier or legal entity external id
  or stored document file fails at once too. A configuration or data failure, or the last failed attempt,
  writes an `ARCHIVE_FAILED` trace row (kind, port code, error name and message; never credentials), only
  while the invoice is still in `SENT`. The invoice stays in `SENT_TO_SAP` and the file is never lost.
  A successful connection test of a legal entity releases its notice key and enqueues again every invoice
  of that entity still in the `SENT` category, so the invoices whose job failed are archived once the
  configuration is fixed.

### Purchase Invoice Review

La pantalla `purchase-invoice-header/edit/:id` es donde una persona corrige una factura mal leida
(no hay ruta de alta: las facturas nacen de la extraccion). Se abre siempre en solo lectura, con el
documento origen (`supplier-document`: PDF en el visor compartido, JPG/PNG como imagen, URL firmada
que se renueva) junto a los datos. **Modificar** pasa a edicion toda la factura: cabecera (sociedad,
proveedor, numero de factura del proveedor, fechas, forma de pago OUTGOING, posicion fiscal, notas),
lineas (alta, baja, orden, descripcion, importe e impuestos de catalogo de compras), impuestos de
linea, desglose y campos personalizados. Con la factura en una categoria bloqueada (`SENT`,
`ARCHIVED`) la edicion no esta disponible.

Dos operaciones (`additionalApis` de la cabecera; el frontend no calcula ningun importe):

- `preview` (solo lectura): devuelve la derivacion completa: cuota de cada impuesto de linea, desglose,
  subtotal, total derivado, avisos, veredicto de CIF de proveedor y de cliente (misma funcion de
  dos claves, BR-BPP-PURCHASE-INVOICE-HEADER-003) y las filas del desglose leidas que ninguna fila
  derivada explica («cuota leida sin asignar»: orientacion, no suman en ningun total).
- `save`: bloqueo de edicion para `SENT`/`ARCHIVED` antes de cualquier escritura; cabecera, lineas,
  impuestos de linea, desglose y valores de campos personalizados en una sola transaccion; la copia del
  maestro se repite cuando el revisor selecciona el proveedor o la sociedad en el selector (aunque sea
  el mismo); despues se re-evalua la factura en las dos tablas del motor de reglas, identificacion de
  proveedor primero y negocio despues (una factura `BLOCKED_WITHOUT_SUPPLIER` conserva su identificacion
  completa, ver *Purchase Invoice Identification*).

Los modulos `purchase-invoice-position`, `purchase-invoice-position-tax` y
`purchase-invoice-tax-breakdown` no tienen endpoints de escritura: el guardado es su unico camino de
escritura (la extraccion escribe por servicios).

### Invoice Calculations

Derivados en el servidor (preview y save comparten la misma funcion pura):

- Cuota de un impuesto de linea = importe de la linea x porcentaje; base de una fila del desglose = suma
  de las lineas que llevan ese impuesto.
- Cuota del desglose: automatica (base x porcentaje) o manual (editable), segun `hasManualTaxAmounts`.
  La fila de un impuesto `PASS_THROUGH` tiene cuota = base en ambos modos.
- `subtotal` = suma de las lineas salvo las que llevan un impuesto `PASS_THROUGH`; `taxAmount` = total de
  cuotas del desglose, guardado en la cabecera.
- `totalAmount` = total derivado: `subtotal` + cuotas del desglose (las retenciones restan, los suplidos
  suman), guardado en la cabecera; no se edita. El total leido por el OCR solo vive en
  `extractedData.header.totalAmount`: un descuadre del total derivado con ese total (sin snapshot no hay
  aviso, y nunca se compara con el `totalAmount` guardado) o una cuota manual fuera de tolerancia son
  avisos que no impiden guardar. Editar una cuota manual cambia `taxAmount` y el total; desactivar las
  cuotas manuales devuelve cada cuota a base x porcentaje y el total la sigue.

### Line Item Calculations

- `subtotal` = quantity \* unitPrice
- `discountAmount` = subtotal \* (discountPercent / 100)
- `netSubtotal` = subtotal - discountAmount
- The taxes of a line are child records (`purchase-invoice-position-tax`), several per line, each with the
  label, percentage and amount as printed on the invoice; the line itself has no tax fields.
- A pass-through expense (suplido) is a line tax whose catalog entry (`fiscal/tax`) has category
  `PASS_THROUGH`: its amount is outside the taxable base and adds to the total.

### Ingesta de buzones (PRD F1)

Un job programado lee el buzon de cada sociedad y recibe sus facturas como `supplier-document` de
canal `EMAIL`. Esta en `backend/src/@app/business-partner-portal/shared/mailbox-ingestion/`.

- **Intervalo**: variable de entorno `BPP_MAILBOX_INGESTION_CRON` (expresion cron, UTC; por defecto
  `*/15 * * * *`). `BPP_MAILBOX_INGESTION_ENABLED` debe valer `true` para que el tick haga algo (por
  defecto apagado). Ambas se leen al arrancar la aplicacion, como el resto de los `@Cron`.
- **Un job por sociedad**: en cada tick, una sola replica (candado consultivo de Postgres) encola un
  job por sociedad activa con `isConfigurationComplete = true`, en la cola
  `business-partner-portal-mailbox-ingestion`. Una sociedad cuyo job anterior sigue esperando o en
  ejecucion no se vuelve a encolar. El fallo de una sociedad no detiene a las demas.
- **Carpetas**: se lee `Inbox` y un correo tratado se mueve a `Inbox/Processed`, que debe existir en
  el buzon (la prueba de conexion lo comprueba). No hay columnas de carpeta por sociedad.
- **Adjuntos**: solo PDF, JPG y PNG crean un documento. Una imagen *inline* (un logo de firma) se
  ignora; un PDF *inline* no. Un adjunto declarado `application/octet-stream` toma el tipo de la
  extension de su nombre. Cada adjunto ignorado deja una linea en el log. El
  documento nace `UPLOADED` por el servicio de recepcion (que encola su extraccion), con el SHA-256 del
  fichero en `fileHash`. Un fichero cuyo `fileHash` ya existe en CUALQUIER sociedad no crea documento.
- **Correo tratado**: se mueve solo cuando todos sus adjuntos estan guardados. Un correo que falla
  queda donde esta y se reintenta en el siguiente tick (los adjuntos ya guardados salen como duplicados).
- **Credenciales**: `mailboxCredentials` se descifra solo en el servidor. Formato segun el proveedor:
  `MICROSOFT_365` es un JSON `{tenantId, clientId, clientSecret}` e `IMAP` un JSON
  `{host, port, secure, username, password}`. Si el buzon las rechaza (o la sociedad "completa" no las
  tiene o no se pueden descifrar), el job persiste `isConfigurationComplete = false`, avisa a los
  contactos suscritos a `INCOMPLETE_LEGAL_ENTITY_CONFIGURATION` y omite la sociedad hasta que alguien
  la guarde de nuevo o una prueba de conexion con exito recalcule el indicador
  (BR-BPP-LEGAL-ENTITY-003). Un fallo transitorio solo hace fallar ese job.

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
     businessPartnerId, tenantId y legalEntityId desde la creacion: la unica
     sociedad asignada al proveedor, o la que elige si tiene varias.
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
# que devuelve el adaptador de envio al confirmar el envio (NULL hasta el envio).
```

Hay un unico SAP para toda la holding, por lo que no existe un codigo de sistema origen.

### Standalone vs Integrated Mode

- El campo `externalId` es `nullable: true`
- Portal funciona standalone sin integracion ERP
- Integracion es opcional y aditiva

### SAP Supplier Projection

SAP S/4 owns the supplier master. Every `A_BusinessPartner` whose `Supplier` field is a non-empty
string is projected into `business-partner` by `BusinessPartnerPortalSapSupplierProjectionService`
(`@app/business-partner-portal/shared/sap-supplier-projection/`). Two paths reach the same service:

- **Event path**: `BusinessPartnerPortalBusinessPartnerProjectorAdapter` (`@Handler` on the
  BusinessPartner Created/Changed/Deleted events). Its fetch spec expands
  `to_BusinessPartnerTax`, `to_BusinessPartnerAddress/to_AddressUsage` and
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
names the missing expand and the `sap-pull-source` `expand` field to fix; there is no fallback.

What the projection writes, always through the handlers of the master (so the
`businessPartnerPortal.businessPartner.created/updated` events reach the invoice release listener):

- **Identity**: found by `externalId` = SAP number. Found: the update handler, no new tenant. Not
  found: the create handler with a fresh `IamTenant` (`name` = trimmed `BusinessPartnerFullName`).
- **`type`** always includes `SUPPLIER`; on update the other types already present are kept.
- **`tin`**: `to_BusinessPartnerTax` by priority `ES1`, `ES0`, first type ending in `0`, first of
  any type; `null` when there is none.
- **Legal entities**: each `to_SupplierCompany.CompanyCode` matches `legal-entity.externalId`
  (every match is assigned, SAP owns the set). A code without legal entity is ignored and logged.
  `business-partner.legalEntityIds` requires at least one, so a supplier with no matching legal
  entity fails its row. The pull queue retries a failed row only while `attempts < maxAttempts`;
  after that the supplier is projected again only when SAP changes that business partner.
- **Deactivation**: `BusinessPartnerIsBlocked` or `IsMarkedForArchiving` sets `IamTenant.isActive`
  to false; nothing is ever deleted.
- **Address**: only the address with `AddressUsage = XXDEFAULT`, as the primary active `BILLING`
  address matched by `externalId` = `AddressID`. A SAP address that is no longer the default is set
  inactive and not primary. An address with empty `externalId` (created by hand) is never touched.
  An XXDEFAULT address without street, city or a resolvable country is not projected: it is logged
  and the stored addresses are left as they are.

Portal-owned fields (for instance `purchasesFiscalPositionId`, email, phones) are never written nor
cleared. No synchronized field is locked: a later SAP change overwrites the local edit. The
projection never touches the supplier data already copied into invoices.

## Extraction Field Dictionary

El diccionario de extraccion (`extraction-field`) lista los campos que la extraccion de facturas puede leer
del documento y guarda, para cada uno, un `context`: texto libre que explica que es el campo y donde suele
aparecer, para que la extraccion se lo diga al modelo. Cada registro se identifica por `(scope, origin, code)`
(indice unico `bpp_extraction_field_scope_origin_code`).

- `scope`: `HEADER` (cabecera de factura) o `LINE` (linea de factura).
- `origin`: `FIXED` (campo de factura propio del portal) o `CUSTOM` (campo personalizado definido en `tools`).
- `code`: nombre del campo en la extraccion; para `CUSTOM` es la `key` inmutable de la definicion.
- `context`: unico dato editable; nullable.

**Contenido fijo.** El sistema siembra 21 registros `FIXED` (17 `HEADER`, 4 `LINE`) con `context` vacio. La
siembra ocurre una sola vez, en el arranque, y solo si la tabla no contiene ninguna fila `FIXED`; un arranque
posterior no escribe nada, de modo que el `context` editado nunca se sobrescribe.

**Reconciliacion de los `CUSTOM`.** Un servicio compara las definiciones activas de campos personalizados de
la cabecera y de la linea de la factura de compra con las filas `CUSTOM` y deja ambos conjuntos iguales: crea
las filas que faltan (con `context` vacio) y borra las filas cuya definicion ya no esta activa. Una clave activa
en cabecera y linea produce dos filas, una por `scope`. Las filas `FIXED` no se leen ni se tocan. Se ejecuta:

- en el arranque de la aplicacion;
- ante cada evento `tools.customFieldDefinition.created|updated|deleted` y
  `tools.customFieldGroup.created|updated|deleted` (un cambio de grupo cuenta: sus `entityTypes` deciden si la
  definicion aplica a la cabecera o a la linea).

El borrado de una fila `CUSTOM` inactiva es el unico borrado del diccionario y lo hace la reconciliacion, no un
usuario. Antes de borrar esas filas, y en la misma transaccion, la reconciliacion borra tambien las filas de los
tres niveles de perfil que apuntan a ellas (ver "Perfiles de extraccion"); si el borrado de configuracion falla,
la transaccion entera se revierte y el diccionario no cambia. Una clave personalizada igual a un codigo `FIXED` del mismo `scope` no es un conflicto: son campos
distintos (un valor fijo es una columna de la factura y uno personalizado vive en el almacen de campos
personalizados) y el indice unico incluye `origin`. Reglas del catalogo `tools` que respeta: `BR-TOOLS-CUSTOM-FIELD-001` y
`BR-TOOLS-CUSTOM-FIELD-004`.

**Edicion desde el panel.** El listado no tiene boton de alta ni accion de borrado; el dialogo de edicion
muestra `scope`, `code` y `origin` deshabilitados y deja editable solo `context`. La API tampoco expone alta,
borrado ni cambio de `scope`, `code` u `origin`.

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

**Unicidad.** Cada nivel admite una sola fila por propietario y campo del diccionario (indices unicos
`bpp_le_extraction_field_owner_field` y `bpp_partner_extraction_field_owner_field`; en el nivel global, una por
campo). El campo del diccionario y el propietario son inmutables tras el alta (`createOnly`): para cambiarlos se
borra la fila y se crea otra. `context` y `admittedValues` son nullables; un `admittedValues` nulo o vacio
significa que no se declara restriccion.

**Perfil efectivo.** `BusinessPartnerPortalExtractionProfileService.main(invoiceId)` calcula, para una factura, las
entradas de configuracion que aplican, leyendo la sociedad (`legalEntityId`) y el proveedor (`businessPartnerId`)
de su cabecera. Es de solo lectura. Reglas del calculo:

- Por cada campo del diccionario gana la fila del nivel mas concreto: proveedor, luego sociedad, luego global. La
  fila ganadora se toma entera; nunca se mezclan columnas entre niveles. Una fila de proveedor con `context` vacio
  o sin valores admitidos no cae al nivel inferior para completarlos.
- Los campos se resuelven de forma independiente: un campo puede venir del proveedor y otro del nivel global.
- El `context` de los niveles nunca se concatena entre niveles. Cada entrada devuelve aparte el `context` del
  diccionario (`dictionaryContext`) y el de la fila ganadora (`profileContext`); decidir como se combinan es cosa
  de quien consume el perfil.
- `admittedValues` nulo se devuelve como lista vacia, de modo que quien consulta trata un solo caso vacio.
- Un campo sin fila en ningun nivel no aparece en el resultado.
- Las entradas salen ordenadas por `scope`, luego por `code` y luego por `origin` (un mismo `code` puede
  existir como `FIXED` y como `CUSTOM`).

**Factura sin proveedor o sin sociedad.** Ambos campos de la cabecera son nulos hasta que se identifican
(BR-BPP-PURCHASE-INVOICE-HEADER-004). Si `businessPartnerId` es nulo, no se lee el nivel proveedor; si
`legalEntityId` es nulo, no se lee el nivel sociedad. Los niveles que quedan siguen aplicando, y con ambos nulos
solo aplica el nivel global. Una factura inexistente propaga el error de no encontrada.

**Prefill como guia.** Al dar de alta una fila desde la cuadricula de una sociedad o de un proveedor, al elegir el
campo del diccionario el formulario propone `isRequired`, `context` y `admittedValues` a partir del nivel
inmediatamente superior: la fila global para una sociedad; para un proveedor, la fila de la primera sociedad
asociada que tenga una para ese campo y, si no la hay, la fila global. Solo ocurre en modo `new` y solo rellena el
formulario: el usuario puede cambiarlo todo y nada se copia al guardar. Una fila sin valores propios no existe como
copia, asi que un cambio posterior en el nivel superior llega al perfil efectivo de todo propietario que no tenga
fila propia.

**Borrado.** Ninguna API ni panel borra masivamente filas por campo del diccionario: el borrado en bloque lo hace
la reconciliacion de los campos `CUSTOM` (ver "Extraction Field Dictionary"), que elimina las filas de los tres
niveles de los campos que salen, en la misma transaccion y antes de borrar la fila del diccionario
(la salida del diccionario la rige `BR-BPP-EXTRACTION-FIELD-002`). Una fila suelta se borra por id desde su cuadricula. El borrado de una sociedad o
de un proveedor no limpia sus filas de configuracion; nunca se leen para una factura cuya sociedad o proveedor es
otro.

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
> en `legal-entity`, y en `partner-address` (direcciones del partner, mismas cuatro relaciones).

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
8. **Webhook SAP VIM / callback de sistema externo**: declarar el `additionalApi` de tipo webhook
   para recibir la notificacion de fin de procesamiento (hoy no existe en el esquema)
