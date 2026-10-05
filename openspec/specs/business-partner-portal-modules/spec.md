# business-partner-portal-modules Specification

## Purpose

Los 9 módulos CRUD del bounded context `business-partner-portal` (portal de proveedores: partners, contactos, facturas de compra/venta, modos de pago/cobro y documentos de proveedor) generados y operativos en backend (NestJS/Drizzle) y frontend (Angular), migrados desde el repo legacy `aurora` en la fase 1 de 3. Los esquemas de `cliter/business-partner-portal/` son la fuente de verdad (conciliados con legacy, incluido el estado `VALIDATED` de supplier-document); `partner-address` queda explícitamente fuera de esta fase (bloqueado por la migración del BC `common`); la lógica custom (aprovisionamiento IAM y flujo documental de supplier-document) llega en los follow-ups `add-bpp-iam-provisioning` y `add-bpp-supplier-document-flow`.

## Requirements

### Requirement: Esquema de supplier-document conciliado con el estado VALIDATED
El esquema `cliter/business-partner-portal/supplier-document.aurora.yaml` SHALL declarar el enum de `status` con los valores `PENDING_UPLOAD`, `UPLOADED`, `VALIDATED`, `SENT_FOR_PROCESSING`, `PROCESSING`, `PROCESSED`, `LINKED`, `ERROR`, `REJECTED` (sustituyendo el valor obsoleto `VALIDATING`), conservando el formato moderno de catalyst (`widget`, `dateTime`). Este enum es la base de las transiciones documentadas en BR-BPP-SUPPLIER-DOCUMENT-001 y BR-BPP-SUPPLIER-DOCUMENT-002 (la lógica de transición llega en el follow-up `add-bpp-supplier-document-flow`).

#### Scenario: El enum generado contiene VALIDATED y no VALIDATING
- **WHEN** se genera el módulo `supplier-document` y se compila el backend
- **THEN** el tipo/enum de `status` emitido (backend y tipos GraphQL) contiene `VALIDATED` y no contiene `VALIDATING`

### Requirement: Exclusión de partner-address en fase 1
El esquema `cliter/business-partner-portal/business-partner.aurora.yaml` SHALL NOT declarar el campo `addresses` (relación 1:N con `BusinessPartnerPortalPartnerAddress`), y el módulo `partner-address` SHALL NOT generarse en esta fase; su migración queda bloqueada por la del BC `common` (fase 2).

#### Scenario: El detalle de business-partner no referencia partner-address
- **WHEN** se generan los módulos del BC
- **THEN** ningún artefacto generado (DTOs, GraphQL, modelo, detail del frontend) referencia `partner-address`, y no existe `backend/src/@app/business-partner-portal/partner-address/`

### Requirement: Módulos backend generados para los 9 aggregates
El backend SHALL exponer las operaciones CRUD estándar del generador (GraphQL y REST, con guardas `@Auth` por permiso) para `business-partner`, `partner-contact`, `payment-method`, `partner-payment-method`, `purchase-invoice-header`, `purchase-invoice-position` y `supplier-document`, registrados en el wiring estándar del BC (per HR-MODULES-001, sin módulos paralelos).

#### Scenario: Compilación y arranque con los 9 módulos registrados
- **WHEN** se ejecuta el build y los tests generados del backend
- **THEN** compilan y pasan, y el módulo del BC registra los 9 submódulos

#### Scenario: Paginación operativa de un aggregate
- **WHEN** un usuario autenticado con el permiso de acceso invoca la operación de paginación de `business-partner`
- **THEN** recibe una respuesta paginada válida (total, rows) sin errores

### Requirement: Scaffolds de los endpoints declarativos de supplier-document
La generación SHALL emitir los `additionalApis` declarados en `supplier-document.aurora.yaml` — variantes tenant de paginate, find-by-id y upload-files, más upload-files admin, validate, reject y recover —, guardados por sus permisos, y cada uno SHALL tener su lógica implementada: ningún handler del módulo conserva el cuerpo de scaffold (`TODO: implement business logic`). Las variantes tenant create y delete-by-id SHALL NOT declararse ni existir: la creación por el proveedor la cubre upload-files tenant y ningún flujo pide que el proveedor borre documentos. Una API retirada se vuelve a declarar en el YAML cuando su flujo se migre de verdad.

#### Scenario: Los scaffolds existen y compilan
- **WHEN** se compila el backend con el módulo `supplier-document`
- **THEN** existen los handlers/controllers/resolvers de las 7 APIs adicionales declaradas, el proyecto compila, sus specs pasan y ningún handler del módulo contiene `TODO: implement business logic`

#### Scenario: Las variantes tenant retiradas no existen
- **WHEN** se inspecciona el esquema GraphQL y las rutas REST del módulo `supplier-document`
- **THEN** no existen las operaciones `businessPartnerPortalCreateSupplierDocumentTenant` ni `businessPartnerPortalDeleteByIdSupplierDocumentTenant`, ni las rutas `business-partner-portal/supplier-document/tenant/create` y `business-partner-portal/supplier-document/tenant/delete-by-id`

### Requirement: Módulos frontend generados con navegación e i18n
El frontend SHALL proporcionar las vistas list y detail generadas para los 9 módulos, con rutas registradas, entradas de navegación con `id` únicos gateadas por permiso (sin replicar el `id` duplicado del legacy), y claves i18n resolubles en los idiomas de la app (incluidas las claves `No<EntityPlural>Found` de las listas).

#### Scenario: Build del frontend y navegación sin ids duplicados
- **WHEN** se ejecuta `pnpm --filter aurora-front build` tras la generación
- **THEN** el build pasa y la navegación del BC no contiene dos entradas con el mismo `id`

#### Scenario: Listado sin claves i18n huérfanas
- **WHEN** se abre el listado de un módulo del BC en la app
- **THEN** todos los literales visibles resuelven traducción (ninguna clave cruda `businessPartnerPortal.*` en pantalla)

### Requirement: Permisos y key-values sembrados
El módulo del BC SHALL declarar el bounded context y sus permisos por módulo/operación mediante un `BoundedContextDeclaration` construido desde `@app/business-partner-portal/business-partner-portal.seed.ts`; con IAM instalado, el colector de IAM los registra al arrancar. El seeder del BC SHALL sembrar solo los 3 key-values de configuración `businessPartnerPortal.iamProvisioning.parentTenantId`, `businessPartnerPortal.iamProvisioning.oAuthClientId` y `businessPartnerPortal.iamProvisioning.contactRoleId` con `value: null` (los valores reales se fijan por entorno; los consume el follow-up `add-bpp-iam-provisioning`), sin inyectar ningún port de `@bridges/iam`. La asignación de permisos a roles es manual vía panel IAM (convención del proyecto).

#### Scenario: Seed idempotente del BC
- **WHEN** la aplicación arranca dos veces con IAM instalado
- **THEN** existen el bounded context, los permisos de los 9 módulos y los 3 key-values con valor nulo, y el segundo arranque no duplica registros

#### Scenario: El seeder no depende de IAM
- **WHEN** se inspecciona `backend/src/@api/business-partner-portal/business-partner-portal.seeder.ts`
- **THEN** solo inyecta `TOOLS_KEY_VALUE_SEEDER` y no importa nada de `@bridges/iam`

### Requirement: Catálogo de reglas de negocio importado
El catálogo de catalyst SHALL contener `cliter/business-partner-portal/business-rules/supplier-document.md` con BR-BPP-SUPPLIER-DOCUMENT-001 y BR-BPP-SUPPLIER-DOCUMENT-002 importadas verbatim del legacy (identificadores preservados), con nota de que sus secciones `### Implementa` referencian código que llega en el follow-up 2, y el índice `cliter/business-rules-index.json` regenerado.

#### Scenario: Las reglas aparecen en el índice
- **WHEN** se regenera el índice con `pnpm br:generate`
- **THEN** `byId` contiene BR-BPP-SUPPLIER-DOCUMENT-001 y BR-BPP-SUPPLIER-DOCUMENT-002 apuntando al fichero importado

### Requirement: Lecturas tenant de supplier-document acotadas al tenant del llamante
Las operaciones tenant de lectura de `supplier-document` (`tenant/paginate` y `tenant/find-by-id`, en GraphQL y REST) SHALL devolver solo documentos cuyo `tenantId` pertenece a los `dTenants` de la cuenta autenticada, y SHALL excluir los documentos de otros tenants y los que tienen `tenantId` nulo. El filtro lo compone el servidor y se combina con AND con el `constraint` que envíe el cliente, de modo que el cliente no puede ampliarlo. `tenant/paginate` SHALL responder con la misma forma paginada que la paginación estándar; `tenant/find-by-id` SHALL recibir el `id` como la búsqueda por id estándar y SHALL responder "no encontrado" cuando el documento no existe o queda fuera del alcance del llamante. `tenant/find-by-id` SHALL devolver `file.url` firmada por lectura (implementa BR-BPP-SUPPLIER-DOCUMENT-004, caso 9). Ambas operaciones SHALL rechazar con error 400 cualquier petición cuya `query` o `constraint` incluya `relations` (o la clave heredada `include`), porque las relaciones anidadas no se acotan por tenant.

#### Scenario: La paginación tenant solo devuelve documentos del tenant del llamante
- **WHEN** existen documentos del tenant A, del tenant B y uno sin tenant, y una cuenta con `dTenants = [A]` invoca `tenant/paginate` sin filtro propio
- **THEN** la respuesta paginada contiene solo los documentos del tenant A y su total cuenta solo esos

#### Scenario: El constraint del cliente no amplía el alcance
- **WHEN** una cuenta con `dTenants = [A]` invoca `tenant/paginate` con un `constraint` que pide `tenantId = B`
- **THEN** la respuesta no contiene ningún documento del tenant B

#### Scenario: Find-by-id de un documento de otro tenant responde no encontrado
- **WHEN** una cuenta con `dTenants = [A]` invoca `tenant/find-by-id` con el `id` de un documento del tenant B
- **THEN** la operación responde no encontrado y no devuelve el documento

#### Scenario: Find-by-id de un documento sin tenant responde no encontrado
- **WHEN** una cuenta con `dTenants = [A]` invoca `tenant/find-by-id` con el `id` de un documento con `tenantId` nulo
- **THEN** la operación responde no encontrado y no devuelve el documento

#### Scenario: Find-by-id de un documento propio devuelve la url firmada
- **WHEN** una cuenta con `dTenants = [A]` invoca `tenant/find-by-id` con el `id` de un documento privado del tenant A
- **THEN** recibe el documento con `file.url` firmada y de expiración corta, nunca la referencia sin firmar

#### Scenario: Una cuenta sin tenants no ve nada
- **WHEN** una cuenta con `dTenants = []` invoca `tenant/paginate`
- **THEN** la respuesta paginada está vacía

#### Scenario: Una petición con relations se rechaza
- **WHEN** una cuenta con `dTenants = [A]` invoca `tenant/paginate` o `tenant/find-by-id` con `relations` anidadas (p. ej. `legalEntity` → `businessPartners` → `partnerPaymentMethods`) en la `query` o en el `constraint`
- **THEN** la operación responde error 400 con la clave `businessPartnerPortal.error.tenantReadStatementNotAllowed`, no consulta datos y no devuelve ningún dato de otro tenant

#### Scenario: Las notas internas no llegan al proveedor
- **WHEN** una cuenta con `dTenants = [A]` invoca `tenant/paginate` o `tenant/find-by-id` sobre un documento del tenant A que tiene `notes` informadas
- **THEN** la respuesta no incluye `notes`, y un `where` o un `order` sobre `notes` en la `query` o en el `constraint` responde error 400 con la clave `businessPartnerPortal.error.tenantReadStatementNotAllowed`

#### Scenario: Un filtro sobre una relación dentro de where se rechaza
- **WHEN** una cuenta con `dTenants = [A]` invoca `tenant/paginate` o `tenant/find-by-id` con una clave de relación dentro de `where` (p. ej. `where: { legalEntity: { businessPartners: { partnerPaymentMethods: { iban: { iLike: 'ES12%' } } } } }`), también anidada bajo `and`/`or`/`not`, en la `query` o en el `constraint`
- **THEN** la operación responde error 400 con la clave `businessPartnerPortal.error.tenantReadStatementNotAllowed`, no consulta datos y no revela si existen datos de otro tenant

### Requirement: Permisos de portal propios para los endpoints tenant de supplier-document
El BC SHALL sembrar los permisos `businessPartnerPortal.tenantSupplierDocument.get` y `businessPartnerPortal.tenantSupplierDocument.create`, separados de los permisos de administración `businessPartnerPortal.supplierDocument.*`, con ids deterministas y sin roles asignados (la asignación a roles es manual). `tenant/paginate` y `tenant/find-by-id` SHALL exigir `businessPartnerPortal.tenantSupplierDocument.get`; `tenant/upload-files` SHALL exigir `businessPartnerPortal.tenantSupplierDocument.create`. Un permiso tenant SHALL NOT abrir ningún endpoint de administración de `supplier-document`.

#### Scenario: Los permisos tenant se siembran de forma idempotente
- **WHEN** la aplicación arranca dos veces con IAM instalado
- **THEN** existen los dos permisos `businessPartnerPortal.tenantSupplierDocument.*` una sola vez, sin roles asignados

#### Scenario: El permiso tenant no abre la lectura de administración
- **WHEN** una cuenta que solo tiene `businessPartnerPortal.tenantSupplierDocument.get` invoca la paginación estándar de `supplier-document`
- **THEN** la petición se rechaza por falta de permiso

#### Scenario: La subida tenant exige el permiso tenant de creación
- **WHEN** una cuenta que tiene `businessPartnerPortal.supplierDocument.update` pero no `businessPartnerPortal.tenantSupplierDocument.create` invoca `tenant/upload-files`
- **THEN** la petición se rechaza por falta de permiso
