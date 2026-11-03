---
scope: project
bounded_contexts: []
last_updated: 2026-11-03
keywords:
  - cross-bc
  - cross-bounded-context
  - puente entre bounded contexts
  - port
  - adapter
  - adaptador
  - bridges
  - dependency inversion entre BCs
  - app no importa otro app
  - crossBcRelations
  - aurora-drizzle-schema
  - projectCrossBcRelations
  - project.composition
paths:
  - backend/src/@bridges/**
  - backend/src/@config/drizzle/aurora-drizzle-schema.ts
  - backend/src/project.composition.ts
  - backend/src/@app/**/domain/**/*.field-schema.ts
  - backend/src/@app/**/infrastructure/drizzle/*.schema.ts
---

# Cross-BC bridges (ports y adapters)

> **Glosario**:
>
> - **Consumer BC**: bounded context que necesita datos/operaciones de otro BC.
> - **Supplier BC**: bounded context que ofrece esos datos/operaciones.
> - **Port**: interface que declara el consumer en `@bridges/<consumer-bc>/`.
> - **Adapter**: implementación del port, vive en `@bridges/<supplier-bc>/` (en `@bridges/<consumer-bc>/`
>   cuando el supplier se distribuye en un paquete instalable sin el consumer, E3 de HR-BRIDGES-003).
> - **`@bridges/<bc>/`**: cara EXTERNA del BC (contratos cross-BC). `@app/<bc>/`: cara INTERNA
>   (handlers, services, repositories, models). Juntos forman el BC completo.

---

## HR-BRIDGES-001 — Cross-BC ports y adapters viven en @bridges/

| Campo     | Valor                                                                                                 |
| --------- | ----------------------------------------------------------------------------------------------------- |
| Estado    | `derogated`                                                                                           |
| Severidad | `blocking`                                                                                            |
| Origen    | spec `openspec/specs/cross-bc-ports/spec.md` (convención formalizada); supersede `feedback_cross_bc_adapter_location.md`, que toleraba adapters en `@app/`. Superseded by **HR-BRIDGES-002** (task T-19, see `### Derogación`). |

### Enunciado

Toda dependencia cross-BC se materializa bajo `backend/src/@bridges/<bc>/`, NUNCA bajo `@app/<bc>/`
ni `@api/<bc>/`. `@bridges/<bc>/` es la cara externa del BC (los contratos cross-BC); `@app/<bc>/`
es la interna (handlers, services, repositories). Juntos forman el BC completo. Gracias a esta
separación, la regla **"ningún archivo bajo `@app/<bc>/` importa de otro `@app/<other-bc>/`"** pasa
a ser ENFORCEABLE POR LINTER (un regex de una línea en eslint), algo imposible en la convención DDD
canónica donde los adapters cross-BC viven en `@app` y violarían `@app → @app` por diseño. Aurora
DIVERGE INTENCIONALMENTE del DDD literal de Evans/Vernon (que coloca el port con su consumer y el
adapter con su supplier, ambos dentro del dominio): Catalyst, como meta-framework, trata la
integración cross-BC como un concern separable y lo materializa en `@bridges/`.

### Casos exhaustivos

| #   | Situación                                                                                  | ¿Permitido? | Acción correcta                                                                                                       |
| --- | ------------------------------------------------------------------------------------------ | ----------- | --------------------------------------------------------------------------------------------------------------------- |
| 1   | Declarar un port para que un consumer BC lea datos de otro BC                               | SÍ          | `@bridges/<consumer-bc>/<feature>/ports/<thing>.port.ts` + `<thing>.token.ts` (Symbol DI co-localizado).              |
| 2   | Implementar ese port (adapter)                                                              | SÍ          | `@bridges/<supplier-bc>/<module>/adapters/<thing>.adapter.ts`, nombrado con prefijo del **supplier**, `@Injectable()`. |
| 3   | Colocar el port en `@app/<consumer>/shared/ports/` o el adapter en `@app/<supplier>/.../infrastructure/adapters/` | **NO**      | Moverlos a `@bridges/<bc>/<feature>/`. Esa ubicación rompe la regla `@app → @app` enforceable por linter.             |
| 4   | Que un handler/módulo de `@app/<consumer>` importe directamente de `@app/<supplier>`        | **NO**      | Inyectar el port por token (`@Inject(TOKEN)`); la resolución la sirve `BridgesModule` (`@Global`).                    |

> **Aclaración aditiva al caso 1 (no deroga, no cambia el resultado `SÍ`, no crea id nueva):**
> cuando el BC lector es un **BC de capacidad de plataforma** (p.ej. `tools`, no un BC de dominio
> par como `iam` u `o-auth`) y el contrato es **consumer-agnostic** (todo método discrimina al
> llamante SOLO por un parámetro tipo `entityType`, y el DTO devuelto es un snapshot mínimo sin
> proyección específica de un consumidor concreto), el puerto y su token PUEDEN vivir en el
> territorio del **supplier** (`@bridges/<supplier-bc>/<feature>/ports/`) en vez del consumidor —
> variante open-host / published-language. El caso 1 sigue siendo `SÍ` sin cambios: el puerto
> sigue bajo `@bridges/`, sin ningún import `@app → @app`. Precedentes: `TOOLS_CUSTOM_FIELD_ENTITY_REGISTRAR`
> (write port) y `TOOLS_KEY_VALUE_CONFIG`; ejemplo trabajado: `TOOLS_CUSTOM_FIELD_DEFINITION_READER`
> (`@bridges/tools/custom-field/ports/`). Ver skill `catalyst-cross-bounded-context-ports`
> (sección "Platform-capability read port") y `openspec/specs/cross-bc-ports/spec.md`.

### Anchor patterns

Un futuro guard debe vigilar:

- Cualquier `*.adapter.ts` o `*.port.ts` cross-BC bajo `backend/src/@app/**/infrastructure/adapters/**`
  o `@app/**/ports/**`: ubicación incorrecta, deben vivir en `@bridges/`.
- Un import en un archivo bajo `backend/src/@app/<bc>/**` que resuelva a `@app/<other-bc>/**` o
  `@api/<other-bc>/**` (cross-`@app` directo): viola la separación; debe pasar por un port de
  `@bridges/`.
- Un `bridges.module.ts` que exporte clases de adapter o services concretos del supplier en lugar de
  solo los Symbols (tokens).

### Reglas relacionadas

- **HR-PORTS-001** — el patrón ports/adapters como default para deps cross-layer `@aurora ↔ app`;
  misma mecánica de dependency inversion, distinta frontera (framework↔app vs BC↔BC).
- **HR-BRIDGES-002** — replacement since 2026-09-13 (see `### Derogación`), itself replaced by
  **HR-BRIDGES-003** on 2026-10-12.

### Derogación

**2026-09-13** (task T-19): two statements of this rule are false against the code and could not be
fixed by an in-place edit. First, "Toda dependencia cross-BC se materializa bajo `@bridges/`" is
contradicted by the declarative cross-BC persistence relations the generator emits: 17 imports from
`domain/*.field-schema.ts` into another BC's `domain/`, and the `crossBcRelations` block of
`backend/src/@config/drizzle/aurora-drizzle-schema.ts` (the single, irreducible assembly point).
Neither was governed by any rule; the `domain/` exemption lived only in an ESLint comment. Second,
the claim that "ningún archivo bajo `@app/<bc>/` importa de otro `@app/<other-bc>/`" is linter
enforceable did not hold: the linter only checked `application/` and `infrastructure/`. Replaced by
**HR-BRIDGES-002**, which keeps the core unchanged, names both exceptions, and states exactly what
the linter enforces and what it does not.

---

## HR-BRIDGES-002 — Cross-BC ports y adapters viven en @bridges/, con relaciones de persistencia nombradas

| Campo     | Valor                                                                                                 |
| --------- | ----------------------------------------------------------------------------------------------------- |
| Estado    | `derogated`                                                                                           |
| Severidad | `blocking`                                                                                            |
| Origen    | Replaces **HR-BRIDGES-001** (`derogated` 2026-09-13, task T-19). Core convention from spec `openspec/specs/cross-bc-ports/spec.md`, unchanged. The two named exceptions come from code measured on 2026-09-13: the `crossBcRelations` assembly point and its rationale in `backend/src/@config/drizzle/aurora-drizzle-schema.ts`, and the generated `domain/*.field-schema.ts` relation targets. Superseded by **HR-BRIDGES-003** (task T-260, see `### Derogación`). |

### Enunciado

Every cross-BC **behavioral** dependency — one BC reading data from, or invoking an operation of,
another BC — lives under `backend/src/@bridges/<bc>/`, NEVER under `@app/<bc>/` or `@api/<bc>/`. The
consumer declares a port and injects it by token; the supplier implements the adapter.
`@bridges/<bc>/` is the external face of the BC (its cross-BC contracts); `@app/<bc>/` is the internal
face (handlers, services, repositories). Aurora deliberately diverges from literal Evans/Vernon DDD
here: cross-BC integration is a separable concern, materialized in `@bridges/`.

**Named exceptions — declarative persistence relations.** Only two places may express a relation
between two BCs without a port, and only in this form:

- **E1 — generated field-schemas.** A `@app/<bc>/**/domain/**/*.field-schema.ts` may import the
  `domain/` of another BC, and nothing else from it, to describe a relation target for the Query DSL
  eager-load.
- **E2 — the relations assembly point.** Only `backend/src/@config/drizzle/aurora-drizzle-schema.ts`
  declares Drizzle relations between BCs (`crossBcRelations`), and from `@app` it imports only each
  BC's `@app/<bc>/<bc>.relations`. Drizzle RQB resolves relations once against the merged schema, so
  this single point cannot be split per BC.

Both exceptions exist only because every BC shares ONE Postgres database behind ONE Drizzle engine. A
change that moves a BC to its own datastore invalidates E1 and E2 for that BC and must revisit them.

**Enforcement mecánico — exactly what `backend/.oxlintrc.json` checks, no more.** It checks only
imports whose target is under `@app/**` and whose specifier is a string literal (`import`,
`export … from`, `import()`, `require()`); TypeScript `import x = require()` and a non-literal
`import()` are not seen. Layers are matched by folder name.

- A file under a folder named `application/`, `infrastructure/` or `domain/` inside `@app/<bc>`
  (other than an E1 field-schema) imports nothing from another `@app/<other-bc>`.
- An E1 field-schema imports from another `@app/<other-bc>` only its `domain/`.
- The E2 assembly point imports from `@app` only a BC-root `*.relations.ts` module (the generated
  `<bc>.relations`).

**Declared limit — not an exemption.** The linter does NOT check the other files of `@app/<bc>/`
(for example `shared/` and `<bc>.relations.ts`), anything under `@api/**` (including generated DTOs
and `graphql.ts`), any other source file outside `@app/**` except the E2 assembly point (for example
`@bridges/**` and the other `@config/` files), or any import whose target is under `@api/**` or
`@bridges/**`. The first
paragraph of this statement still applies to them, and review is its only enforcement. This rule
makes no claim that they comply: a clean lint run proves nothing about them.

### Casos exhaustivos

| #   | Situación                                                                                  | ¿Permitido? | Acción correcta                                                                                                       |
| --- | ------------------------------------------------------------------------------------------ | ----------- | --------------------------------------------------------------------------------------------------------------------- |
| 1   | Declare a port so a consumer BC can read data from another BC                               | SÍ          | `@bridges/<consumer-bc>/<feature>/ports/<thing>.port.ts` + `<thing>.token.ts` (co-located DI Symbol).                 |
| 2   | Implement that port (adapter)                                                               | SÍ          | `@bridges/<supplier-bc>/<module>/adapters/<thing>.adapter.ts`, named with the **supplier** prefix, `@Injectable()`.   |
| 3   | Put the port in `@app/<consumer>/shared/ports/` or the adapter in `@app/<supplier>/.../infrastructure/adapters/` | **NO**      | Move them to `@bridges/<bc>/<feature>/`.                                                                               |
| 4   | A handler/module of `@app/<consumer>` imports directly from `@app/<supplier>`               | **NO**      | Inject the port by token (`@Inject(TOKEN)`); `BridgesModule` (`@Global`) serves the resolution.                      |
| 5   | A generated `domain/*.field-schema.ts` imports another BC's `domain/` barrel to name a relation target (E1) | SÍ          | Keep it: it is the generator's relation description, reintroduced on every regen.                                     |
| 6   | A field-schema imports another BC's handlers, services, `shared/` or root barrel; or a non-field-schema `domain/` file imports another BC | **NO**      | A relation target needs only the other BC's `domain/`; any behavior goes through a `@bridges/` port.                  |
| 7   | Declare a relation between two BCs' tables in `crossBcRelations` of `aurora-drizzle-schema.ts` (E2) | SÍ          | Keep it there; the generator upserts entries, and hand edits are reconciled through `.origin` (HR-CODEGEN-001).       |
| 8   | Declare a cross-BC Drizzle relation anywhere else (a `<bc>.relations.ts`, `@bridges/`, another `@config/` file), or import from `@app` anything other than `<bc>.relations` into the assembly point | **NO**      | Move the relation to E2's `crossBcRelations`; import other BCs' schemas only through `<bc>.relations`.                |

> **Aclaración aditiva al caso 1, carried over unchanged from HR-BRIDGES-001:** when the reading BC is
> a **platform-capability BC** (e.g. `tools`, not a peer domain BC like `iam` or `o-auth`) and the
> contract is **consumer-agnostic** (every method discriminates the caller ONLY by a parameter such as
> `entityType`, and the returned DTO is a minimal snapshot with no consumer-specific projection), the
> port and its token MAY live in the **supplier's** territory (`@bridges/<supplier-bc>/<feature>/ports/`)
> — open-host / published-language variant. Case 1 stays `SÍ`: the port is still under `@bridges/`,
> with no `@app → @app` import. Precedents: `TOOLS_CUSTOM_FIELD_ENTITY_REGISTRAR` (write port) and
> `TOOLS_KEY_VALUE_CONFIG`; worked example: `TOOLS_CUSTOM_FIELD_DEFINITION_READER`
> (`@bridges/tools/custom-field/ports/`). See skill `catalyst-cross-bounded-context-ports` (section
> "Platform-capability read port") and `openspec/specs/cross-bc-ports/spec.md`.

### Anchor patterns

A guard must watch:

- Any cross-BC `*.adapter.ts` or `*.port.ts` under `backend/src/@app/**/infrastructure/adapters/**` or
  `backend/src/@app/**/ports/**`: wrong location, they belong in `@bridges/`.
- An import in `backend/src/@app/**` or `backend/src/@api/**` that resolves to another BC's `@app/` or
  `@api/` — linted only for `@app/` targets from the three layers above; review for the rest
  (declared limit).
- An import in `backend/src/@app/**/domain/**/*.field-schema.ts` that resolves to another BC outside
  its `domain/`.
- A relation between two BCs declared outside `backend/src/@config/drizzle/aurora-drizzle-schema.ts`.
- A `bridges.module.ts` that exports adapter classes or concrete supplier services instead of only the
  Symbols (tokens).

### Implementa

- `backend/.oxlintrc.json` — the `boundaries/dependencies` block that implements the
  "Enforcement mecánico" list, and nothing beyond it.
- `backend/src/@config/drizzle/aurora-drizzle-schema.ts` — E2, the `crossBcRelations` assembly point.

### Reglas relacionadas

- **HR-BRIDGES-001** — derogated rule this one replaces; same core, without the named exceptions and
  with an enforcement claim that did not hold (see its `### Derogación`).
- **HR-PORTS-001** — ports/adapters as the default for cross-layer deps `@aurora ↔ app`; same
  dependency-inversion mechanics, different boundary (framework↔app vs BC↔BC).
- **HR-CODEGEN-001** — E1 and E2 are generator-owned; hand edits are reconciled through `.origin`.
- **HR-BRIDGES-003** — active replacement since 2026-10-12 (see `### Derogación`).

### Derogación

**2026-10-12** (task T-260): case 2 always put the adapter in the supplier's `@bridges/`, which
assumes both BCs always live in the same application. Once BCs ship as separate `catalyst add`
packages, that placement makes a base package import an optional one: the iam adapter
`IamOperatorAccountReaderAdapter` imported `production-planning`'s port, so an application with
`identity` and without `production-planning` could not compile. Replaced by **HR-BRIDGES-003**,
which keeps the core and E1/E2 unchanged and adds E3 for that adapter location.

---

## HR-BRIDGES-003 — Cross-BC ports y adapters viven en @bridges/, con relaciones de persistencia nombradas y adaptador del lado del paquete opcional

| Campo     | Valor                                                                                                 |
| --------- | ----------------------------------------------------------------------------------------------------- |
| Estado    | `derogated`                                                                                            |
| Severidad | `blocking`                                                                                            |
| Origen    | Replaced by **HR-BRIDGES-004** (2026-11-03, task T-349). Replaces **HR-BRIDGES-002** (`derogated` 2026-10-12, task T-260). Core convention from spec `openspec/specs/cross-bc-ports/spec.md`, E1 and E2 unchanged. E3 comes from code measured on 2026-10-12: `@bridges/iam/account/adapters/iam-operator-account-reader.adapter.ts` imported `production-planning`'s port, which made the `identity` package depend on the optional `production-planning` package. E4 (2026-10-27, task T-254) comes from the first real cross-BC foreign key, `business-partner-portal` legal entity → `tools` mailbox (`ON DELETE RESTRICT`), chosen so that deleting an in-use mailbox fails at that moment (409 `tools.error.mailboxInUse`) instead of leaving a dangling id that only surfaces as a log line in the ingestion job; the generated Drizzle schema needs the supplier's table symbol to declare it. |

### Enunciado

Every cross-BC **behavioral** dependency — one BC reading data from, or invoking an operation of,
another BC — lives under `backend/src/@bridges/<bc>/`, NEVER under `@app/<bc>/` or `@api/<bc>/`. The
consumer declares a port and injects it by token; the supplier implements the adapter, except
in the case E3 names.
`@bridges/<bc>/` is the external face of the BC (its cross-BC contracts); `@app/<bc>/` is the internal
face (handlers, services, repositories). Aurora deliberately diverges from literal Evans/Vernon DDD
here: cross-BC integration is a separable concern, materialized in `@bridges/`.

**Named exceptions — declarative persistence relations.** Only two places may express a relation
between two BCs without a port, and only in this form:

- **E1 — generated field-schemas.** A `@app/<bc>/**/domain/**/*.field-schema.ts` may import the
  `domain/` of another BC, and nothing else from it, to describe a relation target for the Query DSL
  eager-load.
- **E2 — the relations assembly point.** Only `backend/src/@config/drizzle/aurora-drizzle-schema.ts`
  declares Drizzle relations between BCs (`crossBcRelations`), and from `@app` it imports only each
  BC's `@app/<bc>/<bc>.relations`. Drizzle RQB resolves relations once against the merged schema, so
  this single point cannot be split per BC.

E1, E2 and E4 exist only because every BC shares ONE Postgres database behind ONE Drizzle engine. A
change that moves a BC to its own datastore invalidates them for that BC and must revisit them.

**Named exception — real foreign key between BC tables.**

- **E4 — the generated Drizzle schema imports the supplier's table.** A CLI-generated
  `@app/<bc>/<module>/infrastructure/drizzle/*.schema.ts` (header `@aurora-catalyst-generated`) may
  import the Drizzle schema file `@app/<other-bc>/<module>/infrastructure/drizzle/*.schema.ts` of
  another BC, and only the table symbol, to declare a real foreign key that its YAML declares (a
  relationship without `avoidConstraint: true`). Condition: the supplier BC is always installed
  wherever the consumer is installed (`tools` qualifies: it is a core BC). If the supplier can be
  absent (see E3), the YAML must use `avoidConstraint: true`. Nothing else: no `domain/`,
  `application/` or hand-written file may use E4, and no other symbol of the supplier's schema file
  or any other supplier file may be imported.

**Named exception — adapter location across packages.**

- **E3 — the adapter lives with the optional package.** When the supplier BC ships in a `catalyst
  add` package that can be installed without the consumer BC, the adapter lives in the consumer's
  territory, `@bridges/<consumer-bc>/<feature>/adapters/`, keeping the supplier prefix in its name.
  It injects the supplier's internal service, and the supplier module exports only that service
  (curated export). A BC imports only BCs that are always present where it is installed: the
  dependency points from the optional package to the base package, never the reverse.
- **Which package carries a BC** is read from the `PACKAGES` catalog in
  `packages/cli/src/generator/domain/config.ts` (`packageFolder`), never inferred. When a
  BC is in no package and it is not stated whether it will ship in one, ask the developer before
  placing the adapter.

E3 changes where the adapter file lives and who registers it. It does not move the port, and it does
not allow an `@app` → `@app` import.

**Enforcement mecánico — exactly what `backend/.oxlintrc.json` checks, no more.** It checks only
imports whose target is under `@app/**` and whose specifier is a string literal (`import`,
`export … from`, `import()`, `require()`); TypeScript `import x = require()` and a non-literal
`import()` are not seen. Layers are matched by folder name.

- A file under a folder named `application/`, `infrastructure/` or `domain/` inside `@app/<bc>`
  (other than an E1 field-schema) imports nothing from another `@app/<other-bc>`.
- An E1 field-schema imports from another `@app/<other-bc>` only its `domain/`.
- The E2 assembly point imports from `@app` only a BC-root `*.relations.ts` module (the generated
  `<bc>.relations`).
- An E4 Drizzle schema (`@app/<bc>/<module>/infrastructure/drizzle/*.schema.ts`) imports from another
  `@app/<other-bc>` only a file of that shape. That the imported symbol is only the table, and that
  the YAML declares the foreign key, are not mechanical: review checks them.

**Declared limit — not an exemption.** The linter does NOT check the other files of `@app/<bc>/`
(for example `shared/` and `<bc>.relations.ts`), anything under `@api/**` (including generated DTOs
and `graphql.ts`), any other source file outside `@app/**` except the E2 assembly point (for example
`@bridges/**` and the other `@config/` files), or any import whose target is under `@api/**` or
`@bridges/**`. The first
paragraph of this statement still applies to them, and review is its only enforcement. This rule
makes no claim that they comply: a clean lint run proves nothing about them.

### Casos exhaustivos

| #   | Situación                                                                                  | ¿Permitido? | Acción correcta                                                                                                       |
| --- | ------------------------------------------------------------------------------------------ | ----------- | --------------------------------------------------------------------------------------------------------------------- |
| 1   | Declare a port so a consumer BC can read data from another BC                               | SÍ          | `@bridges/<consumer-bc>/<feature>/ports/<thing>.port.ts` + `<thing>.token.ts` (co-located DI Symbol).                 |
| 2   | Implement that port (adapter)                                                               | SÍ          | `@bridges/<supplier-bc>/<module>/adapters/<thing>.adapter.ts`, named with the **supplier** prefix, `@Injectable()`.   |
| 3   | Put the port in `@app/<consumer>/shared/ports/` or the adapter in `@app/<supplier>/.../infrastructure/adapters/` | **NO**      | Move them to `@bridges/<bc>/<feature>/`.                                                                               |
| 4   | A handler/module of `@app/<consumer>` imports directly from `@app/<supplier>`               | **NO**      | Inject the port by token (`@Inject(TOKEN)`); `BridgesModule` (`@Global`) serves the resolution.                      |
| 5   | A generated `domain/*.field-schema.ts` imports another BC's `domain/` barrel to name a relation target (E1) | SÍ          | Keep it: it is the generator's relation description, reintroduced on every regen.                                     |
| 6   | A field-schema imports another BC's handlers, services, `shared/` or root barrel; or a non-field-schema `domain/` file imports another BC | **NO**      | A relation target needs only the other BC's `domain/`; any behavior goes through a `@bridges/` port.                  |
| 7   | Declare a relation between two BCs' tables in `crossBcRelations` of `aurora-drizzle-schema.ts` (E2) | SÍ          | Keep it there; the generator upserts entries, and hand edits are reconciled through `.origin` (HR-CODEGEN-001).       |
| 8   | Declare a cross-BC Drizzle relation anywhere else (a `<bc>.relations.ts`, `@bridges/`, another `@config/` file), or import from `@app` anything other than `<bc>.relations` into the assembly point | **NO**      | Move the relation to E2's `crossBcRelations`; import other BCs' schemas only through `<bc>.relations`.                |
| 9   | The supplier BC ships in a package that can be installed without the consumer BC (e.g. `iam` in `identity`, consumed by `production-planning`) (E3) | SÍ          | Put the adapter in `@bridges/<consumer-bc>/<feature>/adapters/`; the supplier module exports only the service the adapter injects. |
| 10  | A file of a base package (its `@app/`, `@api/` or `@bridges/`) imports a BC that ships in a package the base can be installed without | **NO**      | Move the adapter to the consumer's `@bridges/` (E3) and remove the registration from the supplier module.            |
| 11  | A generated `infrastructure/drizzle/*.schema.ts` imports another BC's `infrastructure/drizzle/*.schema.ts` to reference its table in a real foreign key that its YAML declares (E4) | SÍ          | Keep it: it is the generator's output for a relationship without `avoidConstraint: true`; the supplier must always be installed with the consumer. |
| 12  | The same schema file imports another BC's repository, service, domain or any non-schema file; or a hand-written/`application/`/`domain/` file imports another BC's Drizzle schema; or the supplier can be absent (E3) while the YAML omits `avoidConstraint: true` | **NO**      | Use a `@bridges/` port for behavior; declare `avoidConstraint: true` when the supplier is optional. |

> **Aclaración aditiva al caso 1, carried over unchanged from HR-BRIDGES-001:** when the reading BC is
> a **platform-capability BC** (e.g. `tools`, not a peer domain BC like `iam` or `o-auth`) and the
> contract is **consumer-agnostic** (every method discriminates the caller ONLY by a parameter such as
> `entityType`, and the returned DTO is a minimal snapshot with no consumer-specific projection), the
> port and its token MAY live in the **supplier's** territory (`@bridges/<supplier-bc>/<feature>/ports/`)
> — open-host / published-language variant. Case 1 stays `SÍ`: the port is still under `@bridges/`,
> with no `@app → @app` import. Precedents: `TOOLS_CUSTOM_FIELD_ENTITY_REGISTRAR` (write port) and
> `TOOLS_KEY_VALUE_CONFIG`; worked example: `TOOLS_CUSTOM_FIELD_DEFINITION_READER`
> (`@bridges/tools/custom-field/ports/`). See skill `catalyst-cross-bounded-context-ports` (section
> "Platform-capability read port") and `openspec/specs/cross-bc-ports/spec.md`.

### Anchor patterns

A guard must watch:

- Any cross-BC `*.adapter.ts` or `*.port.ts` under `backend/src/@app/**/infrastructure/adapters/**` or
  `backend/src/@app/**/ports/**`: wrong location, they belong in `@bridges/`.
- An import in `backend/src/@app/**` or `backend/src/@api/**` that resolves to another BC's `@app/` or
  `@api/` — linted only for `@app/` targets from the three layers above; review for the rest
  (declared limit).
- An import in `backend/src/@app/**/domain/**/*.field-schema.ts` that resolves to another BC outside
  its `domain/`.
- A relation between two BCs declared outside `backend/src/@config/drizzle/aurora-drizzle-schema.ts`.
- An import in `backend/src/@app/**/infrastructure/drizzle/*.schema.ts` that resolves to another BC
  other than its `infrastructure/drizzle/*.schema.ts`, or a table import there whose YAML relationship
  has `avoidConstraint: true` (E4).
- A file under a base package's BC that imports a BC its package can be installed without (E3).
- A `bridges.module.ts` that exports adapter classes or concrete supplier services instead of only the
  Symbols (tokens).

### Implementa

- `backend/.oxlintrc.json` — the `boundaries/dependencies` block that implements the
  "Enforcement mecánico" list, and nothing beyond it (E4 is its `app-drizzle-schema` file category and
  the policy listed before the generic one).
- `backend/src/@config/drizzle/aurora-drizzle-schema.ts` — E2, the `crossBcRelations` assembly point.

### Reglas relacionadas

- **HR-BRIDGES-002** — derogated rule this one replaces; same core and E1/E2, without E3 or E4 (see
  its `### Derogación`).
- **HR-BRIDGES-004** — active replacement since 2026-11-03 (see `### Derogación`).
- **HR-PORTS-001** — ports/adapters as the default for cross-layer deps `@aurora ↔ app`; same
  dependency-inversion mechanics, different boundary (framework↔app vs BC↔BC).
- **HR-CODEGEN-001** — E1 and E2 are generator-owned; hand edits are reconciled through `.origin`.

### Derogación

**2026-11-03** (task T-349): E2 named `aurora-drizzle-schema.ts` as the only assembly point of
cross-BC relations, but that file is now generated whole from the package manifests, so a project
module's cross-BC relation written there is rewritten by the next render. Decision D17 of change
`standardize-bc-packaging-and-install` registers project-owned bounded contexts in the
developer-owned `project.composition.ts`, their cross-BC relations included. Replaced by
**HR-BRIDGES-004**, which keeps the core, E1, E3 and E4 and gives E2 a second assembly point for
project-owned owners.

---

## HR-BRIDGES-004 — Cross-BC ports y adapters viven en @bridges/, con relaciones de persistencia nombradas en dos puntos de ensamblado y adaptador del lado del paquete opcional

| Campo     | Valor                                                                                                 |
| --------- | ----------------------------------------------------------------------------------------------------- |
| Estado    | `active`                                                                                              |
| Severidad | `blocking`                                                                                            |
| Origen    | Replaces **HR-BRIDGES-003** (`derogated` 2026-11-03, task T-349). Core convention, E1, E3 and E4 unchanged from it. E2 gains a second assembly point from the approved decision D17 of change `standardize-bc-packaging-and-install` (design.md): `catalyst generate` registers a project-owned bounded context, its cross-BC relations included, in the developer-owned `backend/src/project.composition.ts`, because `aurora-drizzle-schema.ts` is generated whole from the package manifests and a render rewrites it. Measured on 2026-11-03: the monorepo relation `fixtureStatefulItem.state` → `automationStateMachineState` resolves at runtime from `projectCrossBcRelations`. |

### Enunciado

Every cross-BC **behavioral** dependency — one BC reading data from, or invoking an operation of,
another BC — lives under `backend/src/@bridges/<bc>/`, NEVER under `@app/<bc>/` or `@api/<bc>/`. The
consumer declares a port and injects it by token; the supplier implements the adapter, except
in the case E3 names.
`@bridges/<bc>/` is the external face of the BC (its cross-BC contracts); `@app/<bc>/` is the internal
face (handlers, services, repositories). Aurora deliberately diverges from literal Evans/Vernon DDD
here: cross-BC integration is a separable concern, materialized in `@bridges/`.

**Named exceptions — declarative persistence relations.** Only two places may express a relation
between two BCs without a port, and only in this form:

- **E1 — generated field-schemas.** A `@app/<bc>/**/domain/**/*.field-schema.ts` may import the
  `domain/` of another BC, and nothing else from it, to describe a relation target for the Query DSL
  eager-load.
- **E2 — the relations assembly points.** Only two files declare Drizzle relations between BCs, and
  each one declares them only for the owners it is given:
  - `backend/src/@config/drizzle/aurora-drizzle-schema.ts` (`crossBcRelations`, generated whole):
    relations whose owner BC is package-owned, from the `relations` of the package manifests. From
    `@app` it imports only each BC's `@app/<bc>/<bc>.relations`.
  - `backend/src/project.composition.ts` (`projectCrossBcRelations`, developer-owned, written by
    `catalyst generate`): relations whose owner BC is project-owned (no locked package ships it). For
    its relations it imports from `@app` only each BC's `@app/<bc>/<bc>.relations`.
  `projectDrizzleRelations` is spread into `auroraDrizzleRelations`, so Drizzle RQB still resolves
  every relation once against the merged schema; the split follows the owner of the BC, never the
  BC itself.

E1, E2 and E4 exist only because every BC shares ONE Postgres database behind ONE Drizzle engine. A
change that moves a BC to its own datastore invalidates them for that BC and must revisit them.

**Named exception — real foreign key between BC tables.**

- **E4 — the generated Drizzle schema imports the supplier's table.** A CLI-generated
  `@app/<bc>/<module>/infrastructure/drizzle/*.schema.ts` (header `@aurora-catalyst-generated`) may
  import the Drizzle schema file `@app/<other-bc>/<module>/infrastructure/drizzle/*.schema.ts` of
  another BC, and only the table symbol, to declare a real foreign key that its YAML declares (a
  relationship without `avoidConstraint: true`). Condition: the supplier BC is always installed
  wherever the consumer is installed (`tools` qualifies: it is a core BC). If the supplier can be
  absent (see E3), the YAML must use `avoidConstraint: true`. Nothing else: no `domain/`,
  `application/` or hand-written file may use E4, and no other symbol of the supplier's schema file
  or any other supplier file may be imported.

**Named exception — adapter location across packages.**

- **E3 — the adapter lives with the optional package.** When the supplier BC ships in a `catalyst
  add` package that can be installed without the consumer BC, the adapter lives in the consumer's
  territory, `@bridges/<consumer-bc>/<feature>/adapters/`, keeping the supplier prefix in its name.
  It injects the supplier's internal service, and the supplier module exports only that service
  (curated export). A BC imports only BCs that are always present where it is installed: the
  dependency points from the optional package to the base package, never the reverse.
- **Which package carries a BC** is read from the `PACKAGES` catalog in
  `packages/cli/src/generator/domain/config.ts` (`packageFolder`), never inferred. When a
  BC is in no package and it is not stated whether it will ship in one, ask the developer before
  placing the adapter.

E3 changes where the adapter file lives and who registers it. It does not move the port, and it does
not allow an `@app` → `@app` import.

**Enforcement mecánico — exactly what `backend/.oxlintrc.json` checks, no more.** It checks only
imports whose target is under `@app/**` and whose specifier is a string literal (`import`,
`export … from`, `import()`, `require()`); TypeScript `import x = require()` and a non-literal
`import()` are not seen. Layers are matched by folder name.

- A file under a folder named `application/`, `infrastructure/` or `domain/` inside `@app/<bc>`
  (other than an E1 field-schema) imports nothing from another `@app/<other-bc>`.
- An E1 field-schema imports from another `@app/<other-bc>` only its `domain/`.
- The generated E2 assembly point (`aurora-drizzle-schema.ts`) imports from `@app` only a BC-root
  `*.relations.ts` module (the generated `<bc>.relations`).
- An E4 Drizzle schema (`@app/<bc>/<module>/infrastructure/drizzle/*.schema.ts`) imports from another
  `@app/<other-bc>` only a file of that shape. That the imported symbol is only the table, and that
  the YAML declares the foreign key, are not mechanical: review checks them.

**Declared limit — not an exemption.** The linter does NOT check the other files of `@app/<bc>/`
(for example `shared/` and `<bc>.relations.ts`), anything under `@api/**` (including generated DTOs
and `graphql.ts`), any other source file outside `@app/**` except the generated E2 assembly point (for example
`@bridges/**`, the other `@config/` files and the developer-owned E2 assembly point
`project.composition.ts`), or any import whose target is under `@api/**` or
`@bridges/**`. The first
paragraph of this statement still applies to them, and review is its only enforcement. This rule
makes no claim that they comply: a clean lint run proves nothing about them.

### Casos exhaustivos

| #   | Situación                                                                                  | ¿Permitido? | Acción correcta                                                                                                       |
| --- | ------------------------------------------------------------------------------------------ | ----------- | --------------------------------------------------------------------------------------------------------------------- |
| 1   | Declare a port so a consumer BC can read data from another BC                               | SÍ          | `@bridges/<consumer-bc>/<feature>/ports/<thing>.port.ts` + `<thing>.token.ts` (co-located DI Symbol).                 |
| 2   | Implement that port (adapter)                                                               | SÍ          | `@bridges/<supplier-bc>/<module>/adapters/<thing>.adapter.ts`, named with the **supplier** prefix, `@Injectable()`.   |
| 3   | Put the port in `@app/<consumer>/shared/ports/` or the adapter in `@app/<supplier>/.../infrastructure/adapters/` | **NO**      | Move them to `@bridges/<bc>/<feature>/`.                                                                               |
| 4   | A handler/module of `@app/<consumer>` imports directly from `@app/<supplier>`               | **NO**      | Inject the port by token (`@Inject(TOKEN)`); `BridgesModule` (`@Global`) serves the resolution.                      |
| 5   | A generated `domain/*.field-schema.ts` imports another BC's `domain/` barrel to name a relation target (E1) | SÍ          | Keep it: it is the generator's relation description, reintroduced on every regen.                                     |
| 6   | A field-schema imports another BC's handlers, services, `shared/` or root barrel; or a non-field-schema `domain/` file imports another BC | **NO**      | A relation target needs only the other BC's `domain/`; any behavior goes through a `@bridges/` port.                  |
| 7   | Declare a relation between two BCs' tables whose owner BC is package-owned in `crossBcRelations` of `aurora-drizzle-schema.ts`, from a manifest's `relations` (E2) | SÍ          | Keep it there; the render generates it from the manifests, and hand edits merge through git (HR-CODEGEN-001).          |
| 7b  | Declare a relation between two BCs' tables whose owner BC is project-owned in `projectCrossBcRelations` of `backend/src/project.composition.ts` (E2) | SÍ          | Keep it there; `catalyst generate` upserts the entry and the owner's override in `projectDrizzleRelations`.           |
| 8   | Declare a cross-BC Drizzle relation anywhere else (a `<bc>.relations.ts`, `@bridges/`, another `@config/` file), declare one in the assembly point that does not match its owner (a project-owned owner in `aurora-drizzle-schema.ts`, a package-owned owner in `project.composition.ts`), or import from `@app` anything other than `<bc>.relations` for the relations of either assembly point | **NO**      | Move the relation to the E2 assembly point of its owner; import other BCs' schemas only through `<bc>.relations`.     |
| 9   | The supplier BC ships in a package that can be installed without the consumer BC (e.g. `iam` in `identity`, consumed by `production-planning`) (E3) | SÍ          | Put the adapter in `@bridges/<consumer-bc>/<feature>/adapters/`; the supplier module exports only the service the adapter injects. |
| 10  | A file of a base package (its `@app/`, `@api/` or `@bridges/`) imports a BC that ships in a package the base can be installed without | **NO**      | Move the adapter to the consumer's `@bridges/` (E3) and remove the registration from the supplier module.            |
| 11  | A generated `infrastructure/drizzle/*.schema.ts` imports another BC's `infrastructure/drizzle/*.schema.ts` to reference its table in a real foreign key that its YAML declares (E4) | SÍ          | Keep it: it is the generator's output for a relationship without `avoidConstraint: true`; the supplier must always be installed with the consumer. |
| 12  | The same schema file imports another BC's repository, service, domain or any non-schema file; or a hand-written/`application/`/`domain/` file imports another BC's Drizzle schema; or the supplier can be absent (E3) while the YAML omits `avoidConstraint: true` | **NO**      | Use a `@bridges/` port for behavior; declare `avoidConstraint: true` when the supplier is optional. |

> **Aclaración aditiva al caso 1, carried over unchanged from HR-BRIDGES-001:** when the reading BC is
> a **platform-capability BC** (e.g. `tools`, not a peer domain BC like `iam` or `o-auth`) and the
> contract is **consumer-agnostic** (every method discriminates the caller ONLY by a parameter such as
> `entityType`, and the returned DTO is a minimal snapshot with no consumer-specific projection), the
> port and its token MAY live in the **supplier's** territory (`@bridges/<supplier-bc>/<feature>/ports/`)
> — open-host / published-language variant. Case 1 stays `SÍ`: the port is still under `@bridges/`,
> with no `@app → @app` import. Precedents: `TOOLS_CUSTOM_FIELD_ENTITY_REGISTRAR` (write port) and
> `TOOLS_KEY_VALUE_CONFIG`; worked example: `TOOLS_CUSTOM_FIELD_DEFINITION_READER`
> (`@bridges/tools/custom-field/ports/`). See skill `catalyst-cross-bounded-context-ports` (section
> "Platform-capability read port") and `openspec/specs/cross-bc-ports/spec.md`.

### Anchor patterns

A guard must watch:

- Any cross-BC `*.adapter.ts` or `*.port.ts` under `backend/src/@app/**/infrastructure/adapters/**` or
  `backend/src/@app/**/ports/**`: wrong location, they belong in `@bridges/`.
- An import in `backend/src/@app/**` or `backend/src/@api/**` that resolves to another BC's `@app/` or
  `@api/` — linted only for `@app/` targets from the three layers above; review for the rest
  (declared limit).
- An import in `backend/src/@app/**/domain/**/*.field-schema.ts` that resolves to another BC outside
  its `domain/`.
- A relation between two BCs declared outside `backend/src/@config/drizzle/aurora-drizzle-schema.ts`
  and `backend/src/project.composition.ts`, or in the one that does not match its owner BC.
- An import in `backend/src/@app/**/infrastructure/drizzle/*.schema.ts` that resolves to another BC
  other than its `infrastructure/drizzle/*.schema.ts`, or a table import there whose YAML relationship
  has `avoidConstraint: true` (E4).
- A file under a base package's BC that imports a BC its package can be installed without (E3).
- A `bridges.module.ts` that exports adapter classes or concrete supplier services instead of only the
  Symbols (tokens).

### Implementa

- `backend/.oxlintrc.json` — the `boundaries/dependencies` block that implements the
  "Enforcement mecánico" list, and nothing beyond it (E4 is its `app-drizzle-schema` file category and
  the policy listed before the generic one).
- `backend/src/@config/drizzle/aurora-drizzle-schema.ts` — E2, the generated `crossBcRelations`
  assembly point.
- `backend/src/project.composition.ts` — E2, the developer-owned `projectCrossBcRelations` assembly
  point.

### Reglas relacionadas

- **HR-BRIDGES-003** — derogated rule this one replaces; same core, E1, E3 and E4, with a single E2
  assembly point (see its `### Derogación`).
- **HR-PORTS-001** — ports/adapters as the default for cross-layer deps `@aurora ↔ app`; same
  dependency-inversion mechanics, different boundary (framework↔app vs BC↔BC).
- **HR-CODEGEN-001** — E1 and E2 are generator-owned; hand edits are reconciled through `.origin`.
