---
name: catalyst-project-structure
description: >
  Provides structured information about the Aurora Catalyst backend (NestJS) folder hierarchy,
  explaining the purpose and responsibility of each directory and key files. Trigger: When user asks
  about project structure, folder organization, "where is X", or navigating the codebase.
license: MIT
metadata:
  author: aurora
  version: '2.0'
  auto_invoke: 'Navigating project structure, locating files, understanding folder organization'
---

## When to Use

- User asks "where is..." or "where should I put..."
- User needs to understand the project organization
- User asks about naming conventions
- User needs to navigate between layers (API, Application, Domain, Infrastructure)
- User is new to Aurora/NestJS CQRS architecture

---

## Critical Patterns

### Layer Responsibilities

| Layer              | Path                                          | Responsibility                               |
| ------------------ | --------------------------------------------- | -------------------------------------------- |
| **API**            | `src/@api/[package]/[module]/`                | Entry points (REST/GraphQL), DTOs, Resolvers |
| **Application**    | `src/@app/[package]/[module]/application/`    | Handlers and services per operation (CQRS)   |
| **Domain**         | `src/@app/[package]/[module]/domain/`         | Field schemas, value objects, types          |
| **Infrastructure** | `src/@app/[package]/[module]/infrastructure/` | Sequelize models and repositories, mocks     |

### YAML Definitions (Monorepo Root)

The Aurora YAML schemas live at the **monorepo root**, NOT inside `backend/`:

```
<project-root>/cliter/[package]/
├── bounded-context.aurora.yaml     # Bounded context definition
├── CONTEXT.md                      # Business domain documentation
└── [module].aurora.yaml            # Module definition (source of truth)
```

---

## Project Structure

```
backend/
├── src/
│   ├── @api/[package]/                     # API Layer - Entry points
│   │   ├── [package].module.ts             # NestJS module declaration
│   │   ├── [package].seeder.ts             # Package-level seeder
│   │   └── [module]/
│   │       ├── controllers/                # One REST controller per operation
│   │       │   ├── [pkg]-create-[module].controller.ts
│   │       │   ├── [pkg]-find-[module]-by-id.controller.ts
│   │       │   ├── [pkg]-find-[module].controller.ts
│   │       │   ├── [pkg]-get-[modules].controller.ts
│   │       │   ├── [pkg]-paginate-[modules].controller.ts
│   │       │   ├── [pkg]-update-[module]-by-id.controller.ts
│   │       │   └── [pkg]-delete-[module]-by-id.controller.ts
│   │       ├── dto/                        # Data Transfer Objects
│   │       │   ├── [pkg]-create-[module].dto.ts
│   │       │   ├── [pkg]-[module].dto.ts
│   │       │   ├── [pkg]-update-[module]-by-id.dto.ts
│   │       │   ├── [pkg]-update-[modules].dto.ts
│   │       │   └── index.ts
│   │       ├── resolvers/                  # One GraphQL resolver per operation
│   │       │   ├── [pkg]-create-[module].resolver.ts
│   │       │   ├── [pkg]-find-[module]-by-id.resolver.ts
│   │       │   ├── [pkg]-find-[module].resolver.ts
│   │       │   ├── [pkg]-get-[modules].resolver.ts
│   │       │   ├── [pkg]-paginate-[modules].resolver.ts
│   │       │   ├── [pkg]-update-[module]-by-id.resolver.ts
│   │       │   └── [pkg]-delete-[module]-by-id.resolver.ts
│   │       ├── graphql/                    # GraphQL schema definitions
│   │       │   └── [pkg]-[module].graphql
│   │       ├── handlers/                   # API handlers (bridge to application)
│   │       ├── seeder/                     # Data seeders for e2e tests
│   │       └── index.ts                    # Barrel exports
│   │
│   ├── @app/[package]/                     # Application + Domain + Infrastructure
│   │   ├── [package].seed.ts               # Package seed configuration
│   │   ├── index.ts                        # Barrel exports
│   │   └── [module]/
│   │       ├── application/                # CQRS Handlers + Services
│   │       │   ├── create/
│   │       │   │   ├── [pkg]-create-[module].handler.ts
│   │       │   │   └── [pkg]-create-[module].service.ts
│   │       │   ├── delete/
│   │       │   │   ├── [pkg]-delete-[module]-by-id.handler.ts
│   │       │   │   └── [pkg]-delete-[module]-by-id.service.ts
│   │       │   ├── find/
│   │       │   │   ├── [pkg]-find-[module]-by-id.handler.ts
│   │       │   │   ├── [pkg]-find-[module]-by-id.service.ts
│   │       │   │   ├── [pkg]-find-[module].handler.ts
│   │       │   │   └── [pkg]-find-[module].service.ts
│   │       │   ├── get/
│   │       │   │   ├── [pkg]-get-[modules].handler.ts
│   │       │   │   └── [pkg]-get-[modules].service.ts
│   │       │   ├── paginate/
│   │       │   │   ├── [pkg]-paginate-[modules].handler.ts
│   │       │   │   └── [pkg]-paginate-[modules].service.ts
│   │       │   ├── update/
│   │       │   │   ├── [pkg]-update-[module]-by-id.handler.ts
│   │       │   │   └── [pkg]-update-[module]-by-id.service.ts
│   │       │   ├── events/                 # Domain event handlers
│   │       │   └── sagas/                  # CQRS Sagas for side effects
│   │       ├── domain/                     # Domain Layer
│   │       │   ├── [pkg]-[module].field-schema.ts  # Field schema definition
│   │       │   ├── types/                  # Enums and domain types
│   │       │   │   └── index.ts
│   │       │   ├── value-objects/          # Value Objects
│   │       │   └── index.ts
│   │       └── infrastructure/             # Infrastructure Layer
│   │           ├── sequelize/
│   │           │   ├── [pkg]-sequelize-[module].model.ts
│   │           │   └── [pkg]-sequelize-[module].repository.ts
│   │           └── mock/                   # Mock repository for testing
│   │
│   ├── @aurora/                            # Framework Core (DO NOT MODIFY)
│   │   ├── core.module.ts                  # Core module configuration
│   │   ├── shared.module.ts                # Shared module exports
│   │   ├── decorators/                     # Custom decorators (auth, etc.)
│   │   ├── modules/                        # Core modules
│   │   │   ├── criteria/                   # Query criteria configuration
│   │   │   ├── graphql/                    # GraphQL configuration and schema store
│   │   │   ├── lang/                       # Language/locale services
│   │   │   ├── mailer/                     # Mailer client module
│   │   │   └── server-static/              # Static file serving
│   │   └── services/                       # Core services
│   │       ├── bootstrap.service.ts
│   │       └── logger.service.ts
│   │
│   ├── @config/                            # Configuration modules
│   │   └── mailer/                         # Email transport configuration
│   │
│   ├── i18n/                               # Internationalization files
│   │   ├── en/
│   │   │   └── [package].json
│   │   └── es/
│   │       └── [package].json
│   │
│   ├── app.module.ts                       # Root application module
│   ├── app.controller.ts                   # Root controller
│   ├── app.controller.spec.ts              # Root controller tests
│   ├── app.service.ts                      # Root service
│   ├── main.ts                             # Application entry point
│   └── repl.ts                             # REPL mode entry point
│
├── postman/                                # Postman collections (per package)
│   └── [package]/
│
└── test/
    ├── app.e2e-spec.ts                     # Root e2e test
    ├── jest-e2e.json                       # E2E Jest configuration
    └── acceptance/                         # E2E acceptance tests per package
        └── [package]/
```

---

## File Naming Convention

### Controllers & Resolvers (one per operation)

```
[pkg]-create-[module].controller.ts
[pkg]-find-[module]-by-id.controller.ts
[pkg]-find-[module].controller.ts
[pkg]-get-[modules].controller.ts               # Plural for lists
[pkg]-paginate-[modules].controller.ts           # Plural for pagination
[pkg]-update-[module]-by-id.controller.ts
[pkg]-delete-[module]-by-id.controller.ts
```

Resolvers follow the same pattern with `.resolver.ts`.

### Application Handlers & Services

Each operation folder contains a **handler** (CQRS entry point) and a **service** (business logic):

```
[pkg]-create-[module].handler.ts
[pkg]-create-[module].service.ts
[pkg]-find-[module]-by-id.handler.ts
[pkg]-find-[module]-by-id.service.ts
[pkg]-get-[modules].handler.ts
[pkg]-get-[modules].service.ts
[pkg]-paginate-[modules].handler.ts
[pkg]-paginate-[modules].service.ts
[pkg]-update-[module]-by-id.handler.ts
[pkg]-update-[module]-by-id.service.ts
[pkg]-delete-[module]-by-id.handler.ts
[pkg]-delete-[module]-by-id.service.ts
```

### Domain

```
[pkg]-[module].field-schema.ts                   # Field schema definition
```

### Infrastructure

```
[pkg]-sequelize-[module].model.ts                # Sequelize ORM model
[pkg]-sequelize-[module].repository.ts           # Repository implementation
```

---

## Decision Tree: Where to Put Code?

```
Need to add a new field/entity?
  → Modify cliter/[package]/[module].aurora.yaml (at monorepo root)
  → Run Aurora CLI to regenerate

Need custom business logic?
  → Add to the .service.ts in the corresponding operation folder
  → Or create a new service in the application layer

Need new API endpoint?
  → Modify YAML and regenerate
  → Or create custom controller/resolver (rare)

Need to validate data?
  → Add validation in the handler or service
  → Or add class-validator decorators in the DTO

Need to react to domain events?
  → Create event handler in events/ folder
  → Or use sagas for complex workflows

Need database-specific logic?
  → AVOID if possible
  → Implement in the sequelize repository
```

---

## Installed Packages

| Package              | Bounded Context         |
| -------------------- | ----------------------- |
| `authorization-code` | Authentication flows    |
| `iam`                | Identity & Access Mgmt  |
| `library`            | Shared library entities |

---

## Resources

- **YAML Definitions**: See `<project-root>/cliter/[package]/[module].aurora.yaml` for module source
- **Business Context**: See `<project-root>/cliter/[package]/CONTEXT.md` for domain documentation
- **Framework Core**: See `src/@aurora/` for reusable decorators and modules
- **Tests**: See `test/acceptance/[package]/` for e2e test examples
