## MODIFIED Requirements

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
