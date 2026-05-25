---
name: catalyst-project-structure
description: >
  Canonical hierarchy + decision trees for Aurora Catalyst backend (NestJS + DDD). Read this BEFORE
  creating any new file under backend/src/@(api|app|aurora|bridges)/. Covers where each layer lives,
  naming conventions, the @aurora-catalyst-generated + .origin reconciliation pattern (generated
  files ARE editable), and the shadow-module antipattern. Also fires reactively when the user asks
  "where does X go" or "what folder for Y". Loaded automatically by the architecture-checkpoint hook
  when a new architectural file is about to be written.
license: MIT
metadata:
  author: aurora
  version: '3.0'
  auto_invoke: >
    Creating a new file under backend/src/@(api|app|aurora|bridges)/; planning a new module,
    controller, handler, service, port, adapter, or bridge; user asks "where does X go"; 
    architecture-checkpoint hook surfaces a STOP message.
---

## ⚠️ Read this BEFORE writing any new architectural file

The `architecture-checkpoint` PreToolUse hook blocks the first `Write` to any new file in
`backend/src/@(api|app|aurora|bridges)/...` until this skill has been consulted. The skill is your
decision tree for where the code goes, what it gets named, and whether to extend an existing module
or create a new one.

If the hook surfaced the STOP banner — you're in the right place. Use the decision trees below to
verify the target path matches the canonical layout, then retry the Write.

---

## 🔑 The `@aurora-catalyst-generated` header is NOT a fence

Files with `@aurora-catalyst-generated` at the top are STARTING POINTS for customization, NOT
read-only zones. Cliter has a three-way merge system that handles user modifications on regen:

```
On `catalyst generate <bc>/<module>`:

  ┌─────────────────────────────────┐
  │ Current file (your edits)       │
  ├─────────────────────────────────┤
  │ .origin snapshot                │  ← what Cliter last emitted
  ├─────────────────────────────────┤
  │ New template output             │  ← what Cliter would emit now
  └─────────────────────────────────┘
                │
                ▼
   ┌────────────────────────────┐
   │ Three-way merge by Cliter  │
   └────────────────────────────┘
                │
        ┌───────┴───────┐
        ▼               ▼
   No conflict      Conflict
   ─────────       ────────
   Edit kept,     .origin.ts written
   merge clean    for manual reconcile
```

**Therefore**:

| Symptom you want to fix                                                      | Antipattern (do NOT do this)                                                                   | Correct action                                                                                                                                        |
| ---------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| "I need to add a controller to OAuthModule but it's generated"               | Create a parallel `@api/oauth/` shadow module to avoid touching `@api/o-auth/o-auth.module.ts` | Edit `o-auth.module.ts` directly. Add an inline `// manually maintained, re-apply after regen` comment near your edit. Cliter's `.origin` reconciles. |
| "The barrel `@app/o-auth/credential/index.ts` doesn't export my new service" | Re-export from a sibling barrel you create                                                     | Add your service to the existing barrel. It will survive most regens; conflicts surface as `.origin`.                                                 |
| "I need a new operation on an aggregate"                                     | Hand-write controller + handler + service from scratch in a custom dir                         | Declare it as `additionalApis` in the aggregate's `*.aurora.yaml` and regen. Cliter scaffolds the files; you fill the business logic.                 |

See also: `.claude/skills/catalyst-cli/origin-conciliation.md` for the reconciliation workflow, and
memory `[CLI scaffold vs codegen]` for the `.ts` (scaffold) vs `.eta` (regenerable) distinction.

---

## Layer responsibilities

| Layer              | Path                                     | Responsibility                                 | Editable?                                          |
| ------------------ | ---------------------------------------- | ---------------------------------------------- | -------------------------------------------------- |
| **API**            | `src/@api/[bc]/[module]/`                | Entry points (REST/GraphQL), DTOs, Resolvers   | YES (incl. generated files via `.origin`)          |
| **Application**    | `src/@app/[bc]/[module]/application/`    | Handlers and services per operation            | YES (incl. generated files via `.origin`)          |
| **Domain**         | `src/@app/[bc]/[module]/domain/`         | Field schemas, value objects, types            | YES (generated; hand-written sub-files allowed)    |
| **Infrastructure** | `src/@app/[bc]/[module]/infrastructure/` | Sequelize models, repositories, mocks          | YES (incl. generated files)                        |
| **Shared**         | `src/@aurora/`                           | Cross-BC infrastructure (decorators, modules)  | YES — this is hand-written, custom for the project |
| **Cross-BC**       | `src/@bridges/`                          | Ports + adapters bridging two bounded contexts | YES — hand-written, follows cross-BC skill         |

The `@aurora/` layer was historically described as "DO NOT MODIFY". That was WRONG. `@aurora/` is
hand-written shared infrastructure that the project owns and customizes (e.g.,
`@aurora/decorators/auth.decorator.ts`, `@aurora/modules/authentication/`, custom services). Edit
freely.

---

## Where the `.module.ts` lives (composition root convention)

NestJS `@Module()` declarations are **composition roots**, not domain code. They wire controllers
(`@api/`), handlers + services + repositories (`@app/`), and cross-BC adapters (`@bridges/`) into a
single DI container. Conceptually they belong to all three layers at once.

**Convention in Aurora Catalyst**: every BC's `.module.ts` lives in `@api/<bc>/<bc>.module.ts`.

| Module kind              | Path                                                      | Reason                                                |
| ------------------------ | --------------------------------------------------------- | ----------------------------------------------------- |
| BC composition root      | `@api/<bc>/<bc>.module.ts`                                | Cliter-generated; the BC's "front door" for NestJS DI |
| Cross-BC bridges         | `@bridges/bridges.module.ts`                              | Lives with its bridge providers                       |
| Authentication framework | `@aurora/modules/authentication/authentication.module.ts` | Lives with its feature                                |
| App root                 | `src/app.module.ts`                                       | NestJS bootstrap entrypoint                           |

Every module lives **where its feature lives**, except BC composition roots, which live in
`@api/<bc>/`. That's the asymmetry — and it's intentional.

### Why `@api/` and not `@app/` for BC composition roots

The dependency direction in Aurora Catalyst hexagonal layering is:

```
@api → @app → domain
   ↘     ↗
   @bridges
```

`@app` knows nothing about `@api`. Handlers, services, and repositories function without REST or
GraphQL — that's the proof-of-separation: you could swap the entire `@api/` layer and the
application layer would not notice.

If the `.module.ts` lived in `@app/<bc>/`, it would have to register controllers and resolvers from
`@api/`. That forces `@app` to import from `@api`, **inverting the dependency arrow**:

```
@app ↔ @api   ← circular dependency at the architecture level
```

NestJS resolves it at runtime (TypeScript doesn't care about layer rules), but conceptually it's a
ring, not a stack. You lose the property "the domain runs without presentation."

Keeping the module in `@api/` is **continuing the existing direction**: the outer layer (api)
already imports from the inner layer (app) via controllers. The module file participating in that
same direction is consistent, even if the module file itself is "more than just API."

### Why not a dedicated `@composition/` layer

Pure hexagonal would put composition roots in their own layer above api/app/bridges. The cost in
Aurora:

- New path alias to maintain in `tsconfig.json`
- Migrate every BC module + `bridges.module.ts` + `authentication.module.ts`
- Patch Cliter codegen templates
- Update every skill that references `@api/<bc>/<bc>.module.ts`

Benefit: architectural purism. Real-world impact on developers: zero (NestJS DI works the same,
imports are equally discoverable).

**Decision**: don't refactor. Document the convention so the next developer or AI knows it was a
deliberate trade-off, not an oversight.

### What `@api/` means in Aurora Catalyst

Read `@api/` as "**everything the outside world touches of this BC**":

- HTTP endpoints (controllers)
- GraphQL endpoints (resolvers)
- DTOs that cross the wire
- The `<bc>.module.ts` — the NestJS DI handle other modules import to consume the BC

Under that reading, the module file fits naturally. It's not "an HTTP endpoint" but it IS the public
contract for `imports: [IamModule]` consumers.

---

## Decision trees

### "I need a new file. Where does it go?"

```
Is the file a CRUD operation on an aggregate?
├─ YES → Declare it (or `additionalApis`) in cliter/<bc>/<module>.aurora.yaml
│         and regenerate. Cliter creates the scaffold in the right places.
└─ NO  → Continue ↓

Is the file a custom REST/GraphQL endpoint (not aggregate CRUD)?
├─ YES → Goes in `@api/<bc>/<module>/controllers/` (REST) and/or `@api/<bc>/<module>/resolvers/` (GraphQL).
│         Register in the BC's existing `<bc>.module.ts` (yes, even if generated).
└─ NO  → Continue ↓

Is the file a NestJS provider/service that other BCs need to consume?
├─ YES → Declare a port in the CONSUMER BC at `@bridges/<consumer>/<feature>/ports/`,
│         and an adapter in the SUPPLIER BC at `@bridges/<supplier>/<module>/adapters/`.
│         Follow skill `catalyst-cross-bounded-context-ports`. Register both in `BridgesModule`.
└─ NO  → Continue ↓

Is the file a shared utility / decorator / module used by multiple BCs?
├─ YES → Goes in `@aurora/`. Examples: `@aurora/decorators/`, `@aurora/modules/<feature>/`,
│         `@aurora/services/`. Hand-written.
└─ NO  → Continue ↓

Is the file infrastructure-only (cron, retention, background tasks)?
└─ Goes in the module that conceptually OWNS the data. If it touches OAuth tables, it lives
   under `@aurora/modules/authentication/infrastructure/retention/` (organizational) but its
   `@Module({ providers: [...] })` REGISTRATION goes in the consuming application module
   (e.g., `OAuthModule`) to avoid circular imports.
```

### "I need to add a controller. Which module registers it?"

```
Is the controller for an aggregate already covered by Cliter (access-token, client, etc.)?
└─ YES → Cliter handles registration via the auto-generated `<bc>.module.ts`. Just regen.

Is the controller a custom endpoint (e.g., /oauth/token, /.well-known/jwks.json)?
└─ Edit the existing `<bc>.module.ts` directly (even if generated). Add the controller to the
   `controllers: [...]` array. Add `// manually maintained` inline comment. Cliter's `.origin`
   handles three-way merge on next regen.

DO NOT create a sibling module file (e.g., `@api/oauth/oauth.module.ts` next to
`@api/o-auth/o-auth.module.ts`) to host hand-written controllers. That's the shadow-module
antipattern.
```

### "Two modules look like they overlap. What do I do?"

```
Are both modules in the same bounded context conceptually?
└─ YES → Merge: pick one (the generated one if it exists), move the hand-written controllers
          and providers in, delete the redundant module file. Update `app.module.ts` imports.
          The `@aurora-catalyst-generated` header is NOT a barrier — edit.

Are the modules in different bounded contexts (cross-BC dependency)?
└─ Use ports + adapters via `@bridges/`. Skill: `catalyst-cross-bounded-context-ports`.
```

---

## Naming conventions

Controllers, resolvers, handlers, services follow `<bc>-<operation>-<module>(.s)`:

```
o-auth-create-credential.controller.ts           # singular for single-item ops
o-auth-find-credential-by-id.controller.ts
o-auth-get-credentials.controller.ts             # plural for collection ops
o-auth-paginate-credentials.controller.ts
```

Module files: `<bc>.module.ts` for the BC's main module (Cliter-generated). For hand-written
auxiliary modules in the same BC, use a descriptive suffix: `<bc>-<feature>.module.ts`.

Bounded context names use `kebab-case` matching the YAML directory: `o-auth`, `iam`, `library`. The
corresponding URL prefixes also use kebab-case: `/api/o-auth/...`, NOT `/api/oauth/...`.

---

## Installed bounded contexts (live list)

The canonical source is `cliter/` at the monorepo root. As of this skill's last update:

| Path              | Bounded Context | Notes                                                                                |
| ----------------- | --------------- | ------------------------------------------------------------------------------------ |
| `cliter/iam/`     | `iam`           | Identity + Access Management (accounts, users, roles, tenants, permissions)          |
| `cliter/o-auth/`  | `o-auth`        | OAuth2 (clients, applications, access/refresh/credential tokens, authorization-code) |
| `cliter/library/` | `library`       | Sample library entities                                                              |

If you add a new BC to `cliter/`, run `catalyst generate back module ...` and update this table.

---

## Reference

- **YAML schemas**: `<project-root>/cliter/<bc>/<module>.aurora.yaml`
- **Cliter CLI workflow**: `.claude/skills/catalyst-cli/SKILL.md`
- **Origin reconciliation**: `.claude/skills/catalyst-cli/origin-conciliation.md`
- **Cross-BC ports**: `.claude/skills/catalyst-cross-bounded-context-ports/SKILL.md`
- **Handler composition**: `.claude/skills/catalyst-handler-composer/SKILL.md`
- **Hook source**: `.claude/hooks/architecture-checkpoint.ts`
