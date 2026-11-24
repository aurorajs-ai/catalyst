## Context

See `proposal.md` — Why. This section records only the constraints that shape the approach.

**The ORM constraint is real, and it is the reason a merged assembly point exists.** `defineRelations` is called once per bounded context over that bounded context's own schema map (`hub.relations.ts` calls `defineRelations(hubSchema, …)` where `hubSchema` holds only `hub`'s tables), so `r.<otherBcTable>` is not addressable inside it. The engine is single: `ICriteria` is bound `@Global`, so ONE Drizzle instance serves the whole application and needs ONE merged `{ schema, relations }`. Drizzle offers no per-model registration side-channel, so **one final assembly point is irreducible.** This change does not remove it; it removes the hand-maintenance of it.

**A plain object spread does not deep-merge.** `auroraDrizzleRelations` spreads every per-BC relations map, then follows those spreads with named properties (`hubApp: {...}`, `iamAccount: {...}`) that explicitly union the per-BC relations with the cross-BC ones, because spreading `crossBcRelations` after `hubRelations` would replace the whole `hubApp` entry and lose its own-BC relations. Those named properties are today hand-written, and they are what this change makes generated.

**The incremental mechanism already exists.** `packages/cli/src/generator/utils/relations-file.ts` implements `upsertBcRelationsFile`: a per-module, idempotent, ts-morph structural upsert over three anchors (barrel import, schema-map property, relations-map property). Its doc comment records the decision to drop text markers in favour of structural anchors. Applying the same entry twice yields identical output; a different entry for a registered key replaces that property in place and touches nothing else. That per-entry idempotency is what makes the ordering problem tractable.

**The gate that drops the relation.** `packages/cli/src/generator/domain/relations-builder.ts:146` applies `if (!isSameBoundedContext(schema, property)) return null;`, where `isSameBoundedContext` (line 59) compares the first segment of `relationship.modulePath` against the declaring module's bounded context. This single line is why a cross-BC relation reaches the GraphQL type and the field schema but never the relations file.

**Existing spec ground.** `openspec/specs/backend-module-generator/spec.md` already specifies the per-BC registration into the assembly file, its idempotency by bounded-context name, the spread-region placement rule, the reusable position-aware spread-upsert AST primitive, and the "non-canonical shape is skipped with a warning" safety valve. This change extends that family rather than starting a new one.

## Goals / Non-Goals

**Goals:**

- A declared cross-BC relation reaches the resolving layer as a mechanical consequence of the YAML, with no human bookkeeping step.
- Generation order does not matter: a pair completes itself whichever endpoint is generated second.
- An unresolvable relation is loud at generation time instead of silent until a runtime request fails.
- The bounded-context boundary stays visible in the emitted code.

**Non-Goals:**

- Removing the single assembly point. It is a property of the ORM, not of this design.
- Deep-merging relations automatically at the engine level, or replacing the named-override union shape with a runtime merge helper. The union stays explicit and generated.
- Making the assembly file governed by a harness rule. That needs its own change (see `proposal.md`).
- Any change to the Aurora Query DSL, to masking, or to the masked-property query guard.

## Decisions

### D1 — Cross-BC entries stay at the merged assembly point, and become upserted there

**Decision:** keep cross-BC entries in the `crossBcRelations` block of `backend/src/@config/drizzle/aurora-drizzle-schema.ts`, built with `defineRelationsPart(auroraDrizzleSchema, …)`, and make the generator upsert them one property per entry using the mechanism `relations-file.ts` already establishes.

**Why not a per-BC generated sibling (`@app/<bc>/<bc>.cross-bc-relations.ts`)** — the option considered first and rejected on three independent grounds:

1. It is a new artifact where an existing mechanism already fits. The repository's own guidance is to extend what exists when it is correct rather than add a layer around it.
2. It would violate **HR-BRIDGES-001** (`blocking`). That rule's anchor patterns forbid an import in a file under `backend/src/@app/<bc>/**` resolving to `@app/<other-bc>/**`, and a per-BC cross-BC fragment needs exactly that import to reach the target's table. Its ESLint enforcement happens to be scoped to the `application`/`infrastructure` layers and would not catch a file at the bounded-context root, but the rule as written is violated regardless — a rule that a glob fails to reach is still a rule.
3. It does not solve the ordering problem it was meant to solve (see D3).

**Why not move the entries into the per-BC `<bc>.relations.ts`:** that file's `defineRelations(<bc>Schema, …)` cannot address another bounded context's table, and adding the foreign table to `<bc>Schema` to make it addressable would place a foreign table inside a bounded context's own schema map — blurring the very boundary this design keeps visible. **Segregating cross-BC entries in one clearly named block IS the boundary being visible**, which is the opposite of the legacy shape (see D5).

**HR compliance:** the block stays in `@config/`, app territory, which already imports every bounded context by design — so no `@app → @app` import appears anywhere (HR-BRIDGES-001 COMPLY). The generated block remains editable and `.origin`-reconciled (HR-CODEGEN-001 COMPLY). The file's location in `@config/` rather than `@aurora/` is preserved (HR-PORTS-001 COMPLY).

### D2 — The union shape stays explicit and generated

**Decision:** the generator emits both halves — the entry inside `crossBcRelations`, and the named property in `auroraDrizzleRelations` that unions the per-BC relations with the cross-BC ones for that table.

**Why:** a plain spread cannot express the union (see Context). The alternative — a runtime deep-merge helper applied to the whole relations object — was rejected because it hides which tables carry cross-BC relations behind a generic function call, and because the existing spec already pins the "non-canonical shape is skipped with a warning" safety property against an object literal the AST helper can anchor. A function call is exactly the reshaped form that safety valve refuses to touch.

### D3 — Either endpoint triggers the upsert; unresolvable pairs are skipped and reported

**Decision:** generating a module upserts its own cross-BC entries AND re-evaluates every declared cross-BC relation whose source or target is that module, writing those whose counterpart now resolves. An entry is written only when the target's table actually resolves; otherwise the generator reports the skip naming the relation and the missing target.

**Why:** eager emission from the source alone is not viable, and this is the majority case rather than an edge case — **12 of the 30 declared references point at a module or bounded context that is not generated today.** Emitting A→B when B does not exist would produce an import of a table that is not there. Making the trigger bidirectional turns "generate A, then remember to come back after B" into "generate B and A→B completes itself", which is safe precisely because the upsert is per-entry and idempotent.

**Why report rather than omit:** silence is the defect being fixed. Today those 12 are invisible until a request fails with `Unknown relation`; a silent skip in a new place would reproduce the same defect one layer up. A skip does not fail the run, because a partially-generated project is a normal intermediate state.

**Resolution test:** the presence of a YAML declaration is NOT evidence the target exists — all 12 unreachable references have YAMLs in `blueprint/`. Resolution must be decided against the generated backend module, not against the schema definitions.

### D4 — Idempotency and order-independence are acceptance properties

**Decision:** "generate A then B" and "generate B then A" MUST produce byte-identical files, and this is verified by a test, not asserted in a comment.

**Why:** it is the property the whole approach rests on. The existing spec already demands idempotency for per-BC registration ("re-running generation yields byte-identical output"); this extends the same bar to the cross-BC entries, where it also has to hold across two different generation orders.

### D5 — What is deliberately NOT copied from the legacy

The legacy (`/Users/carlos/Projects/aurora/aurora`, Sequelize) generated the relation into the owning aggregate's own model file with a direct cross-folder import, and needed no hand-maintained merged file anywhere. Its YAML input shape was identical to today's. Two corrections matter, because both are counter-intuitive and both were wrong in earlier framings of this problem:

1. **Sequelize associations were static too**, declared at model-definition time. Only the choice of WHICH declared association to eager-load was per-request. "Sequelize was dynamic, Drizzle is static" is false and must not be used as a rationale for anything here.
2. **The legacy had no bounded-context boundary in persistence at all.** One connection with `autoLoadModels: true` pooled every bounded context's models into one flat global registry. Part of why it "just worked" is that there was nothing to violate.

So this design copies the legacy's **mechanism** (the generator owns the relation, no human bookkeeping) and explicitly not its **absent boundary**. Also not copied: the legacy's `QueryStatement` was Sequelize's raw `FindOptions`, including a `literal`/`fn`/`col` raw-SQL escape hatch that the current Aurora Query DSL removed deliberately as a security boundary. Neither returns.

### D6 — Test strategy and runner

**Runner:** `pnpm cli:test` (equivalently `pnpm --dir packages/cli test`). `packages/cli` is deliberately NOT a workspace member, so `pnpm --filter` matches nothing there and silently exits zero — never use it for this change. The runner is **mocha**, not vitest.

**Strategy:** TDD, test-first, at the generator and template level. A generator change is never verified by hand-editing a generated file; the assertion belongs on the emitted output for a given schema input. `relations-builder` entry construction and the assembly-file upsert are unit-testable in isolation, and the order-independence property of D4 is a test that generates two modules in both orders against the same starting file and compares the results.

Two additional gates apply and are materialized as tasks by the project's OpenSpec configuration rather than hand-written here: spec conformity, and a security review of the declared filter/sort surface.

### D7 — `hub.app.accounts`'s "second gap" was measured away, not implemented (revises the proposal)

**Original claim (proposal.md, Why):** closing `hub.app.accounts` needed TWO gaps: the missing relations entry (D1–D4 above) AND a missing `accounts` field on `HubApp` in the GraphQL SDL, because `backend/src/@api/hub/app/graphql/hub-app.graphql` did not expose one.

**What apply measured instead (tasks.md group 6, before writing any implementation):** rendering `backend/@api/__module_name__/graphql/__bounded_context_name__-__module_name__.graphql.eta` directly — first against a synthetic cross-BC fixture (`probe-owner/widget` many-to-many to `probe-target/gadget`), then against the REAL `blueprint/hub/app.aurora.yaml` — emits `accounts: [IamAccount]` correctly in BOTH cases, with the code exactly as it stood before this change. The template's only emission gates, `isAllowPath` (operation exclusion) and `isAllowProperty` (a same handful of type/i18n/readonly checks), never inspect `relationship.modulePath`'s bounded context. Only two files in the whole generator ever split a `modulePath` to compare bounded contexts — `relations-builder.ts` (this change's actual gate) and the Drizzle `pgTable` schema template (the physical FK column) — and neither is in the SDL emission path.

**So why was the field missing from the committed file?** Regeneration lag. `git log` on `blueprint/hub/app.aurora.yaml` shows `accounts` was added 2026-06-10; `git log` on `hub-app.graphql` shows the file was touched three more times after that (2026-06-16, -06-25, -07-04) without the field ever landing. That is exactly the shape of `catalyst-cli`'s documented anti-pattern — a regen without `--force` silently skips every file whose hash has diverged from a prior hand-edit — or of an `.origin` proposal that added the field being rejected along the way. Either way, nothing in the generator's logic was ever gated on bounded context for this file.

**Revision:** the spec Requirement ("A cross-bounded-context navigation list field SHALL be exposed…") is KEPT, not removed — it is now a regression guard with a real test behind it (`test/codegen/backend/cross-bc-navigation-field.test.ts`), pinning behaviour that already held rather than describing behaviour this change adds. `hub.app.accounts` needs ONE gap closed by this change (the relations entry), plus a regeneration of `hub` (task 7.3/7.4) to refresh the stale committed SDL file — not a second code change. `proposal.md` and the spec's requirement rationale are updated to say this plainly, per the project's own rule that a wrong measured explanation gets corrected in place, never silently left to mislead the next reader.

## Risks / Trade-offs

**[The single-database assumption is load-bearing and was never written down]** → This whole approach — and the hand-written block it replaces — is only possible because every bounded context shares one database and one engine. A database-level join across contexts cannot survive a context being split into its own datastore: every cross-BC relation would break at once. This design does not create that coupling, but it does **systematise** it, which makes it cheaper to add more of. Mitigation: state the assumption in the rewritten header comment of the assembly file so the next reader meets it where the code lives, and treat any future context extraction as a change that must revisit every declared cross-BC relation.

**[Systematising emission systematises the filter and sort surface]** → `tenant.name` and `application.name` are declared `sortable`, `filterable` and `searchable`, and `where` translation runs through `relationsFilterToSQL()` against the same merged registry, so cross-BC filtering and ordering are live today. Emitting every declared relation mechanically extends that capability to every declared relation. This is an architecture question, not a vulnerability: the masked-property query guard already rejects a masked property referenced from `where`/`order`/`aggregation` including through the relational path (BR-IAM-USER-002, BR-OAUTH-ACCESSTOKEN-002). Mitigation: the security-review gate decides explicitly whether exposing a related bounded context's non-masked columns for filtering and ordering is intended, and the answer is recorded rather than left implicit.

**[`hub.app.application` targets the aggregate that holds the one-shot OAuth secret]** → BR-HUB-APP-003 rests on three independent layers, the first being `hubSanitizeEagerLoads()` stripping `relations`/`include` from the four HUB read paths. This change does not touch that sanitisation. Mitigation: verify during apply, do not assume — the field investigation observed `application.name` consumed as a sortable column on the very reads the rule says strip `relations`. That apparent inconsistency must be resolved before the change closes; it is either a misreading of one of the two, or a real gap in one of them.

**[Regeneration reaches eight bounded contexts at once]** → Opening the gate changes emitted output for `business-partner-portal`, `hub`, `o-auth`, `reporting`, `dashboard`, `iam`, `production-planning` and `biller`. A regeneration that clobbers a legitimate customization is the standing hazard of this repository. Mitigation: regenerate per bounded context, reconcile `.origin` per module, and treat a hunk's relevance to this change as the first question before its authorship.

**[The generated block must reproduce a hand-written shape exactly]** → `aurora-drizzle-schema.spec.ts` pins the key-count invariant so a dropped table fails loudly. Mitigation: extend that spec to the generated shape before switching over, so the first generated output is compared against a pinned expectation rather than eyeballed.

**[`packages/cli` cannot be worked headlessly]** → It is in the dispatcher's `FORBIDDEN_PATHS` on both lanes, and it is Framework-mode territory. Mitigation: this change is executed in an interactive session, in framework mode, by declaration.

**[The mirrored PRD drifts]** → `docs/PRD-RELACIONES-CRUZADAS.md` is mirrored into `packages/cli/src/templates/monorepo/docs/`, and a committed mirror that no longer matches its source fails the drift check. Mitigation: regenerate the packager mirror before pushing.

## Open Questions

- Whether the two remaining runtime failures are fully closed by the generator alone, or whether `hub.app.accounts` also needs the pivot's reverse entry to satisfy the relational query builder's requirement that a bare many-relation's target declare the reverse `one`. The emitted entries carry explicit `from`/`to` precisely to avoid that coupling, so the expected answer is "the generator alone is enough" — confirmable during apply without changing the specs or the task breakdown.
- Whether the 7 declared cross-BC relations with no UI consumer should be reported by the same skip mechanism as unresolvable ones, as a distinct "resolvable but unused" signal. Deferrable: it changes no requirement here, and their deletion belongs to T-4.3.
