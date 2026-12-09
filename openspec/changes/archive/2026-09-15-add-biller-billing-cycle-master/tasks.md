## 1. Schema

- [x] 1.1 Create `blueprint/biller/billing-cycle.aurora.yaml` with `code` (unique, `varchar(8)`), `name`, `isActive` and the standard audit properties; exclude the same seven operations the other masters exclude (decision D12 of `CONTEXT.md`); verify with `pnpm br:validate`-style schema validation or by a successful generation in 2.1
- [x] 1.2 Edit `blueprint/biller/customer.aurora.yaml`: replace the `billingCycle` varchar with `billingCycleId`, a mandatory `many-to-one` to `BillerBillingCycle` (`modulePath: biller/billing-cycle`, `field: billingCycle`); verify the YAML parses in the generation of 2.1
- [x] 1.3 Edit `blueprint/biller/billing-run.aurora.yaml`: replace the `cycle` varchar with `billingCycleId`, a mandatory `many-to-one` to `BillerBillingCycle`; update `displayField` to `"{period} - {billingCycle.code}"`; verify in the generation of 2.1
- [x] 1.4 Add `reservedPeriod` (`char(6)`, `nullable: true`, `readonly: true`) to `billing-run.aurora.yaml` with `index: unique` and `indexFields: [reservedPeriod, billingCycleId]`; verify the generated `.schema.ts` in 2.1 emits `uniqueIndex(...).on(table.reservedPeriod, table.billingCycleId)`
- [x] 1.5 Delete `blueprint/biller/billing-period.aurora.yaml` and both of its module locks (`blueprint/biller/.locks/back/billing-period.lock.json`, `blueprint/biller/.locks/front/billing-period.lock.json`); verify neither path exists

## 2. Generation

- [x] 2.1 Run `pnpm cli:build` then generate the `billing-cycle` module (back and front) and regenerate `customer` and `billing-run`; verify the command reports success and the expected module directories exist
- [x] 2.2 Reconcile every `.origin` file the regeneration left, keeping the hand-written handlers of `billing-run` (launch, cancel, rollup, workers, composer); verify no `.origin` file remains under `backend/src/@app/biller/` or `frontend/src/app/domains/admin/apps/biller/`
- [x] 2.3 Verify the backend boots (`app.e2e` probe or `pnpm --filter aurora-back test -- app.e2e`) so a dependency-injection failure from the new module is caught before any further work

## 3. Migration

- [x] 3.1 Write the migration in the order of design.md's Migration Plan (create cycle table, insert `C01` and `GENERAL`, add both foreign keys nullable, backfill from the existing codes mapping empty to `GENERAL`, set `NOT NULL`, drop the old varchars, add `reserved_period`, backfill it from `biller_billing_period`, create the composite unique index, drop `biller_billing_period`); verify the generated SQL contains no `NULLS NOT DISTINCT`
- [x] 3.2 Apply the migration against a development database and verify every customer references a cycle, every run references a cycle, each run that held a registry row carries its `reserved_period`, and `biller_billing_period` no longer exists

## 4. Cycle seeder (test-first)

- [x] 4.1 Write the failing spec for `BillerBillingCycleSeeder`: creates a missing default, leaves an edited row untouched, recreates a single deleted row, and logs and continues when one row fails; verify the spec fails with `pnpm --filter aurora-back test -- billing-cycle`
- [x] 4.2 Implement the seeder following the `BillerTariffSeeder` precedent (per-row presence check on the fixed identifier, `OnApplicationBootstrap`, never crash the boot) and register it; verify 4.1 passes

## 5. Launch, cancel and rollup (test-first)

- [x] 5.1 Write the failing specs for the launch handler: the same pair is refused while in progress, the same pair is refused when already billed, a sibling cycle of the same period is accepted, and a released pair is accepted again; verify they fail with `pnpm --filter aurora-back test -- launch-billing-run`
- [x] 5.2 Implement the launch handler against the run's reservation: resolve the pair through the reserving run, branch the two refusal messages on that run's state (design.md D4), and write `reservedPeriod` in the same transaction that creates the run; verify 5.1 passes
- [x] 5.3 Write the failing spec asserting that two concurrent launches of the same free pair produce exactly one run, asserted against the real composite unique index and not a mocked repository; verify it fails before 5.2's constraint exists and passes after
- [x] 5.4 Write the failing spec for the cancel handler: it releases only its own run's reservation and a sibling cycle's reservation survives; verify it fails with `pnpm --filter aurora-back test -- cancel-billing-run`
- [x] 5.5 Implement the cancel handler to empty `reservedPeriod` on the cancelled run and stop deleting by `period` (`biller-cancel-billing-run-billing-run.handler.ts:120`); verify 5.4 passes
- [x] 5.6 Write the failing specs for `BillerBillingRunRollupService`: `failRun` empties the reservation, `completeRun` keeps it; verify they fail with `pnpm --filter aurora-back test -- rollup`
- [x] 5.7 Implement both rollup paths against the run's own reservation, removing the `BillerDeleteBillingPeriodsService` and `BillerUpdateBillingPeriodsService` dependencies; verify 5.6 passes
- [x] 5.8 Write the failing spec for the `CYCLE` worker asserting the population is filtered by the cycle foreign key; verify it fails, then implement `selectPopulation` against `billingCycleId` (`biller-cycle-worker.ts:99`) and verify it passes

## 5b. Cycle deletion guard (test-first)

- [x] 5b.1 Write the failing specs for the cycle deletion guard: a cycle referenced by a customer is refused, a cycle referenced only by a run is refused, an unreferenced cycle is deleted, and a bulk deletion containing one referenced cycle removes nothing; verify they fail with `pnpm --filter aurora-back test -- billing-cycle`
- [x] 5b.2 Implement the guard on both deletion handlers of `billing-cycle`, copying the pattern of `biller-delete-tariff-by-id.handler.ts` and `biller-delete-tariffs.handler.ts` and extending it to check the run reference as well as the customer one; verify 5b.1 passes

## 6. Remove the period registry

- [x] 6.1 Delete `backend/src/@app/biller/billing-period/` and its entries in `backend/src/@app/biller/index.ts` and `biller.relations.ts`; verify `rg -n "BillingPeriod" backend/src` returns no hit outside the migration
- [x] 6.2 Remove the six `biller.billingPeriod.*` permissions from `backend/src/@app/biller/biller.seed.ts` and add the `biller.billingCycle.*` ones; verify a boot seeds the new permissions and none of the removed ones
- [x] 6.3 Delete `frontend/src/app/domains/admin/apps/biller/billing-period/` and its entries in `biller.navigation.ts` and `biller.routes.ts`; verify `pnpm --filter aurora-front build` succeeds and the panel's menu no longer offers the screen

## 7. Panel (test-first)

- [x] 7.1 Write the failing spec for the cycle dropdown against the cycle master, covering the three master states and the inactive-cycle case; verify it fails with the frontend runner scoped to `billing-run`
- [x] 7.2 Replace `resolveDistinctCycles` with a read of the active cycles from the master in `billing-run-control.service.ts`; verify 7.1 passes
- [x] 7.3 Write the failing spec for the delete confirmation naming both the period and the cycle, and for resolving the pair through the reserving run instead of `findPeriodRegistry`; verify it fails, then implement it and verify it passes

## 8. Documentation

- [x] 8.1 Update `blueprint/biller/CONTEXT.md`: add the `billing-cycle` module to the module table, describe the reservation on the run, remove `billing-period`, and correct decision D16 to state that `indexFields` declares composite unique indexes; verify the file names no module that no longer exists
- [x] 8.2 Correct the PRD (`.backlog/docs/beep-and-drive/PRD_Facturador_BipDrive_PoC.md`, §5.4.3 point 3 and §5.4.4) to record the reservation by period and cycle and the removal of the period registry; run this step in an interactive session, because `.backlog/` is a path the dispatcher refuses; verify the section no longer states "un periodo, una ejecución vigente"

## 8b. Findings from the security review

- [x] 8b.1 Write the failing spec for the charge's billing run reference: a charge billed by one run and a charge billed by another of the same period are told apart, and cancelling reverts only its own; verify it fails with `pnpm --filter aurora-back test -- biller`
- [x] 8b.2 Add `billedByBillingRunId` to `blueprint/biller/charge.aurora.yaml` (nullable, readOnly, many-to-one to `BillerBillingRun`), regenerate the module, reconcile its `.origin` files, and write the migration that adds the column and backfills it from each period's single vigent run; verify the generated schema carries the column and `pnpm db:check` reports no drift
- [x] 8b.3 Stamp the reference in `biller-customer-worker.ts` beside `billedAt`, and scope the cancel handler's revert by it instead of by the customer set and the period window; verify 8b.1 passes
- [x] 8b.4 Write the failing specs for the cycle reference validation on customer create and update (unknown cycle refused, known cycle accepted), then implement it following the launch handler's precedent; verify they pass
- [x] 8b.5 Make the cycle-master read degrade instead of breaking the screens that read it alongside their own data; verify with a frontend spec that a refused cycle read still renders the customer list
- [x] 8b.6 Add to the pull request's description the pre-deploy checks: assign `biller.billingCycle.get` to every role that reads customers, and run the distinct-code query over `biller_customer.billing_cycle` and `biller_billing_run.cycle` before applying the migration anywhere that is not this development database

## 9. Verification

- [x] 9.1 SPEC CONFORMITY — in FRESH context and NOT by the implementer, with a read-only verifier (Read/Grep/Glob plus Bash for scoped tests): walk every requirement and scenario of this change's three delta specs and classify each as implemented, partial or missing, citing file:line and the covering test; checked boxes in this file are not evidence. Any partial or missing requirement returns to implementation before 9.2
- [x] 9.2 `/security-review` over this change's diff, in FRESH context and NOT by the implementer — the change rewires the bounded context's seeded IAM permissions; fix every confirmed finding before 9.3
- [x] 9.3 `judgment-day` over this change's diff, in FRESH context and NOT by the implementer (blind dual review, fix, re-judge). The review MUST judge test quality: for each new test, would it fail if the logic it covers were broken?
- [x] 9.4 Run the full scoped suite `pnpm --filter aurora-back test -- biller` and the frontend suite for the biller panel; verify both pass with no skipped test introduced by this change

## 10. Close

- [x] 10.1 Run `/opsx:archive` for this change
- [x] 10.2 Run `/business-rules:promote` to crystallize the catalog changes: derogate `BR-BILLER-009`, `BR-BILLER-010` and `BR-BILLER-027`, and create their successors plus the new cycle-master rule declared in the proposal
- [x] 10.3 Tick every acceptance criterion of task `T-87` with its evidence, append the «Registro de ejecución» block to its notes, and open the pull request to `main`
