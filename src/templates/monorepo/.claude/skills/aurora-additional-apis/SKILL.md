---
name: aurora-additional-apis
description: >
  Additional APIs pattern for Aurora projects. Covers two strategies: Business
  Process APIs (custom endpoints with dedicated logic) and Tenant APIs (CRUD
  filtered by tenant scope). Defines YAML syntax, resolverType/httpMethod rules,
  and proactive detection triggers. Trigger: When implementing custom endpoints,
  domain operations, tenant-filtered APIs, or any functionality beyond standard
  CRUD.
license: MIT
metadata:
  author: aurora
  version: '1.0'
  auto_invoke:
    'Custom endpoints, domain operations, additional APIs, tenant filtering,
    tenant constraint, tenant policy, approve, reject, change status, specific
    data queries, filtered endpoints, business process endpoints'
allowed-tools: Read, Edit, Write, Glob, Grep, Bash, WebFetch, WebSearch, Task
---

## When to Use

Use this skill when:

- User needs a **custom endpoint** beyond standard CRUD operations
- User requests **domain operations** (approve, reject, provision, cancel,
  change status)
- User needs **data filtered by tenant** scope
- User needs to **query specific data** that isn't a simple find/paginate (e.g.,
  "get operators", "get users with role X")
- User mentions **@TenantPolicy** or **@TenantConstraint** decorators
- You detect that a standard CRUD endpoint with criteria could work but a
  **dedicated API with specific permissions** is more secure

**Always combine with:**

- `aurora-schema` skill when editing YAML files
- `aurora-cli` skill when regenerating after YAML changes (`aurora load -ft`)
- `aurora-development` skill when implementing handler business logic
- `aurora-criteria` skill when building QueryStatement filters in handlers
- `prettier` skill after every file edit (MANDATORY)

---

## Proactive Detection (CRITICAL)

**You MUST proactively suggest additional APIs when you detect these patterns:**

| User Request                           | Strategy         | Why Not Standard CRUD?                        |
| -------------------------------------- | ---------------- | --------------------------------------------- |
| "Filter invoices by tenant"            | Tenant API       | Needs `@TenantConstraint` for automatic scope |
| "Get operators (users with role X)"    | Business Process | Specific query with security boundary         |
| "Approve/reject/cancel order"          | Business Process | Domain operation, needs its own permissions   |
| "Change invoice status from A to B"    | Business Process | Controlled state transition                   |
| "Users should only see their own data" | Tenant API       | Row-level security via tenant                 |
| "Create endpoint for tenant users"     | Tenant API       | Write validation via `@TenantPolicy`          |
| "Check if email is unique"             | Business Process | Validation query, different permission        |
| "Reset password / forgot password"     | Business Process | Public endpoint, side effects                 |

**Why not just use Criteria Pattern?** While standard APIs with `QueryStatement`
filters CAN achieve similar results, **additional APIs provide**:

1. **Granular permissions** — Each endpoint has its own `@Auth` permission
2. **Security boundary** — Logic is server-controlled, not client-driven
3. **Explicit contract** — Clear API surface for what the frontend can do
4. **Audit trail** — Separate permission entries for auditing

---

## YAML Syntax

Additional APIs are defined at the **end** of `*.aurora.yaml`, after
`aggregateProperties`:

```yaml
aggregateProperties:
  - name: id
    # ... fields ...

additionalApis:
  - path: bounded-context/module/operation-name
    resolverType: query
    httpMethod: post
```

### Properties

| Property       | Required | Values                               | Description                                |
| -------------- | -------- | ------------------------------------ | ------------------------------------------ |
| `path`         | Yes      | `bc/module/operation`                | REST endpoint path and GraphQL name source |
| `resolverType` | Yes      | `query` \| `mutation`                | GraphQL schema placement                   |
| `httpMethod`   | Yes      | `get` \| `post` \| `put` \| `delete` | REST HTTP method                           |

### resolverType + httpMethod Rules (CRITICAL)

Choose the correct combination based on the operation semantics:

```
Does the operation MODIFY data? (create, update, delete, change status, approve)
├─ YES → resolverType: mutation
│  ├─ Creates data?         → httpMethod: post
│  ├─ Updates data?         → httpMethod: put
│  ├─ Deletes data?         → httpMethod: delete
│  └─ State transition?     → httpMethod: post (custom action, not idempotent)
│
└─ NO → resolverType: query
   └─ Always               → httpMethod: post (QueryStatement in body)
```

**Why queries use POST?** Because Aurora queries send `QueryStatement` in the
request body, which is not supported by HTTP GET.

### Naming Convention for `path`

```yaml
# Business Process: bc/module/action-name
- path: iam/account/check-unique-email
- path: iam/user/forgot-password
- path: iam/role/inherit-permissions-role
- path: production-planning/production-order-header/approve

# Tenant: bc/module/tenant/crud-operation
- path: business-partner-portal/partner-address/tenant/paginate
- path: business-partner-portal/partner-address/tenant/find-by-id
- path: business-partner-portal/partner-address/tenant/create
- path: business-partner-portal/partner-address/tenant/update-by-id
- path: business-partner-portal/partner-address/tenant/delete-by-id
```

---

## Decision Tree: Which Strategy?

```
User needs a custom endpoint
│
├─ Is it about TENANT SCOPE? (filter by user's tenants, tenant isolation)
│  │
│  ├─ YES → TENANT API STRATEGY
│  │  │
│  │  ├─ Which CRUD operations need tenant filtering?
│  │  │  ├─ Read (paginate, find-by-id)    → resolverType: query,    httpMethod: post
│  │  │  ├─ Create                          → resolverType: mutation, httpMethod: post
│  │  │  ├─ Update                          → resolverType: mutation, httpMethod: put
│  │  │  └─ Delete                          → resolverType: mutation, httpMethod: delete
│  │  │
│  │  └─ SEE: tenant-apis.md
│  │
│  └─ NO → BUSINESS PROCESS STRATEGY
│     │
│     ├─ What kind of operation?
│     │  ├─ Validation/check (unique email, check password)
│     │  │  └─ resolverType: query, httpMethod: post
│     │  ├─ State transition (approve, reject, cancel)
│     │  │  └─ resolverType: mutation, httpMethod: post
│     │  ├─ Specific data query (get operators, get by role)
│     │  │  └─ resolverType: query, httpMethod: post
│     │  └─ Side-effect action (send email, reset password)
│     │     └─ resolverType: mutation, httpMethod: post
│     │
│     └─ SEE: business-process.md
```

---

## What Aurora CLI Generates

When you add `additionalApis` to the YAML and run
`aurora load back module -n=bc/module -ft`, Aurora generates:

### Backend (`aurora load back`)

For **each** additional API entry, 3 files are generated:

| File       | Location                                                                     | Purpose          |
| ---------- | ---------------------------------------------------------------------------- | ---------------- |
| Controller | `src/@api/<bc>/<module>/controllers/<bc>-<operation>-<module>.controller.ts` | REST endpoint    |
| Resolver   | `src/@api/<bc>/<module>/resolvers/<bc>-<operation>-<module>.resolver.ts`     | GraphQL endpoint |
| Handler    | `src/@api/<bc>/<module>/handlers/<bc>-<operation>-<module>.handler.ts`       | Business logic   |

Plus automatic registration in:

- **`index.ts`** — Exports + adds to `Controllers[]`, `Resolvers[]`,
  `Handlers[]` arrays (marked with `// additionalApis` comment)
- **`.graphql`** — Adds to `Query {}` or `Mutation {}` block (marked with
  `# additionalApis` comment)

### Frontend (`aurora load front`)

For **each** additional API entry, methods are generated in:

| File                  | Generated Content                                                                                          |
| --------------------- | ---------------------------------------------------------------------------------------------------------- |
| `<module>.graphql.ts` | GraphQL query/mutation constants (marked with `// Queries additionalApis` or `// Mutation additionalApis`) |
| `<module>.service.ts` | Service methods that call the GraphQL operations (marked with same comments)                               |

---

## excludedFiles (for Tenant APIs)

When tenant APIs **reuse existing CRUD handlers**, exclude the generated tenant
handlers from the YAML:

```yaml
additionalApis:
  - path: bc/module/tenant/paginate
    resolverType: query
    httpMethod: post

excludedFiles:
  - backend/src/@api/bc/module/handlers/bc-paginate-module-tenant.handler.*
```

This tells Aurora CLI to NOT generate the handler file, because the tenant
controller/resolver will inject the **existing CRUD handler** directly.

**Rule:** Only exclude handlers for Tenant APIs. Business Process APIs always
need their own handlers.

---

## Complete Workflow

### 1. Define in YAML

```yaml
additionalApis:
  - path: production-planning/order/approve
    resolverType: mutation
    httpMethod: post
```

### 2. Regenerate Backend

```bash
aurora load back module -n=production-planning/order -ft
```

### 3. Regenerate Frontend

```bash
aurora load front module -n=production-planning/order -fw
```

### 4. Implement Logic

- **Business Process**: Implement handler logic in the generated
  `@api/.../handlers/` file
- **Tenant**: Add `@TenantPolicy`/`@TenantConstraint` decorators to generated
  controllers and resolvers

### 5. Configure Permissions

- Add the new permission string to the seeder
- Assign to appropriate roles

---

## Detailed References

- [Business Process APIs](business-process.md) — Handler implementation, Command
  delegation, custom @Auth, backend + frontend patterns
- [Tenant APIs](tenant-apis.md) — @TenantPolicy, @TenantConstraint, handler
  reuse, excludedFiles, permission conventions, backend + frontend patterns

---

## Anti-Patterns

| Don't                                                             | Do                                                     |
| ----------------------------------------------------------------- | ------------------------------------------------------ |
| Use standard CRUD with client-side filtering for tenant isolation | Create tenant additional APIs with `@TenantConstraint` |
| Put complex business logic in standard update handler             | Create a dedicated business process API                |
| Skip `excludedFiles` for tenant APIs (generates unused handlers)  | Always exclude tenant handlers that reuse CRUD         |
| Use `httpMethod: get` for queries with `QueryStatement`           | Use `httpMethod: post` (body required)                 |
| Duplicate handler logic between regular and tenant APIs           | Tenant APIs reuse CRUD handlers                        |
| Use `resolverType: mutation` for read-only operations             | Use `resolverType: query` for data retrieval           |

---

## Related Skills

| Skill                  | When to Use Together                                 |
| ---------------------- | ---------------------------------------------------- |
| `aurora-schema`        | Editing YAML files to add `additionalApis` section   |
| `aurora-cli`           | Regenerating module after adding additional APIs     |
| `aurora-development`   | Implementing handler business logic (backend)        |
| `aurora-criteria`      | Building `QueryStatement` filters in handlers        |
| `aurora-cqrs`          | Understanding Command/Query delegation from handlers |
| `conventional-commits` | Committing schema + implementation changes           |
