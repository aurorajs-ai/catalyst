## Why

Every module that has a lifecycle hard-codes it: `purchase-invoice-header.status` and
`supplier-document.status` are enums guarded by hand-written lists (`VALIDATABLE_STATUSES`,
`RECOVERABLE_STATUSES`), so a client that wants one more state needs a deploy. PRD IAG7 F9 asks for
states and transitions stored in tables, and the owner decided (2026-09-18) that the machine is a
cross-cutting platform capability any module can adopt, not a portal-only feature. No context under
`blueprint/` offers a configurable machine today (T-133).

## What Changes

- Six new modules in the EXISTING `tools` bounded context, generated from YAML by the catalyst CLI
  (backend + admin frontend), all prefixed `state-machine-`:
  - `state-machine-machine` — one row per consuming entity (`entityType` unique, `label`).
  - `state-machine-category` — consumer-owned category codes per machine. The client edits `label`
    and `sort` but cannot create or delete a category; only registration creates them.
  - `state-machine-state` — `code`, `name`, `color`, `isInitial`, `isMinimum`, `sort`, category.
    Exactly one initial state per machine. Minimum states cannot be deleted and keep their `code`
    and category; their `name` and `color` stay editable.
  - `state-machine-transition` — `fromStateId`, `toStateId`, `isAutomatic`, unique on the three.
    An edge usable both automatically and manually is two rows.
  - `state-machine-transition-role` — many-to-many pivot transition ↔ `iam/role` (m2m canon), the
    roles authorized to run a manual transition.
  - `state-machine-history` — append-only row per entry and per transition: machine, item, from
    (null on entry), to, account (null when automatic), mode, instant.
- Three platform-capability ports in supplier territory, `@bridges/tools/state-machine/`:
  - **Registrar** — the consumer declares its entity, categories, minimum states and an initial
    configuration at boot. Entity, categories and minimum states are ensured on every boot without
    overwriting client-edited fields; the initial configuration (other states, transitions, roles)
    is seeded once, when the machine did not exist, in one transaction.
  - **Transitioner** — `enter` (initial state + history row) and `transition` (rejects an
    unconfigured edge or a manual edge the account holds no role for; writes the history row).
    Runs inside the consumer's transaction.
  - **Reader** — resolves a state by `entityType` + `code`.
- Consumer contract: the consumer owns its current state as a `stateId` column (cross-BC relation to
  `tools/state-machine-state`) declared `readOnly: true`, so no generic create/update can write it.
  It updates `stateId` only through the port, in the same transaction as the history row. Filtering
  a listing by category is a query DSL relation filter
  (`where: { state: { category: { code: ... } } }`); no dedicated filter code exists.
- The `fixture` bounded context adopts the machine with one new entity (`fixture/stateful-item`) to
  prove registration, entry, manual and automatic transitions, rejections and the category filter
  end to end.
- `blueprint/tools/CONTEXT.md` purpose becomes "cross-cutting platform capabilities" (owner consent),
  and documents the state-machine modules. The `catalyst-tools` skill gains a state-machine section
  stating what belongs in the machine and what does not.

## Capabilities

### New Capabilities

- `state-machine`: configuration model (machine, category, state, transition, transition roles),
  its invariants, consumer registration, the transition port with role authorization, and the
  append-only history.
- `state-machine-consumer`: how a consuming entity adopts the machine — the read-only `stateId`
  relation, same-transaction state change through the port, category filtering through the query
  DSL, and the `fixture` proof entity.

### Modified Capabilities

None. `cross-bc-ports` already defines the platform-capability supplier-territory variant these
ports follow; its requirements do not change.

## Business rules affected

### Existentes

- mantiene BR-TOOLS-CUSTOM-FIELD-004 — la autorización de una transición manual reutiliza su criterio fail-closed: una transición manual sin roles no la ejecuta nadie, igual que un grupo sin `entity_types` no aflora en ninguna entidad.

### Nuevas

- BR-TOOLS-STATE-MACHINE en `tools/state-machine` — Los estados mínimos que declara el consumidor no se pueden eliminar y su `code` y su categoría son inmutables; su nombre y su color siguen siendo editables.
- BR-TOOLS-STATE-MACHINE en `tools/state-machine` — Cada máquina tiene exactamente un estado inicial: marcar un estado como inicial desmarca el anterior en la misma escritura, y no se puede desmarcar ni eliminar el estado inicial.
- BR-TOOLS-STATE-MACHINE en `tools/state-machine` — Una transición solo se ejecuta si existe la fila (origen, destino, modo); una manual exige que la cuenta tenga al menos uno de sus roles y sin roles no la ejecuta nadie (fail-closed); una automática no mira roles y no registra cuenta.
- BR-TOOLS-STATE-MACHINE en `tools/state-machine` — Toda entrada y toda transición dejan una fila de historial (máquina, elemento, origen, destino, cuenta, instante, modo) en la misma transacción que el cambio de estado del consumidor, y el historial es solo de inserción.
- BR-TOOLS-STATE-MACHINE en `tools/state-machine` — El registro asegura en cada arranque la máquina, sus categorías y sus estados mínimos sin sobrescribir campos editables, y siembra la configuración inicial una sola vez, cuando la máquina no existía, en una transacción.
- BR-TOOLS-STATE-MACHINE en `tools/state-machine` — El origen y el destino de una transición, y la categoría de un estado, pertenecen a la misma máquina; el cliente no crea ni elimina máquinas ni categorías.
- BR-TOOLS-STATE-MACHINE en `tools/state-machine` — El estado actual lo guarda el consumidor en un `stateId` de solo lectura para la API genérica y solo cambia a través del puerto de transición.

> Los identificadores definitivos los asigna `/business-rules:promote` tras `/opsx:archive`,
> creando el scaffold en `blueprint/tools/business-rules/state-machine.md` con estado `proposed`.

## Harness rules applicable

- **HR-BRIDGES-002 — COMPLY**. The three ports, their adapters and bridge entries live under
  `@bridges/tools/state-machine/` and `@bridges/providers/`; the fixture reaches `tools` only by
  token. The two cross-BC persistence relations (`fixture` → `tools` state, `tools` pivot → `iam`
  role) use only the named exceptions: generated field-schemas (E1) and the generated
  `crossBcRelations` entries in `aurora-drizzle-schema.ts` (E2).
- **HR-BARRELS-002 — COMPLY**. `@bridges/tools/state-machine/index.ts` exports ports and tokens
  only; adapters are exported from `adapters/index.ts`, imported only by the bridge entries and
  `tools.module.ts`.
- **HR-BARRELS-004 — COMPLY** (informational). Every new asset is imported through its module
  barrel or a public sub-barrel; the port imports `AuthenticatedAccount` from the
  `@aurora/modules/authentication/domain/ports` sub-barrel.
- **HR-CODEGEN-001 — COMPLY**. Guards are added by editing the generated handlers in place;
  regenerations are reconciled through `.origin`.
- **HR-MODULES-001 — COMPLY**. Adapters and the fixture registration provider are added to the
  generated `tools.module.ts` / `fixture.module.ts`; no parallel module.
- **HR-FLOWS-001 — COMPLY**. The fixture transition is a YAML `additionalApis` operation: one
  handler shared by its resolver and controller.
- **HR-PERSISTENCE-001 — COMPLY**. The state update handler keeps the generated
  `Obj.diffAtomic` delta; the initial-state switch writes through the update service.
- **HR-ACL-001 — COMPLY**. Adapters type their inputs with the canonical `@api/graphql` types or
  hand-written port DTOs; no `as unknown as` double cast.

## Impact

- **YAML**: six new `blueprint/tools/state-machine-*.aurora.yaml` (pivot declared inside the
  transition YAML); one new `blueprint/fixture/stateful-item.aurora.yaml`.
- **Backend generated**: `@app/tools/state-machine-*`, `@api/tools/state-machine-*`,
  `@app/fixture/stateful-item`, `@api/fixture/stateful-item`, `tools.relations.ts`,
  `fixture.relations.ts`, `crossBcRelations` in `backend/src/@config/drizzle/aurora-drizzle-schema.ts`
  (and its `CROSS_BC_INVENTORY` spec), `@api/graphql.ts`, the BC-scope `tools.seed.ts` /
  `fixture.seed.ts` permission blocks, and drizzle-kit migrations.
- **Backend hand-written**: guards in the state, category-bound and transition handlers;
  `@bridges/tools/state-machine/{ports,adapters}`; three bridge entries; `tools.module.ts` and
  `bridges.module.ts` wiring; fixture registration provider, create handler and transition handler;
  `tools.error.stateMachine*` keys in `backend/src/i18n/{en,es}/tools.json`.
- **Frontend generated**: admin screens for the tools modules and the fixture entity, their
  navigation, icons and i18n.
- **Docs**: `blueprint/tools/CONTEXT.md`, `blueprint/fixture/CONTEXT.md`,
  `backend/.claude/skills/catalyst-tools/SKILL.md` (plus `REGISTRY.md` regeneration).
- **Not shipped to scaffolds**: the packager strips the `tools` BC
  (`scripts/packager/backend/application.mjs:40`, `:220`) and `catalyst add` offers only
  authorization-code, identity and queue-manager (`packages/cli/src/generator/domain/config.ts:444`).
  Making the machine installable is out of scope (T-170 territory).
- **Out of scope**: the real purchase-invoice adoption (T-141), the rule engine (T-134), notices on
  state entry, SAP retry scheduling (T-159), the review-queue UI (T-153), the supplier-document
  status migration.
