# Tenant APIs

Additional APIs for CRUD operations filtered by tenant scope. Tenant APIs
**reuse existing CRUD handlers** and add tenant security through decorators on
controllers and resolvers.

---

## When to Apply

- User needs **data filtered by their tenant** (invoices, addresses, documents)
- User should **only create/update records within their tenant scope**
- A module has a `tenantId` (or `tenantIds`) field and needs row-level security
- You need **separate permissions** for admin CRUD vs tenant-scoped CRUD

**Key principle**: Tenant APIs do NOT have their own handlers. They reuse the
existing CRUD handlers and add `@TenantPolicy` or `@TenantConstraint` decorators
to controllers/resolvers.

---

## Two Decorators

### @TenantPolicy (Write Operations: CREATE, UPDATE)

**Purpose**: Validates that the payload's `tenantId` is within the user's
allowed tenants.

**Import**: `import { TenantPolicy } from '@api/iam/shared';`

**Parameters**:

| Parameter        | Default       | Description                                                               |
| ---------------- | ------------- | ------------------------------------------------------------------------- |
| `targetProperty` | `'tenantIds'` | Property name in payload containing the tenant ID                         |
| `payloadIndex`   | `1`           | Index of payload argument in method signature                             |
| `isArray`        | `true`        | Whether the tenant field is an array (`tenantIds`) or scalar (`tenantId`) |

**Behavior**:

1. Extracts payload from method arguments at `payloadIndex`
2. Finds `@CurrentAccount()` in arguments
3. Checks if payload's `targetProperty` value exists in `account.dTenants`
4. Throws `UnauthorizedException` (401) if user lacks access to that tenant
5. Supports both object and array payloads (bulk create)
6. Handles multipart/form-data by parsing JSON strings

### @TenantConstraint (Read Operations: PAGINATE, FIND, DELETE)

**Purpose**: Automatically injects a WHERE clause filtering results by the
user's tenants.

**Import**: `import { TenantConstraint } from '@api/iam/shared';`

**Parameters**:

| Parameter         | Default       | Description                                                         |
| ----------------- | ------------- | ------------------------------------------------------------------- |
| `targetProperty`  | `'tenantIds'` | Property name used in the WHERE clause                              |
| `constraintIndex` | `2`           | Index of the constraint argument in method signature                |
| `isArray`         | `true`        | Whether to use `Operator.overlap` (array) or `Operator.or` (scalar) |

**Behavior**:

1. Finds `@CurrentAccount()` in arguments
2. Modifies the `constraint` argument at `constraintIndex`
3. For `isArray: true` — adds
   `{ [targetProperty]: { [Operator.overlap]: account.dTenants } }`
4. For `isArray: false` — adds
   `{ [Operator.or]: [{ tenantId: t1 }, { tenantId: t2 }, ...] }`

### isArray Decision

```
Does the entity store tenant as a SINGLE ID?
├─ YES (tenantId: uuid)    → isArray: false
│  @TenantPolicy:    checks account.dTenants.indexOf(payload.tenantId)
│  @TenantConstraint: uses Operator.or with each tenant
│
└─ NO (tenantIds: uuid[])  → isArray: true (default)
   @TenantPolicy:    checks Arr.contained(payload.tenantIds, account.dTenants)
   @TenantConstraint: uses Operator.overlap (PostgreSQL array overlap)
```

---

## YAML Definition

### 1. Define Additional APIs

For a typical tenant-scoped CRUD, define 5 APIs:

```yaml
additionalApis:
  - path: bc/module/tenant/paginate
    resolverType: query
    httpMethod: post
  - path: bc/module/tenant/find-by-id
    resolverType: query
    httpMethod: post
  - path: bc/module/tenant/create
    resolverType: mutation
    httpMethod: post
  - path: bc/module/tenant/update-by-id
    resolverType: mutation
    httpMethod: put
  - path: bc/module/tenant/delete-by-id
    resolverType: mutation
    httpMethod: delete
```

### 2. Exclude Generated Handlers (CRITICAL)

Since tenant APIs reuse CRUD handlers, exclude the generated tenant handlers:

```yaml
excludedFiles:
  - backend/src/@api/bc/module/handlers/bc-paginate-module-tenant.handler.*
  - backend/src/@api/bc/module/handlers/bc-find-by-id-module-tenant.handler.*
  - backend/src/@api/bc/module/handlers/bc-create-module-tenant.handler.*
  - backend/src/@api/bc/module/handlers/bc-update-by-id-module-tenant.handler.*
  - backend/src/@api/bc/module/handlers/bc-delete-by-id-module-tenant.handler.*
```

**Real example** (`partner-address.aurora.yaml`):

```yaml
excludedFiles:
  - backend/src/@api/business-partner-portal/partner-address/handlers/business-partner-portal-create-partner-address-tenant.handler.*
  - backend/src/@api/business-partner-portal/partner-address/handlers/business-partner-portal-update-by-id-partner-address-tenant.handler.*
  - backend/src/@api/business-partner-portal/partner-address/handlers/business-partner-portal-delete-by-id-partner-address-tenant.handler.*
  - backend/src/@api/business-partner-portal/partner-address/handlers/business-partner-portal-find-by-id-partner-address-tenant.handler.*
  - backend/src/@api/business-partner-portal/partner-address/handlers/business-partner-portal-paginate-partner-address-tenant.handler.*
```

---

## Backend Implementation

### Generated Files (per tenant API)

Only **2 files** per API (handler excluded):

```
src/@api/<bc>/<module>/
├── controllers/<bc>-<operation>-<module>-tenant.controller.ts   # Generated
├── resolvers/<bc>-<operation>-<module>-tenant.resolver.ts       # Generated
└── handlers/<bc>-<operation>-<module>-tenant.handler.ts         # EXCLUDED (not generated)
```

### Controller Pattern: Write Operation (CREATE)

```typescript
import {
  BusinessPartnerPortalCreatePartnerAddressDto,
  BusinessPartnerPortalCreatePartnerAddressHandler, // Reuses CRUD handler
} from '@api/business-partner-portal/partner-address';
import { TenantPolicy } from '@api/iam/shared';
import { IamAccountResponse } from '@app/iam/account';
import { Auth } from '@aurora/decorators';
import {
  Auditing,
  AuditingMeta,
  CurrentAccount,
  Timezone,
} from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';

@ApiTags('[business-partner-portal] partner-address')
@Controller('business-partner-portal/partner-address/tenant/create')
@Auth('businessPartnerPortal.tenantPartnerAddress.create') // Tenant-specific permission
export class BusinessPartnerPortalCreatePartnerAddressTenantController {
  constructor(
    private readonly handler: BusinessPartnerPortalCreatePartnerAddressHandler, // CRUD handler
  ) {}

  @Post()
  @TenantPolicy({
    targetProperty: 'tenantId',
    isArray: false,
  })
  async main(
    @CurrentAccount() account: IamAccountResponse, // REQUIRED for decorator
    @Body() payload: BusinessPartnerPortalCreatePartnerAddressDto,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, timezone, auditing);
  }
}
```

### Controller Pattern: Read Operation (PAGINATE)

```typescript
import { BusinessPartnerPortalPaginatePartnerAddressesHandler } from '@api/business-partner-portal/partner-address';
import { TenantConstraint } from '@api/iam/shared';
import { IamAccountResponse } from '@app/iam/account';
import { Auth } from '@aurora/decorators';
import { CurrentAccount, Timezone } from '@aurorajs.dev/core-back';
import { QueryStatement } from '@aurorajs.dev/core-common';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';

@Controller('business-partner-portal/partner-address/tenant/paginate')
@Auth('businessPartnerPortal.tenantPartnerAddress.get') // Tenant-specific permission
export class BusinessPartnerPortalPaginatePartnerAddressTenantController {
  constructor(
    private readonly handler: BusinessPartnerPortalPaginatePartnerAddressesHandler, // CRUD handler
  ) {}

  @Post()
  @HttpCode(200)
  @TenantConstraint({
    targetProperty: 'tenantId',
    isArray: false,
  })
  async main(
    @CurrentAccount() account: IamAccountResponse, // REQUIRED for decorator
    @Body('query') queryStatement?: QueryStatement,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ) {
    return await this.handler.main(queryStatement, constraint, timezone);
  }
}
```

### Resolver Pattern: Write Operation (CREATE)

```typescript
import { BusinessPartnerPortalCreatePartnerAddressHandler } from '@api/business-partner-portal/partner-address';
import { BusinessPartnerPortalCreatePartnerAddressInput } from '@api/graphql';
import { TenantPolicy } from '@api/iam/shared';
import { IamAccountResponse } from '@app/iam/account';
import { Auth } from '@aurora/decorators';
import {
  Auditing,
  AuditingMeta,
  CurrentAccount,
  Timezone,
} from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('businessPartnerPortal.tenantPartnerAddress.create')
export class BusinessPartnerPortalCreatePartnerAddressTenantResolver {
  constructor(
    private readonly handler: BusinessPartnerPortalCreatePartnerAddressHandler,
  ) {}

  @Mutation('businessPartnerPortalCreatePartnerAddressTenant')
  @TenantPolicy({
    targetProperty: 'tenantId',
    isArray: false,
  })
  async main(
    @CurrentAccount() account: IamAccountResponse,
    @Args('payload') payload: BusinessPartnerPortalCreatePartnerAddressInput,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<BusinessPartnerPortalPartnerAddress> {
    return await this.handler.main(payload, timezone, auditing);
  }
}
```

### Resolver Pattern: Read Operation (PAGINATE)

```typescript
import { BusinessPartnerPortalPaginatePartnerAddressesHandler } from '@api/business-partner-portal/partner-address';
import { Pagination } from '@api/graphql';
import { TenantConstraint } from '@api/iam/shared';
import { IamAccountResponse } from '@app/iam/account/domain/iam-account.response';
import { Auth } from '@aurora/decorators';
import { CurrentAccount, Timezone } from '@aurorajs.dev/core-back';
import { QueryStatement } from '@aurorajs.dev/core-common';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('businessPartnerPortal.tenantPartnerAddress.get')
export class BusinessPartnerPortalPaginatePartnerAddressTenantResolver {
  constructor(
    private readonly handler: BusinessPartnerPortalPaginatePartnerAddressesHandler,
  ) {}

  @Query('businessPartnerPortalPaginatePartnerAddressTenant')
  @TenantConstraint({
    targetProperty: 'tenantId',
    isArray: false,
  })
  async main(
    @CurrentAccount() account: IamAccountResponse,
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<Pagination> {
    return await this.handler.main(queryStatement, constraint, timezone);
  }
}
```

### Decorator Placement Summary

| Operation  | Decorator           | Placed On                            |
| ---------- | ------------------- | ------------------------------------ |
| Create     | `@TenantPolicy`     | Method (`@Post()` / `@Mutation()`)   |
| Update     | `@TenantPolicy`     | Method (`@Put()` / `@Mutation()`)    |
| Paginate   | `@TenantConstraint` | Method (`@Post()` / `@Query()`)      |
| Find by ID | `@TenantConstraint` | Method (`@Post()` / `@Query()`)      |
| Delete     | `@TenantConstraint` | Method (`@Delete()` / `@Mutation()`) |

### Permission Convention

| CRUD Operation  | Regular Permission | Tenant Permission        |
| --------------- | ------------------ | ------------------------ |
| Create          | `bc.module.create` | `bc.tenantModule.create` |
| Read / Paginate | `bc.module.get`    | `bc.tenantModule.get`    |
| Update          | `bc.module.update` | `bc.tenantModule.update` |
| Delete          | `bc.module.delete` | `bc.tenantModule.delete` |

**Naming pattern**: Insert `tenant` before the module name in camelCase.

Examples:

- `businessPartnerPortal.partnerAddress.create` →
  `businessPartnerPortal.tenantPartnerAddress.create`
- `productionPlanning.order.get` → `productionPlanning.tenantOrder.get`

### index.ts Registration

Aurora registers tenant APIs with `// additionalApis` comments. Tenant
controllers and resolvers are added to arrays, but **no tenant handlers** are
added (they reuse CRUD handlers):

```typescript
// export additionalApis
export { BusinessPartnerPortalPaginatePartnerAddressTenantController } from './controllers/...';
export { BusinessPartnerPortalPaginatePartnerAddressTenantResolver } from './resolvers/...';
// NO handler export for tenant APIs

export const BusinessPartnerPortalPartnerAddressApiControllers = [
  // ... standard CRUD controllers ...

  // additionalApis
  BusinessPartnerPortalPaginatePartnerAddressTenantController,
  BusinessPartnerPortalCreatePartnerAddressTenantController,
  // ...
];

export const BusinessPartnerPortalPartnerAddressApiResolvers = [
  // ... standard CRUD resolvers ...

  // additionalApis
  BusinessPartnerPortalPaginatePartnerAddressTenantResolver,
  BusinessPartnerPortalCreatePartnerAddressTenantResolver,
  // ...
];

export const BusinessPartnerPortalPartnerAddressApiHandlers = [
  // Only standard CRUD handlers — shared by both regular and tenant APIs
  BusinessPartnerPortalCreatePartnerAddressHandler,
  BusinessPartnerPortalPaginatePartnerAddressesHandler,
  // ...
  // NO tenant-specific handlers here
];
```

---

## Frontend Implementation

### GraphQL File (`*.graphql.ts`)

Tenant queries/mutations mirror the standard CRUD but with `Tenant` suffix:

```typescript
// Queries additionalApis
export const paginatePartnerAddressTenantQuery = gql`
  query BusinessPartnerPortalPaginatePartnerAddressTenant(
    $query: QueryStatement
    $constraint: QueryStatement
  ) {
    pagination: businessPartnerPortalPaginatePartnerAddressTenant(
      query: $query
      constraint: $constraint
    ) {
      total
      rows
      count
    }
  }
`;

// Mutation additionalApis
export const createPartnerAddressTenantMutation = gql`
    mutation BusinessPartnerPortalCreatePartnerAddressTenant(
        $payload: BusinessPartnerPortalCreatePartnerAddressInput!
    ) {
        businessPartnerPortalCreatePartnerAddressTenant(payload: $payload) {
            ${fields}
        }
    }
`;

export const updateByIdPartnerAddressTenantMutation = gql`
    mutation BusinessPartnerPortalUpdateByIdPartnerAddressTenant(
        $payload: BusinessPartnerPortalUpdatePartnerAddressByIdInput!
        $constraint: QueryStatement
    ) {
        businessPartnerPortalUpdateByIdPartnerAddressTenant(
            payload: $payload
            constraint: $constraint
        ) {
            ${fields}
        }
    }
`;

export const deleteByIdPartnerAddressTenantMutation = gql`
    mutation BusinessPartnerPortalDeleteByIdPartnerAddressTenant(
        $id: ID!
        $constraint: QueryStatement
    ) {
        businessPartnerPortalDeleteByIdPartnerAddressTenant(
            id: $id
            constraint: $constraint
        ) {
            ${fields}
        }
    }
`;
```

**Naming convention**:

| Operation  | Standard export      | Tenant export                            |
| ---------- | -------------------- | ---------------------------------------- |
| Paginate   | `paginationQuery`    | `paginatePartnerAddressTenantQuery`      |
| Find by ID | `findByIdQuery`      | `findByIdPartnerAddressTenantQuery`      |
| Create     | `createMutation`     | `createPartnerAddressTenantMutation`     |
| Update     | `updateByIdMutation` | `updateByIdPartnerAddressTenantMutation` |
| Delete     | `deleteByIdMutation` | `deleteByIdPartnerAddressTenantMutation` |

### Service File (`*.service.ts`)

Tenant service methods follow the same signature as standard CRUD but use tenant
GraphQL operations:

#### Query Method (Paginate)

```typescript
// Queries additionalApis
paginatePartnerAddressTenant({
    graphqlStatement = paginatePartnerAddressTenantQuery,
    query = {},
    constraint = {},
    headers = {},
    scope,
}: {
    graphqlStatement?: DocumentNode;
    query?: QueryStatement;
    constraint?: QueryStatement;
    headers?: GraphQLHeaders;
    scope?: string;
} = {}): Observable<GridData<BusinessPartnerPortalPartnerAddress>>
{
    return this.graphqlService
        .client()
        .watchQuery<{
            pagination: GridData<BusinessPartnerPortalPartnerAddress>;
        }>({
            query: graphqlStatement,
            variables: { query, constraint },
            context: { headers },
        })
        .valueChanges.pipe(
            first(),
            map(result => result.data.pagination),
            tap(pagination =>
                scope
                    ? this.setScopePagination(scope, pagination)
                    : this.paginationSubject$.next(pagination),
            ),
        );
}
```

#### Mutation Method (Create)

```typescript
// Mutation additionalApis
createPartnerAddressTenant<T>({
    graphqlStatement = createPartnerAddressTenantMutation,
    object = null,
    headers = {},
}: {
    graphqlStatement?: DocumentNode;
    object?: BusinessPartnerPortalCreatePartnerAddressInput;
    headers?: GraphQLHeaders;
} = {}): Observable<FetchResult<T>>
{
    return this.graphqlService.client().mutate({
        mutation: graphqlStatement,
        variables: { payload: object },
        context: { headers },
    });
}
```

**Key pattern**: Tenant service methods are **structurally identical** to
standard CRUD methods — they just point to different GraphQL operations. The
tenant filtering happens entirely on the backend via decorators.

### Component Consumption

Components call tenant service methods the same way as standard CRUD:

```typescript
// Use tenant method instead of standard method
this.partnerAddressService
  .paginatePartnerAddressTenant({
    query: {
      /* filters */
    },
    constraint: {},
  })
  .subscribe((gridData) => {
    // Data is already filtered by tenant on the backend
  });
```

---

## Complete YAML Example

```yaml
# partner-address.aurora.yaml
version: 0.0.1
boundedContextName: business-partner-portal
moduleName: partner-address
# ... aggregateProperties ...

additionalApis:
  - path: business-partner-portal/partner-address/tenant/paginate
    resolverType: query
    httpMethod: post
  - path: business-partner-portal/partner-address/tenant/find-by-id
    resolverType: query
    httpMethod: post
  - path: business-partner-portal/partner-address/tenant/create
    resolverType: mutation
    httpMethod: post
  - path: business-partner-portal/partner-address/tenant/update-by-id
    resolverType: mutation
    httpMethod: put
  - path: business-partner-portal/partner-address/tenant/delete-by-id
    resolverType: mutation
    httpMethod: delete

excludedFiles:
  - backend/src/@api/business-partner-portal/partner-address/handlers/business-partner-portal-create-partner-address-tenant.handler.*
  - backend/src/@api/business-partner-portal/partner-address/handlers/business-partner-portal-update-by-id-partner-address-tenant.handler.*
  - backend/src/@api/business-partner-portal/partner-address/handlers/business-partner-portal-delete-by-id-partner-address-tenant.handler.*
  - backend/src/@api/business-partner-portal/partner-address/handlers/business-partner-portal-find-by-id-partner-address-tenant.handler.*
  - backend/src/@api/business-partner-portal/partner-address/handlers/business-partner-portal-paginate-partner-address-tenant.handler.*
```

---

## Checklist for Tenant APIs

- [ ] Entity has `tenantId` or `tenantIds` field in YAML schema
- [ ] Define all 5 tenant CRUD operations in `additionalApis`
- [ ] Add `excludedFiles` for all 5 tenant handler files
- [ ] Regenerate backend: `aurora load back module -n=bc/module -ft`
- [ ] Regenerate frontend: `aurora load front module -n=bc/module -fw`
- [ ] Add `@TenantPolicy` to CREATE and UPDATE controllers/resolvers
- [ ] Add `@TenantConstraint` to PAGINATE, FIND-BY-ID and DELETE
      controllers/resolvers
- [ ] Add `@CurrentAccount() account: IamAccountResponse` parameter to all
      tenant methods
- [ ] Set `isArray: false` if entity uses scalar `tenantId`, `true` for
      `tenantIds`
- [ ] Set tenant-specific `@Auth` permissions (e.g., `bc.tenantModule.create`)
- [ ] Add tenant permissions to seeder and assign to tenant roles
- [ ] Run Prettier on all modified files

---

## Regular vs Tenant APIs: Side-by-Side

| Aspect               | Regular CRUD                | Tenant API                             |
| -------------------- | --------------------------- | -------------------------------------- |
| **Handler**          | Own handler                 | Reuses CRUD handler                    |
| **Controller route** | `bc/module/create`          | `bc/module/tenant/create`              |
| **@Auth permission** | `bc.module.create`          | `bc.tenantModule.create`               |
| **Decorator**        | None                        | `@TenantPolicy` or `@TenantConstraint` |
| **@CurrentAccount**  | Not required                | Required                               |
| **GraphQL name**     | `bcCreateModule`            | `bcCreateModuleTenant`                 |
| **Frontend method**  | `create()`                  | `createModuleTenant()`                 |
| **Tenant filtering** | Client must send constraint | Automatic via decorator                |
