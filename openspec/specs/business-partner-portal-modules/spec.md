# business-partner-portal-modules Specification

## Purpose

Los 9 módulos CRUD del bounded context `business-partner-portal` (portal de proveedores: partners, contactos, facturas de compra/venta, modos de pago/cobro y documentos de proveedor) generados y operativos en backend (NestJS/Drizzle) y frontend (Angular), migrados desde el repo legacy `aurora` en la fase 1 de 3. Los esquemas de `blueprint/business-partner-portal/` son la fuente de verdad (conciliados con legacy, incluido el estado `VALIDATED` de supplier-document); `partner-address` se generó después de esa fase; la lógica custom (aprovisionamiento IAM y flujo documental de supplier-document) llega en los follow-ups `add-bpp-iam-provisioning` y `add-bpp-supplier-document-flow`.

## Requirements

### Requirement: Esquema de supplier-document conciliado con el estado VALIDATED
El esquema `blueprint/business-partner-portal/supplier-document.module.yaml` SHALL declarar el enum de `status` con los valores `PENDING_UPLOAD`, `UPLOADED`, `VALIDATED`, `SENT_FOR_PROCESSING`, `PROCESSING`, `PROCESSED`, `LINKED`, `ERROR`, `REJECTED` (sustituyendo el valor obsoleto `VALIDATING`), conservando el formato moderno de catalyst (`widget`, `dateTime`). Este enum es la base de las transiciones documentadas en BR-BPP-SUPPLIER-DOCUMENT-001 y BR-BPP-SUPPLIER-DOCUMENT-002 (la lógica de transición llega en el follow-up `add-bpp-supplier-document-flow`).

#### Scenario: El enum generado contiene VALIDATED y no VALIDATING
- **WHEN** se genera el módulo `supplier-document` y se compila el backend
- **THEN** el tipo/enum de `status` emitido (backend y tipos GraphQL) contiene `VALIDATED` y no contiene `VALIDATING`

### Requirement: Módulos backend generados para los 9 aggregates
El backend SHALL exponer las operaciones CRUD estándar del generador (GraphQL y REST, con guardas `@Auth` por permiso) para `business-partner`, `partner-contact`, `payment-method`, `partner-payment-method`, `purchase-invoice-header`, `purchase-invoice-position` y `supplier-document`, registrados en el wiring estándar del BC (per HR-MODULES-001, sin módulos paralelos).

#### Scenario: Compilación y arranque con los 9 módulos registrados
- **WHEN** se ejecuta el build y los tests generados del backend
- **THEN** compilan y pasan, y el módulo del BC registra los 9 submódulos

#### Scenario: Paginación operativa de un aggregate
- **WHEN** un usuario autenticado con el permiso de acceso invoca la operación de paginación de `business-partner`
- **THEN** recibe una respuesta paginada válida (total, rows) sin errores

### Requirement: Scaffolds de los endpoints declarativos de supplier-document
La generación SHALL emitir los `additionalApis` declarados en `supplier-document.module.yaml` — variantes tenant de paginate, find-by-id y upload-files, más upload-files admin, validate, reject y recover —, guardados por sus permisos, y cada uno SHALL tener su lógica implementada: ningún handler del módulo conserva el cuerpo de scaffold (`TODO: implement business logic`). Las variantes tenant create y delete-by-id SHALL NOT declararse ni existir: la creación por el proveedor la cubre upload-files tenant y ningún flujo pide que el proveedor borre documentos. Una API retirada se vuelve a declarar en el YAML cuando su flujo se migre de verdad.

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
El catálogo de catalyst SHALL contener `blueprint/business-partner-portal/business-rules/supplier-document.md` con BR-BPP-SUPPLIER-DOCUMENT-001 y BR-BPP-SUPPLIER-DOCUMENT-002 importadas verbatim del legacy (identificadores preservados), con nota de que sus secciones `### Implementa` referencian código que llega en el follow-up 2, y el índice `blueprint/business-rules-index.json` regenerado.

#### Scenario: Las reglas aparecen en el índice
- **WHEN** se regenera el índice con `pnpm br:generate`
- **THEN** `byId` contiene BR-BPP-SUPPLIER-DOCUMENT-001 y BR-BPP-SUPPLIER-DOCUMENT-002 apuntando al fichero importado

### Requirement: Lecturas tenant de supplier-document acotadas al tenant del llamante
The supplier-document tenant read operations (`tenant/paginate` and `tenant/find-by-id`, over GraphQL and REST) SHALL return only documents whose `tenantId` belongs to the authenticated account's `dTenants`, and SHALL exclude documents of other tenants and documents whose `tenantId` is null. The server composes that filter and combines it under AND with the client `constraint`, so the client cannot widen it. `tenant/paginate` SHALL answer with the same paginated shape as the standard paginate; `tenant/find-by-id` SHALL receive the `id` like the standard find-by-id and SHALL answer not-found when the document does not exist or is outside the caller's scope. `tenant/find-by-id` SHALL return `file.url` signed per read (implements BR-BPP-SUPPLIER-DOCUMENT-004, case 9). The module declares no relation traversable in a tenant-scoped read, so both operations SHALL reject with the framework's tenant-scope 400 (`Errors.TenantScopeQueryRejected`, per the `tenant-scope-decorators` capability) any relation in the `query` or the `constraint` — in `where`, `relations`, a dotted `order` path or a dotted aggregation path — and any malformed query input. The internal `notes` column SHALL NOT be usable to filter, sort or aggregate (400 `businessPartnerPortal.error.tenantReadStatementNotAllowed`) and SHALL never appear in the response. This behaviour supersedes BR-BPP-SUPPLIER-DOCUMENT-010; its successor rule is declared in the proposal.

#### Scenario: La paginación tenant solo devuelve documentos del tenant del llamante
- **WHEN** documents of tenant A, of tenant B and one without tenant exist, and an account with `dTenants = [A]` invokes `tenant/paginate` with no filter of its own
- **THEN** the paginated response contains only tenant A's documents and its total counts only those

#### Scenario: El constraint del cliente no amplía el alcance
- **WHEN** an account with `dTenants = [A]` invokes `tenant/paginate` with a `constraint` asking for `tenantId = B`
- **THEN** the response contains no document of tenant B

#### Scenario: Find-by-id de un documento de otro tenant responde no encontrado
- **WHEN** an account with `dTenants = [A]` invokes `tenant/find-by-id` with the `id` of a tenant B document
- **THEN** the operation answers not-found and does not return the document

#### Scenario: Find-by-id de un documento sin tenant responde no encontrado
- **WHEN** an account with `dTenants = [A]` invokes `tenant/find-by-id` with the `id` of a document whose `tenantId` is null
- **THEN** the operation answers not-found and does not return the document

#### Scenario: Find-by-id de un documento propio devuelve la url firmada
- **WHEN** an account with `dTenants = [A]` invokes `tenant/find-by-id` with the `id` of a private tenant A document
- **THEN** it receives the document with a signed, short-lived `file.url`, never the unsigned reference

#### Scenario: Una cuenta sin tenants no ve nada
- **WHEN** an account with `dTenants = []` invokes `tenant/paginate`
- **THEN** the paginated response is empty

#### Scenario: Una petición con relations se rechaza
- **WHEN** an account with `dTenants = [A]` invokes `tenant/paginate` or `tenant/find-by-id` with nested `relations` (for example `legalEntity` → `businessPartners` → `partnerPaymentMethods`) in the `query` or in the `constraint`
- **THEN** the operation answers 400 with the key `Errors.TenantScopeQueryRejected`, reads no data and returns no data of another tenant

#### Scenario: Las notas internas no llegan al proveedor
- **WHEN** an account with `dTenants = [A]` invokes `tenant/paginate` or `tenant/find-by-id` on a tenant A document with `notes` filled in
- **THEN** the response does not include `notes`, and a `where`, an `order` or an `aggregation` field or `groupBy` on `notes` in the `query` or in the `constraint` answers 400 with the key `businessPartnerPortal.error.tenantReadStatementNotAllowed`

#### Scenario: Un filtro sobre una relación dentro de where se rechaza
- **WHEN** an account with `dTenants = [A]` invokes `tenant/paginate` or `tenant/find-by-id` with a relation key inside `where` (for example `where: { legalEntity: { businessPartners: { partnerPaymentMethods: { iban: { iLike: 'ES12%' } } } } }`), also nested under `and`/`or`/`not`, in the `query` or in the `constraint`
- **THEN** the operation answers 400 with the key `Errors.TenantScopeQueryRejected`, reads no data and does not reveal whether data of another tenant exists

#### Scenario: Una ruta con punto en order se rechaza
- **WHEN** an account with `dTenants = [A]` invokes `tenant/paginate` with `order: [{ field: 'legalEntity.name', dir: 'asc' }]` in the `query` or in the `constraint`
- **THEN** the operation answers 400 with the key `Errors.TenantScopeQueryRejected`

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

### Requirement: Operaciones expuestas por partner-address
El módulo `partner-address` SHALL exponer solo sus operaciones estándar (paginate, get, find, find-by-id, create, update-by-id y delete-by-id), en GraphQL y en REST, guardadas por los permisos `businessPartnerPortal.partnerAddress.*`. El módulo SHALL NOT exponer variantes con alcance de tenant mientras no exista un flujo del portal del proveedor que las implemente.

#### Scenario: Las operaciones estándar siguen disponibles
- **WHEN** un usuario con los permisos de `partner-address` crea, edita, consulta o borra una dirección desde la ficha del proveedor
- **THEN** la operación estándar correspondiente persiste o devuelve los datos de la dirección

#### Scenario: Las variantes de tenant no existen
- **WHEN** se inspeccionan el esquema GraphQL y las rutas REST del módulo `partner-address`
- **THEN** no existe ninguna operación `businessPartnerPortal*PartnerAddressTenant` ni ninguna ruta `business-partner-portal/partner-address/tenant/*`
