## MODIFIED Requirements

### Requirement: Scaffolds de los endpoints declarativos de supplier-document
La generación SHALL emitir los `additionalApis` declarados en `supplier-document.aurora.yaml` — variantes tenant de paginate, find-by-id y upload-files, más upload-files admin, validate, reject y recover —, guardados por sus permisos, y cada uno SHALL tener su lógica implementada: ningún handler del módulo conserva el cuerpo de scaffold (`TODO: implement business logic`). Las variantes tenant create y delete-by-id SHALL NOT declararse ni existir: la creación por el proveedor la cubre upload-files tenant y ningún flujo pide que el proveedor borre documentos. Una API retirada se vuelve a declarar en el YAML cuando su flujo se migre de verdad.

#### Scenario: Los scaffolds existen y compilan
- **WHEN** se compila el backend con el módulo `supplier-document`
- **THEN** existen los handlers/controllers/resolvers de las 7 APIs adicionales declaradas, el proyecto compila, sus specs pasan y ningún handler del módulo contiene `TODO: implement business logic`

#### Scenario: Las variantes tenant retiradas no existen
- **WHEN** se inspecciona el esquema GraphQL y las rutas REST del módulo `supplier-document`
- **THEN** no existen las operaciones `businessPartnerPortalCreateSupplierDocumentTenant` ni `businessPartnerPortalDeleteByIdSupplierDocumentTenant`, ni las rutas `business-partner-portal/supplier-document/tenant/create` y `business-partner-portal/supplier-document/tenant/delete-by-id`

## ADDED Requirements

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
