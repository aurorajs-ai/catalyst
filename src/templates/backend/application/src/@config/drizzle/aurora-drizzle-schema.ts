/**
 * F3 cutover (group 12.1) — the schema/relations assembly point that feeds
 * `DrizzleConfigModule.forRoot({ schema, relations })`, forwarded by
 * `CoreModule.forRoot()` (`@aurora/core.module.ts`).
 *
 * `ICriteria` is bound `@Global` (see `criteria-config.module.ts`): ONE
 * Drizzle engine serves the whole app, so it needs ONE merged schema and ONE
 * merged relations config, assembled from every BC's `@aurora-catalyst-generated`
 * `<bc>.relations.ts` (produced by `catalyst generate` once a bounded context
 * has aggregate modules).
 *
 * A freshly scaffolded project (`catalyst new`) ships no bounded context yet,
 * so both objects start empty. When a package is installed via
 * `catalyst add back <package>` and its modules are generated, extend the
 * imports and object spreads below with that BC's `<bc>Schema`/`<bc>Relations`
 * pair, following the same merge strategy as this file's consumer reference
 * (a plain object spread — per-BC keys are already BC-prefixed by the CLI,
 * e.g. `iamAccount`, so cross-BC key collisions are not expected). Cross-BC
 * relations (a relation whose target table belongs to another BC) cannot be
 * expressed inside a single BC's generated `<bc>.relations.ts` and must be
 * declared here instead, via `defineRelationsPart` over the merged schema —
 * see the consumer reference for the pattern.
 *
 * LOCATION (group 12.2, HR-PORTS-001 fix — decisión del usuario 2026-07-04):
 * lives in `@config/`, NOT `@aurora/`. Once BCs are added this file imports
 * from every one of them (`@app/**`) — inside `@aurora/**` that would be
 * exactly the upward inversion HR-PORTS-001 forbids (`@aurora → @app`), and
 * would break the doctrine that `@aurora` must be wholesale-replaceable
 * (delete & paste) with ZERO app-specific knowledge. `@config/` is app
 * territory — same tier as `app.module.ts` — and already hosts other
 * cross-cutting DI wiring (`@config/mailer`, `@config/bullmq`).
 * `app.module.ts` imports this file and passes `{ schema, relations }` into
 * `CoreModule.forRoot()`; `@aurora/` itself only ever sees the opaque
 * `DrizzleConfigModuleOptions` shape.
 */
export const auroraDrizzleSchema = {};

export const auroraDrizzleRelations = {};
