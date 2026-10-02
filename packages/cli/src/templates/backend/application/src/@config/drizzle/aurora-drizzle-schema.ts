import { defineRelationsPart } from 'drizzle-orm';

export const auroraDrizzleSchema = {
};

/**
 * CROSS-BC relations (`generate-cross-bc-drizzle-relations`) — GENERATED,
 * upserted per entry by `packages/cli`'s `upsertCrossBcRelationEntry`
 * (`src/generator/utils/relations-file.ts`), triggered whenever a module on
 * either end of a declared relation is (re)generated
 * (`selectRelevantCrossBcCandidates` + `CodeWriter.declareBackSchemaInBcRelations`,
 * design.md D1–D3). It was hand-written before this change; every entry
 * below is still editable by hand and reconciled through `.origin` like any
 * other generated artifact (HR-CODEGEN-001) — the generator is a source of
 * upserts, not the only writer.
 *
 * UPDATED, not deleted — the measured constraint this comment has always
 * recorded is still exactly why these entries live here and nowhere else:
 * the CLI-generated per-BC `<bc>.relations.ts` files each call
 * `defineRelations` over their OWN schema, so a relation whose target table
 * belongs to another BC is inexpressible there. Under Sequelize these were
 * covered by the kept-alive cross-BC model associations; the Drizzle engine
 * needs them declared against the MERGED schema instead. Missing entries
 * crash every eager-load of that relation in `PgDialect.buildRelationalQuery`
 * with "Cannot read properties of undefined (reading 'targetTable')".
 *
 * WHY A SINGLE ASSEMBLY POINT IS STILL IRREDUCIBLE, even now that the
 * entries are generator-owned: RQB v2's `relations` object is resolved ONCE,
 * as a complete per-table union, at the SAME call site that declares the
 * schema it resolves against (`defineRelations`/`defineRelationsPart`
 * against `auroraDrizzleSchema`). There is no per-model side-channel the way
 * `sequelize-typescript`'s decorators gave one — a Sequelize model declared
 * its own associations independently, anywhere, and `sequelize-typescript`
 * collected them globally at bootstrap. Drizzle has no equivalent: nothing
 * short of editing this file's `crossBcRelations` object can add a relation
 * to the merged config, so generating either endpoint of a cross-BC pair
 * upserts INTO this file rather than emitting a self-sufficient fragment
 * elsewhere. Removing this assembly point is therefore not on the table for
 * any future change unless Drizzle's RQB itself grows that side-channel.
 *
 * THE SINGLE-DATABASE ASSUMPTION, stated openly rather than buried: this
 * entire mechanism — and the hand-written block it replaced — is possible
 * only because every bounded context's tables live in ONE Postgres database
 * behind ONE Drizzle engine (`ICriteria` bound `@Global`). A database-level
 * join across contexts cannot survive a context being split into its own
 * datastore: every cross-BC relation declared here would break at once, with
 * no incremental migration path — this file's imports from all BCs (`@app/**`)
 * are exactly the coupling a context split would have to unwind first. This
 * change does not create that coupling; generating the entries mechanically,
 * instead of by hand, makes it CHEAPER to add more of it. Treat any future
 * context extraction as a change that must revisit every entry below.
 *
 * The exhaustive per-entry bullet list this comment used to carry (naming
 * each relation and the GraphQL read driving it, task 13 sweep + F3 fix-up +
 * 2026-07-05 full-YAML sweep) has been REMOVED rather than kept stale: a
 * hand-maintained index of a generator-owned block drifts the moment a new
 * cross-BC relation is added via YAML + regen without a human also updating
 * this comment, which is precisely the kind of silent, unmeasured claim this
 * project's conventions forbid. The canonical, always-current inventory is
 * `cliter/**\/*.aurora.yaml`'s `relationship:` declarations whose `modulePath`
 * names a different bounded context — cross-referenced against
 * `backend/src/@config/drizzle/aurora-drizzle-schema.spec.ts`'s
 * `CROSS_BC_INVENTORY`, which pins the count and shape measured at the time
 * of this change (15 tables, 23 entries, of which `hubApp.accounts` is the one
 * the generator adds rather than a human — the runtime failure T-4.1 measured)
 * and is expected to grow as new cross-BC relations are declared and generated.
 */
const crossBcRelations = defineRelationsPart(auroraDrizzleSchema, (r) => ({
}));

export const auroraDrizzleRelations = {
  // Deep-merge the cross-BC entries: EXTEND the per-BC relations map, never
  // replace the whole tablesConfig entry (hubApp keeps its per-BC relations).
};
