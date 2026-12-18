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
  version: '3.1'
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
read-only zones. The Catalyst CLI has a three-way merge system that handles user modifications on
regen:

```
On `catalyst generate <bc>/<module>`:

  ┌─────────────────────────────────┐
  │ Current file (your edits)       │
  ├─────────────────────────────────┤
  │ .origin snapshot                │  ← what the Catalyst CLI last emitted
  ├─────────────────────────────────┤
  │ New template output             │  ← what the Catalyst CLI would emit now
  └─────────────────────────────────┘
                │
                ▼
   ┌─────────────────────────────────┐
   │ Three-way merge by Catalyst CLI │
   └─────────────────────────────────┘
                │
        ┌───────┴───────┐
        ▼               ▼
   No conflict      Conflict
   ─────────       ────────
   Edit kept,     .origin.ts written
   merge clean    for manual reconcile
```

**Therefore**:

| Symptom you want to fix                                                      | Antipattern (do NOT do this)                                                                   | Correct action                                                                                                                                                  |
| ---------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| "I need to add a controller to OAuthModule but it's generated"               | Create a parallel `@api/oauth/` shadow module to avoid touching `@api/o-auth/o-auth.module.ts` | Edit `o-auth.module.ts` directly. Add an inline `// manually maintained, re-apply after regen` comment near your edit. the Catalyst CLI's `.origin` reconciles. |
| "The barrel `@app/o-auth/credential/index.ts` doesn't export my new service" | Re-export from a sibling barrel you create                                                     | Add your service to the existing barrel. It will survive most regens; conflicts surface as `.origin`.                                                           |
| "I need a new operation on an aggregate"                                     | Hand-write controller + handler + service from scratch in a custom dir                         | Declare it as `additionalApis` in the aggregate's `*.module.yaml` and regen. Catalyst scaffolds the files; you fill the business logic.                         |

See also: `.claude/skills/catalyst-cli/origin-conciliation.md` for the reconciliation workflow, and
memory `[CLI scaffold vs codegen]` for the `.ts` (scaffold) vs `.eta` (regenerable) distinction.

---

## Layer responsibilities

| Layer              | Path                                     | Responsibility                                                                                                            | Editable?                                          |
| ------------------ | ---------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------- |
| **API**            | `src/@api/[bc]/[module]/`                | Entry points (REST/GraphQL), DTOs, Resolvers                                                                              | YES (incl. generated files via `.origin`)          |
| **Application**    | `src/@app/[bc]/[module]/application/`    | Handlers and services per operation                                                                                       | YES (incl. generated files via `.origin`)          |
| **Domain**         | `src/@app/[bc]/[module]/domain/`         | Field schemas, value objects, types                                                                                       | YES (generated; hand-written sub-files allowed)    |
| **Infrastructure** | `src/@app/[bc]/[module]/infrastructure/` | Drizzle schema (`*.schema.ts`, `pgTable`) + repository classes (`*.repository.ts`, extending `DrizzleCatalystRepository`) | YES (incl. generated files)                        |
| **Shared**         | `src/@aurora/`                           | Cross-BC infrastructure (decorators, modules)                                                                             | YES — this is hand-written, custom for the project |
| **Cross-BC**       | `src/@bridges/`                          | Ports + adapters bridging two bounded contexts                                                                            | YES — hand-written, follows cross-BC skill         |

The `@aurora/` layer was historically described as "DO NOT MODIFY". That was WRONG. `@aurora/` is
hand-written shared infrastructure that the project owns and customizes (e.g.,
`@aurora/decorators/auth.decorator.ts`, `@aurora/modules/authentication/`, custom services). Edit
freely.

---

## `WrapperType<T>` on a decorated property typed with a class

Use `WrapperType<T>` (imported from `@aurorajs.dev/core-back`) whenever a decorated property or
constructor parameter is typed as another class that can sit on the other side of an import cycle —
every relation-typed DTO property (`account?: WrapperType<IamAccountDto>`) is the recurring case,
generated that way by the CLI templates. Reason: `emitDecoratorMetadata` reads a direct class
reference eagerly into `design:type`, and native ESM's per-binding TDZ throws if the cycle has not
finished evaluating; `WrapperType<T>` is an identity alias (`T` at compile time, `T` at runtime)
that makes TypeScript emit `Object` instead. It changes nothing else — Swagger's own
`@ApiProperty({ type: () => X })` factory is unaffected.

---

## Where the `.module.ts` lives (composition root convention)

NestJS `@Module()` declarations are **composition roots**, not domain code. They wire controllers
(`@api/`), handlers + services + repositories (`@app/`), and cross-BC adapters (`@bridges/`) into a
single DI container.

**Convention**: every BC's `.module.ts` lives in `@api/<bc>/<bc>.module.ts`.

| Module kind              | Path                                                      | Reason                                                  |
| ------------------------ | --------------------------------------------------------- | ------------------------------------------------------- |
| BC composition root      | `@api/<bc>/<bc>.module.ts`                                | Catalyst-generated; the BC's "front door" for NestJS DI |
| Cross-BC bridges         | `@bridges/bridges.module.ts`                              | Lives with its bridge providers                         |
| Authentication framework | `@aurora/modules/authentication/authentication.module.ts` | Lives with its feature                                  |
| App root                 | `src/app.module.ts`                                       | NestJS bootstrap entrypoint                             |

Every module lives **where its feature lives**, except BC composition roots, which live in
`@api/<bc>/`. That asymmetry is intentional.

**WHY `@api/` and not `@app/`** — the dependency direction is `@api → @app → domain` (with
`@bridges` to the side). `@app` knows nothing about `@api`: handlers and repositories run without
REST or GraphQL. If the module lived in `@app/<bc>/` it would have to register controllers and
resolvers from `@api/`, inverting that arrow into a cycle (`@app ↔ @api`) and breaking the property
"the domain runs without presentation". Keeping the module in `@api/` continues the existing
direction (outer layer imports inner). Read `@api/` as "everything the outside world touches of this
BC" — endpoints, DTOs, AND the `<bc>.module.ts` that other modules import (`imports: [IamModule]`).

> A dedicated `@composition/` layer would be "purer" hexagonal, but the cost (new tsconfig alias,
> migrate every BC module + bridges + authentication, patch Catalyst templates, update every skill)
> buys zero developer benefit. Deliberate trade-off, not an oversight — don't refactor.

---

## Hand-written protocol-flow endpoints (non-aggregate)

Sometimes a BC needs hand-written REST/GraphQL endpoints that are NOT CRUD on a Catalyst-managed
aggregate. Examples: OAuth2 token issuance (`POST /api/o-auth/token`), the JWKS endpoint
(`GET /.well-known/jwks.json`), webhook receivers, protocol flows. These are **first-class features
of the BC**, not Catalyst-managed aggregates.

### The convention: SAME shape as a Catalyst aggregate, barrel-and-spread into `<bc>.module.ts`

Each Catalyst aggregate has an `index.ts` barrel (e.g. `@api/o-auth/application/index.ts`) that
imports its controllers + resolvers and re-exports them as ARRAYS (`OAuthApplicationApiControllers`,
`OAuthApplicationApiResolvers`), which `<bc>.module.ts` then spreads into its `controllers:` /
`providers:` arrays. **Hand-written flows follow the SAME pattern** — a `<flow>/` dir with the same
subdir layout and a barrel, spread into the generated `<bc>.module.ts`. No dedicated
`<flow>.module.ts`: a flow is a feature of the BC, not its own BC, so splitting it into a separate
NestJS module fragments the BC's surface for no benefit. The familiarity matters: the next reader
sees ONE convention for aggregates and flows, not two.

```
@api/<bc>/<flow>/
├── index.ts                    ← barrel — exports flow-scoped arrays
├── controllers/                ← REST controllers (one per endpoint)
│   ├── <bc>-<action>-<entity>.controller.ts
│   └── <bc>-<action>-<entity>.controller.spec.ts
├── resolvers/                  ← GraphQL resolvers (one per mutation/query)
│   ├── <bc>-<action>-<entity>.resolver.ts
│   └── <bc>-<action>-<entity>.resolver.spec.ts
└── graphql/                    ← GraphQL schema fragments
    └── <flow>.graphql
```

### `<flow>/index.ts` shape (mirrors aggregate barrels)

```typescript
// @api/<bc>/<flow>/index.ts
export const <Bc>FlowsApiControllers = [<FlowFooController>, <FlowBarController>];
export const <Bc>FlowsApiResolvers   = [<FlowFooResolver>];
export const <Bc>FlowsApiHandlers    = [<FlowFooHandler>, <FlowBarHandler>];
```

### Registration in the Catalyst-generated `<bc>.module.ts`

```typescript
// @aurora-catalyst-generated <bc>/<bc>.module.ts (header preserved)
import { <Bc>ApplicationApiControllers, <Bc>ApplicationApiResolvers } from './application';
import { <Bc>FlowsApiControllers, <Bc>FlowsApiHandlers, <Bc>FlowsApiResolvers } from './flows';

@Module({
  controllers: [
    ...<Bc>ApplicationApiControllers,
    ...<Bc>FlowsApiControllers,        // spread the flow barrel
  ],
  providers: [
    ...<Bc>ApplicationApiResolvers,
    ...<Bc>FlowsApiResolvers,
    ...<Bc>FlowsApiHandlers,
    <SubHandlerA>,                     // sub-handlers needing intra-module DI
    <SubHandlerB>,
  ],
})
export class <Bc>Module {}
```

Spreading the flow arrays into the generated module IS the convention — it is not "polluting" the
module. The three-way merge reconciles it; conflicts surface as `.origin` and are rare because the
spread lines are stable.

### Composite handlers — one business flow, two transports

When the same business flow is exposed over BOTH REST and GraphQL (e.g., OAuth impersonation via
`POST /api/o-auth/impersonate` AND the GraphQL `oAuthCreateImpersonateToken` mutation), all business
logic — including dispatch between variants (AUTHORIZATION_CODE vs REFRESH_TOKEN vs ...) — MUST live
in a single handler in `@app/<bc>/<flow>/application/`. The controllers and resolvers parse the
transport shape and call that handler. They MUST NOT each implement their own dispatch. See
`catalyst-handler-composer` SKILL.md, "Composite handlers", for the dispatch pattern.

### Worked example — OAuth2 flows in this repo

```
@api/o-auth/flows/
├── index.ts                                 ← exports OAuthFlowsApi{Controllers,Resolvers,Handlers}
├── controllers/
│   ├── o-auth-create-token.controller.ts    + .spec.ts   (REST only)
│   ├── o-auth-sign-in.controller.ts         + .spec.ts   (REST only: it sets a cookie)
│   └── o-auth-get-jwks.controller.ts        + .spec.ts
├── resolvers/
│   └── o-auth-create-impersonate-token.resolver.ts + .spec.ts   (GraphQL twin of its controller)
└── graphql/
    └── flows.graphql

@app/o-auth/flows/application/create-token/
├── o-auth-create-token.handler.ts           (composite — dispatches AUTHORIZATION_CODE vs REFRESH_TOKEN)
└── services/
    ├── o-auth-create-token-authorization-code.service.ts  (variant — injected by composite)
    └── o-auth-create-token-refresh.service.ts             (variant — injected by composite)
```

`@api/o-auth/o-auth.module.ts` imports `OAuthFlowsApiControllers` + `OAuthFlowsApiResolvers` from
`./flows` and spreads them; the composite + sub-handlers come in via `OAuthFlowsHandlers` from
`@app/o-auth/flows`.

### Antipattern — flat files in the directory root

```
@api/<bc>/<flow>/
├── action.controller.ts          ← FLAT — wrong
├── action.resolver.ts             ← FLAT — wrong
└── <flow>.graphql                ← FLAT — wrong
```

Apply the canonical `controllers/` + `resolvers/` + `graphql/` subdirs instead. The flat layout
looks "lighter" but forces the reader to switch mental models between "subdirs" (aggregates) and
"flat" (flows). The project picked subdirs.

### Antipattern — a parallel shadow module

Do NOT create a sibling top-level module (e.g. `@api/oauth/oauth.module.ts` next to
`@api/o-auth/o-auth.module.ts`) to host hand-written controllers. That is the shadow-module
antipattern: it ESCAPES the Catalyst CLI conventions by creating a parallel BC. The flow lives
INSIDE the BC's directory and registers via the existing barrel-and-spread — a single composition
root per BC.

---

## Auxiliary / helper functions — placement by scope

Not every piece of logic is a handler, service, guard, or adapter. Sometimes you need a **pure
auxiliary function**: a plain function with no dependency injection, no NestJS decorators, no state
— it takes input and returns output (or throws). Real examples in this repo:
`oAuthSafeStringCompare`, `oAuthParseBasicAuth`, `hubValidateRedirectUri`.

Where such a function lives is decided by ONE question: **how widely is it reused?** Location
follows the consumer, not the conceptual origin of the logic. (A redirect-URI validator is
conceptually "OAuth-ish", but if only hub consumes it and its errors are `hub.error.*`, it is a hub
function.)

### The scope decision tree

```
Who consumes this function?
├─ ONE module only
│     → @app/<bc>/<module>/shared/functions/<bc>-<verb>-<noun>.function.ts
│
├─ SEVERAL modules of the SAME bounded context
│     → @app/<bc>/shared/functions/<bc>-<verb>-<noun>.function.ts
│
└─ SEVERAL bounded contexts (backend only)
      → does NOT live in @app/. Upstream it to @aurorajs.dev/core-back.
        This is a SEPARATE, concrete task (a cross-package change) — open a task to
        upstream it; do NOT inline a core-back change into an unrelated feature PR.
```

The first two tiers live inside the BC's `@app/` tree. The last two **leave the app** — they belong
to the shared packages, and moving them is a deliberate cross-package task you schedule separately.
WHY: an `@app/<bc>` function that another BC imports re-creates the cross-BC coupling the
`@bridges/` layer exists to mediate; promoting a genuinely shared helper to `core-back` removes the
coupling instead of hiding it.

### Naming + the mandatory two-barrel rule

| Aspect          | Convention                                  | Example                                      |
| --------------- | ------------------------------------------- | -------------------------------------------- |
| File            | `<bc>-<verb>-<noun>.function.ts`            | `hub-validate-redirect-uri.function.ts`      |
| Exported symbol | `<bc><Verb><Noun>` (camelCase, bc-prefixed) | `hubValidateRedirectUri`                     |
| Spec            | `<same>.function.spec.ts`, co-located       | `hub-validate-redirect-uri.function.spec.ts` |

When you create a `shared/` directory, it MUST carry BOTH barrels:

- `shared/functions/index.ts` — re-exports each `*.function.ts`.
- `shared/index.ts` — re-exports `./functions` (and any sibling like `./services`).

Consumers import from the `shared` barrel (`@app/<bc>/<module>/shared`), not by reaching into the
`functions/` file directly.

> Note: `@app/o-auth/shared/` predates this convention — it has a single `shared/index.ts` that
> re-exports each function file and NO `shared/functions/index.ts`. It is grandfathered; do NOT
> retrofit it as part of unrelated work. New `shared/` directories use the two-barrel layout.

### Report cubes — placement by fact-table ownership

A **report cube** (`ReportCube`, see skill `catalyst-report-creator`) is plain data too — no DI, no
decorators — but its placement rule is NOT reuse-scope like the functions above; it is **fact-table
ownership** (design D14 of `harden-report-engine-extension-points`):

```
backend/src/@app/<bc>/shared/cubes/<name>.cube.ts
```

`<bc>` is the bounded context that owns the cube's FACT table — even when the cube's `key` names a
different domain context, and even when the report engine itself is a `reporting` BC concern.
Example: `accounts-by-role`'s fact table is `iam_account`, so the file lives at
`@app/iam/shared/cubes/accounts-by-role.cube.ts`, NOT under `@app/reporting/`. It carries the SAME
mandatory two-barrel rule as the functions above: `shared/cubes/index.ts` re-exports each
`*.cube.ts`, re-exported in turn from `shared/index.ts`. The cube is registered with
`ReportEngineModule.forFeature([...])` in that SAME BC's own generated `@api` module — never in
`@api/reporting/reporting.module.ts`, which only imports `ReportEngineModule.forRoot()` (the single
registry, imported once). Full contract: skill `catalyst-report-creator`.

### Anti-pattern — a pure function under `@bridges/.../adapters/`

`@bridges/` is EXCLUSIVELY for cross-BC ports + adapters: injectable providers that bridge two
bounded contexts (the 4-file port + token + adapter + bridge pattern — see skill
`catalyst-cross-bounded-context-ports`). A pure stateless helper is NOT a bridge adapter: it has no
port, it is not injectable, it does not bridge two BCs by itself. Placing it there mislabels a plain
helper as cross-BC infrastructure plumbing.

A new-file write of any `@app/**/shared/functions/*.function.ts` triggers an advisory nudge from the
`architecture-checkpoint` hook restating this decision tree.

## Mail classes — shape and placement

A **mail class** is the single place that composes one template mail: it receives only the business
data of that mail and returns the subject, the template and the template data. It is compatible with
the official `@nestjs/mail` model of `@nestjs-modules/mailer` 4. The code that sends it passes
recipients and business data and never builds the subject, picks the template or shapes the context.

```ts
@Injectable()
export class IamPasswordResetMail implements Mailable<IamPasswordResetMailData> {
  constructor(private readonly i18n: I18nService) {}

  render(data: IamPasswordResetMailData): MailableContent {
    return {
      subject: this.i18n.t('iam.PasswordRecovery', { lang: data.lang }), // translated INSIDE the class
      template: 'forgot-password.mjml',
      context: { lang: data.lang, resetLink: data.resetLink /* ... */ },
    };
  }
}

await this.mailerService.send(IamPasswordResetMail, { to: email, data });
```

- **Registration:** a provider of the BC composition root (the module's `*Services` array in its
  barrel customization region, or the customization region of `@api/<bc>/<bc>.module.ts`). The send
  still passes the CLASS; registering it makes a missing dependency fail the boot instead of the
  first send.
- **Language:** the sender resolves the recipient's language and passes it in `data`.
- **No `idempotencyKey` by default:** a key gives the mail a fixed `Message-ID`, and then the mailer
  also retries a send that timed out after the data may have gone out, so a second copy can arrive.
  Pass one only where that duplicate is acceptable and the call is not awaited inline.
- **Naming:** file `<bc>-<name>.mail.ts` (spec beside it), class `<Bc><Name>Mail`, data type
  `<Bc><Name>MailData`.
- **A mail with its own bodies** (a forward, a mailbox send) is not a mail class: it goes through the
  same `send()` with plain options.

### Placement — where the senders live

```
Who sends this mail?
├─ ONE module only
│     → @app/<bc>/<module>/application/mails/<bc>-<name>.mail.ts   (imported by the module barrel)
│
├─ SEVERAL modules of the SAME bounded context
│     → @app/<bc>/shared/mails/<bc>-<name>.mail.ts                 (two barrels: shared/mails/index.ts
│                                                                   + shared/index.ts)
│
└─ SEVERAL bounded contexts
      → the mail STAYS in the bounded context that owns its content. The others ask for the send
        through a port of their own in @bridges/ (HR-BRIDGES-004) — never import it from @app/<other-bc>/.
```

There is no `<module>/shared/mails/`: a module-level `shared/` contradicts "used by one module".
`application/mails/` is a folder because `application/` holds intention folders (`create/`,
`forgot-password/`, ...); a loose file would break that reading.

---

## Decision trees

The full reasoning for each branch lives in the sections above — these are quick routers.

### "I need a new file. Where does it go?"

```
Is the file a CRUD operation on an aggregate?
├─ YES → Declare it (or `additionalApis`) in blueprint/<bc>/<module>.module.yaml and regen.
└─ NO  → ↓

Is it a hand-written REST/GraphQL endpoint, NOT a Catalyst aggregate op?
(OAuth token endpoint, JWKS, webhooks, protocol flows)
├─ YES → § "Hand-written protocol-flow endpoints". TL;DR: a `<flow>/` dir under @api/<bc>/ with the
│         SAME subdir shape the Catalyst CLI uses (controllers/ resolvers/ graphql/) + a barrel, spread into
│         the generated <bc>.module.ts. NO dedicated <flow>.module.ts. NOT flat files.
└─ NO  → ↓

Is it a PURE auxiliary/helper function (plain fn, no DI, no decorators)?
├─ YES → § "Auxiliary / helper functions". Place by reuse scope; naming <bc>-<verb>-<noun>.function.ts;
│         two barrels required. NEVER under @bridges/.../adapters/.
└─ NO  → ↓

Is it a template e-mail (a class that renders a subject + template + data for MailerService.send)?
├─ YES → § "Mail classes — shape and placement". One sending module: @app/<bc>/<module>/application/mails/;
│         several modules of one BC: @app/<bc>/shared/mails/ (two barrels); another BC needs it: it stays
│         in the owner BC and the other asks through an @bridges port. Naming <bc>-<name>.mail.ts.
└─ NO  → ↓

Is it a report cube (ReportCube — a whitelist for the report engine)?
├─ YES → @app/<bc>/shared/cubes/<name>.cube.ts, where <bc> owns the FACT table (not necessarily
│         the BC in the cube's key). Two barrels required (shared/cubes/index.ts +
│         shared/index.ts). Register with ReportEngineModule.forFeature([...]) in THAT BC's own
│         @api module. Skill: catalyst-report-creator.
└─ NO  → ↓

Is it the declaration of a BullMQ queue (name, concurrency, retention) a BC owns?
├─ YES → QueueDeclarationModule.forFeature([...]) in the BC's own @config/bullmq/<bc>-queue.module.ts;
│         queue-manager collects it. README: backend/src/@aurora/modules/queue-declaration/README.md.
└─ NO  → ↓

Is it exposing application data to an external AI client over MCP (the `/mcp` endpoint, its tools, or
the audience/discovery rules around it)?
├─ YES → the `mcp` framework package (manifest blueprint/packages/mcp.yaml): backend/src/@app/mcp/
│         (domain, tools, GraphQL client) + backend/src/@api/mcp/ (module, controllers, guard, filter)
│         + backend/src/@config/mcp/. A module is exposed by `hasMcp: true` in its YAML, never by code in
│         those folders. README: backend/src/@app/mcp/README.md.
└─ NO  → ↓

Is it a NestJS provider/service that OTHER BCs need to consume?
├─ YES → Port in CONSUMER BC at @bridges/<consumer>/<feature>/ports/; adapter in SUPPLIER BC at
│         @bridges/<supplier>/<module>/adapters/. Register both in BridgesModule.
│         Skill: catalyst-cross-bounded-context-ports.
└─ NO  → ↓

Is it a shared utility / decorator / module used by multiple BCs?
├─ YES → @aurora/ (decorators/, modules/<feature>/, services/). Hand-written.
└─ NO  → ↓

Is it infrastructure-only (cron, retention, background tasks)?
└─ Place it in the BC that OWNS the data, at @app/<bc>/shared/services/, registered (provider only,
   NOT exported) in the BC's <bc>.module.ts. WHY: living in @aurora would require an
   @aurora → @app/<bc> import — an upward inversion forbidden by HR-PORTS-001. The service knows the
   BC's tables/env/aggregates, so the whole file moves to the BC and its repo imports become intra-BC.
   REAL EXAMPLE: @app/o-auth/shared/services/token-retention.service.ts, registered in o-auth.module.ts.
```

### "Two modules look like they overlap. What do I do?"

```
Same bounded context conceptually?
└─ YES → Merge: keep one (the generated one if it exists), move the hand-written controllers and
          providers in, delete the redundant module file, update app.module.ts imports.
          The @aurora-catalyst-generated header is NOT a barrier — edit.

Different bounded contexts (cross-BC dependency)?
└─ Ports + adapters via @bridges/. Skill: catalyst-cross-bounded-context-ports.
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

Module files: `<bc>.module.ts` for the BC's main module (Catalyst-generated). A BC has a SINGLE
composition root — do not hand-write extra `*.module.ts` files inside it (flows register via
barrel-and-spread; see § "Hand-written protocol-flow endpoints").

Bounded context names use `kebab-case` matching the YAML directory: `o-auth`, `iam`, `hub`. The
corresponding URL prefixes also use kebab-case: `/api/o-auth/...`, NOT `/api/oauth/...`.

---

## Installed bounded contexts

The canonical, always-current source is the `blueprint/` directory at the monorepo root — each
subdirectory (except `business-rules/`, `harness-rules/`) is a bounded context with its
`*.module.yaml` schemas. Do NOT maintain a duplicate list here; it rots immediately. To see what's
installed, list `blueprint/`. To add a BC, create its `blueprint/<bc>/` schemas and run
`catalyst generate back module ...`.

---

## Test file placement

| Kind                     | Location                                                                            | Notes                                                                                                                                                                                                                                                                                |
| ------------------------ | ----------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Unit `.spec.ts`          | Co-located next to the file under test (e.g. `handler.spec.ts` beside `handler.ts`) | Discovered by `backend/vitest.config.ts`'s `include` glob                                                                                                                                                                                                                            |
| App-level scaffold smoke | `backend/test/app.e2e-spec.ts`                                                      | Stays at `test/` root; not a BC acceptance test                                                                                                                                                                                                                                      |
| BC e2e / acceptance      | `backend/test/acceptance/<bounded-context>/`                                        | One folder per bounded context (or shared module) under test. Name it after the `blueprint/<bc>` directory for Catalyst-managed BCs (e.g. `o-auth`, `iam`, `hub`), or after the `@aurora`/`@app` module for hand-written features with no `blueprint/` entry (e.g. `authentication`) |

**Import style in acceptance tests**: use the `@`-aliases (`@api/`, `@app/`, `@aurora/`,
`@bridges/`, `@config/`) for anything inside `src/@…/`. Both `backend/vitest.config.e2e.ts` (via the
`vite-tsconfig-paths` plugin) and `tsconfig.json` map these aliases to `src/@…/`, so the imports are
location-independent — depth from `test/acceptance/<bc>/` does not matter. Only `src/app.module` and
other top-level `src/` files that have no alias need a relative path (`../../../src/…`).

## Import specifiers — explicit, always

Every relative or aliased specifier is explicit ESM: a FILE target ends in `.js`
(`./tag.repository.js`), a BARREL directory target (one carrying an `index.ts`) ends in `/index.js`
(`@app/iam/tag/index.js`, `./domain/index.js`). A bare package specifier (`@nestjs/common`, `rxjs`,
`dayjs`) gains nothing — its own `exports` map resolves it. Node's ESM loader requires this form
once a package declares `"type": "module"`; TypeScript under `module: nodenext` refuses to compile
the extensionless form (`TS2307`) rather than silently resolving it.

```typescript
// Barrel target (directory carrying an index.ts)
import { IamCreateTagService, IamFindTagByIdService } from '@app/iam/tag/index.js';

// File target
import { IamCreateTagHandler } from './iam-create-tag.handler.js';

// Bare package — untouched
import { EventEmitter2 } from '@nestjs/event-emitter';
```

This binds hand-written AND generated code identically: `catalyst generate` declares the full
specifier at every template call site (golden rule 1 — the generator states what it wants, it never
infers a barrel vs. a file from the bare path string), so a freshly generated module compiles under
`nodenext` with no hand edit. `tsc` rejects a specifier missing its suffix in an `import`/`export`
statement with `TS2307`/`TS2835`. A specifier written as a string argument (`vi.mock('…')`,
`vi.importMock('…')`, `vi.importActual('…')`) is not checked by the compiler and takes the same
explicit form by hand.

## Reference

- **YAML schemas**: `<project-root>/blueprint/<bc>/<module>.module.yaml`
- **Catalyst CLI workflow**: `.claude/skills/catalyst-cli/SKILL.md`
- **Origin reconciliation**: `.claude/skills/catalyst-cli/origin-conciliation.md`
- **Cross-BC ports**: `.claude/skills/catalyst-cross-bounded-context-ports/SKILL.md`
- **Handler composition**: `.claude/skills/catalyst-handler-composer/SKILL.md`
- **Hook source**: `.claude/hooks/architecture-checkpoint.ts`
