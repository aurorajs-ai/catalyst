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
La generación SHALL emitir los scaffolds de los `additionalApis` declarados en `supplier-document.aurora.yaml` (variantes tenant de paginate/find-by-id/create/delete-by-id/upload-files, más upload-files admin, validate, reject y recover), guardados por los permisos declarados. La lógica de negocio de estas acciones queda explícitamente fuera de alcance (follow-up `add-bpp-supplier-document-flow`).

#### Scenario: Los scaffolds existen y compilan
- **WHEN** se genera el módulo `supplier-document`
- **THEN** existen los handlers/controllers/resolvers de las 9 APIs adicionales, el proyecto compila y sus specs generados pasan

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
