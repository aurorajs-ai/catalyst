# Design

## Context

Two providers read one key each, once, when the container builds them:
`auditing-data-change-writer.bridge.ts` and `auditing-http-monitor.bridge.ts`. Each one delegates the
value to a pure parser in the `adapters` sub-barrel of its module. The keys reach a project through the
`env` map of `blueprint/packages/tools.yaml`: `envValuesToWrite`
(`packages/cli/src/generator/domain/package-env.ts`) writes a declared key when the `.env` does not
hold it, and never removes one.

## Goals / Non-Goals

**Goals:**

- One name per switch, everywhere, equal to the name of its module.

**Non-Goals:**

- A single switch for both logs.
- An automatic migration of `.env` files.

## Decisions

**D1 — No alias and no detection of the old names.** The owner decided it on 2026-12-26. An alias would
keep the misleading name in service. A boot check of the old name would be a safety net over a step that
the changelog states (golden rule 2). The alternative, a boot failure when an old key is present, was
rejected for the same reason.

**D2 — The parsers and their files take the new names too.** `parseAuditingEnabled` carries the same
ambiguity as its key. It becomes `parseAuditingDataChangeEnabled`
(`auditing-data-change-enabled.function.ts`), and `parseHttpMonitoringEnabled` becomes
`parseAuditingHttpCommunicationEnabled` (`auditing-http-communication-enabled.function.ts`). Only the
two providers consume them.

**D3 — The business rules are edited in place, not derogated.** The catalog derogates a rule when the
meaning of its statement or the result of a case changes. Here the invariant, its cases and its severity
stay equal; only the identifier of the variable changes. A derogation would also leave a tombstone with
the old name, which acceptance criterion 2 of T-531 excludes. No `/business-rules:promote` runs after
archive.

**D4 — Test strategy.** Runner: `pnpm --filter aurora-back test src/@bridges/auditing/
src/@bridges/providers/auditing`. The specs of the parsers and of the providers move to the new names
first and must fail before the code changes. The HTTP provider spec gains one
case: it keeps recording when only data-change auditing is off. The writer spec already covers the
opposite case.
The acceptance tests under `backend/test/acceptance/auditing/` cover the boot with the real container.

## Risks / Trade-offs

- [An environment keeps an old key with `false` and records again, with no error] → The changelog entry
  is marked BREAKING, says to rename both keys with their value in the same deployment, and states that
  an old key with `false` has no effect.
- [`catalyst upgrade` writes the new keys with `true` in the local `.env`, beside the old ones] → The
  changelog says to rename the keys before the upgrade, because the CLI writes only absent keys.

## Migration Plan

1. In the `.env` of each environment, rename both keys and keep their values.
2. Deploy the new version in the same deployment.

Rollback: restore the old names together with the previous version.
