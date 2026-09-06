> **Read before starting.**
>
> **This change is test-first, without exception.** Every rule below is a pure function over plain
> data, so its test is a **table of fixtures**: an input row in, an expected line (or an expected
> `null`) out. No `TestingModule`, no mock, no database, no fixture file. Write the failing table
> first, run it, watch it fail for the right reason, then write the function. A task that writes a
> test and its implementation in the same step has skipped the only step that proves the test works.
>
> **Runner** — from `backend/`, always scoped, never the whole suite:
>
> ```
> npx jest --testPathPatterns "biller-calculate-invoice"
> ```
>
> Never use the bare string `biller` as a pattern: it matches this worktree's own path and would run
> everything. Never pipe a run through `tail` without capturing the exit code — a green tail over a
> red run has been mistaken for a pass in this repository before.
>
> **The judge of a test is the mutation it catches.** For each one, ask: *would this fail if I broke
> the rule it covers?* A test that asserts a line exists without asserting its amount does not
> qualify.
>
> **There is no demo dataset, and this change does not add one.** The biller seeder plants bounded
> contexts, permissions, key-values and the default tariffs; `biller_customer` is empty. No billing
> run therefore reaches a calculation, and **nothing in this change can be demonstrated end to end**
> until a later change loads data. That is deliberate: the twelve rules are pure, so they are fully
> unit-testable regardless. Do **not** add data loading here.
>
> **Scope fence.** Every file this change touches lives under
> `backend/src/@app/biller/billing-run/application/calculate/` or
> `backend/src/@app/biller/billing-run/shared/functions/`. No `cliter/*.aurora.yaml`, no Drizzle
> schema, no migration, no worker, no endpoint, no frontend file, and nothing under `packages/cli/`.

## 1. Exact arithmetic groundwork

- [ ] 1.1 Write the failing table for an exact monetary **multiplication/fraction** helper beside `billerAddAmounts` in `backend/src/@app/biller/billing-run/shared/functions/` — rows for an amount that divides evenly by twelve, one that does not (asserting the single half-away-from-zero rounding at scale 2), a negative amount, a zero factor, and a rate applied to a base. Verify: the new `.spec.ts` fails with the helper missing.
- [ ] 1.2 Implement the helper by the D2 mechanism — parse each operand to an exact integer at its own scale (cents for money, ten-thousandths for a rate), multiply the integers, divide back to scale 2 with one named rounding step. No `Number(a) * Number(b)` anywhere. Verify: `npx jest --testPathPatterns "biller-"` from `backend/` is green for the `shared/functions` specs.
- [ ] 1.3 Write the failing table for the **date helpers** the rules need — the anniversary of a `YYYY-MM-DD` in a given year (clamping 29 February to the 28th in a non-leap year), the count of whole months between two dates, and the count of days in a closed window. Rows must include a leap year, a year boundary, and a same-month pair. Verify: the spec fails with the helpers missing.
- [ ] 1.4 Implement the date helpers with string and table arithmetic only, following `billerDerivePeriodBounds` — **no `Date` object is constructed anywhere**, so the process timezone cannot change a result and the seam's "reads no clock" contract test keeps passing. Verify: the table from 1.3 is green, and `grep -rn "new Date" backend/src/@app/biller/billing-run/application/calculate backend/src/@app/biller/billing-run/shared/functions` returns nothing.

## 2. The two fee modes and the subscription window (CN-1, CN-2, M-2)

- [ ] 2.1 Write the failing table for the **subscription-window predicate** (a device accrues a fee in the period only when `deliveredAt` is on or before the period's last day and `deregisteredAt` is null or on or after the period's first day) — rows for delivered inside/before/after the period, deregistered before/inside/after it, and both boundary days exactly. Verify: the spec fails with the function missing.
- [ ] 2.2 Implement the subscription-window predicate. Verify: the table from 2.1 is green.
- [ ] 2.3 Write the failing table for the **annual fee rule (M-1, CN-1)** — anniversary month matches the period, the month before and the month after, the delivery month itself, a device deregistered inside the period (fee still charged in full), a device deregistered before it (no fee), and two annual devices sharing the period (one line, `deviceCount: 2`). Assert the concept text `Cuota de Servicio (anual MM/AAAA – MM/AAAA)` and the summed amount, not just the line's presence. Verify: the spec fails.
- [ ] 2.4 Implement the annual fee rule as one named pure function returning zero or one line. Verify: the table from 2.3 is green.
- [ ] 2.5 Write the failing table for the **pay-per-use fee rule (M-2)** — a month with one highway transit, a month with several (one line, one fee per device), a month with only `OTHER`-line transits, a month with only services (no fee — services never trigger it), a highway transit belonging to a *different* device, and a highway credit with no highway charge (**no fee** — the trigger needs `HIGHWAY` and `CHARGE` together, per design.md assumption 3; the credit is still billed inside `Peajes Autopistas`). Assert the concept `Cuota de Servicio` with **no** suffix. Verify: the spec fails.
- [ ] 2.6 Implement the pay-per-use fee rule as one named pure function. Verify: the table from 2.5 is green.

## 3. The early-termination refund (CN-4)

- [ ] 3.1 Write the failing table for the **refund rule** under `prorationBase: 'MONTHLY'` — the design's worked case (January anniversary, March deregistration → nine twelfths, **not** ten: the cancellation month is consumed), a deregistration in the anniversary month of a later year (eleven twelfths), a deregistration in the twelfth month (zero months → **no line at all**), a pay-per-use device deregistered (no refund — the refund is M-1 only), and a period that does not contain the deregistration (no refund). Assert the negative sign, the exact amount, and the `Devolución cuota (prorrateo dd/mm/aaaa – dd/mm/aaaa)` window text.
- [ ] 3.2 Add the `prorationBase: 'DAILY'` rows to the same table — the same deregistration under both bases producing different amounts, and a leap-year annual window dividing by 366. Verify: 3.1 and 3.2 both fail with the function missing.
- [ ] 3.3 Implement the refund rule per design.md D6, using the fraction helper from task 1.2 and the date helpers from 1.4, and reading `parameters.prorationBase` from the input only — never configuration (BR-BILLER-012). Verify: the tables from 3.1 and 3.2 are green.

## 4. Consumption concepts (CN-10, services, CN-6)

- [ ] 4.1 Write the failing table for the **highway toll concept** — transits of a deregistered device still billed (CN-10, implements BR-BILLER-003), a credit lowering the sum with no sign handling of its own, `OTHER`-line transits excluded, `deviceCount` counting distinct devices while `quantity` counts transits, and a set summing to exactly zero producing **no line**. Verify: the spec fails.
- [ ] 4.2 Implement the highway toll concept, summing the delivered `netAmount` values with `billerAddAmounts` and never recomputing any of them. Verify: the table from 4.1 is green.
- [ ] 4.3 Write the failing table for the **two service concepts** — `ORA` into `Parkings / Zona regulada`, `EESS` and `REST` into `Otros servicios`, never combined; a null `discountAmount` read as zero and a non-null one subtracted (design.md assumption 2 — name the assumption in the test title, because reversing it is a one-line change); `deviceCount: 0` on both lines (the service snapshot carries no device link at all); and a zero sum producing no line. Verify: the spec fails.
- [ ] 4.4 Implement the two service concepts. Verify: the table from 4.3 is green.
- [ ] 4.5 Write the failing table for the **one-off charge concept (CN-6)** — one line per charge named `Cargos adicionales – <concepto>`, the amount carried through untouched, `deviceCount: 0` and `quantity: 1`, `sourceRef` carrying the charge's id, two charges ordered by `chargedAt` then id so the output is byte-stable, and a zero-amount charge producing no line. Verify: the spec fails.
- [ ] 4.6 Implement the one-off charge concept. Verify: the table from 4.5 is green.

## 5. Composition, VAT and balancing (CN-7, §4b.2, §4b.5)

- [ ] 5.1 Write the failing table for the **totals and VAT step** — `vatRounding: 'TOTAL'` rounding once over the base, `vatRounding: 'LINE'` summing per-line taxes, the two differing by a cent on a case chosen to expose it, every line carrying `parameters.vatRate` at scale 4 (including the toll line, whose transits arrive with a different rate), and the balancing identity `grossTotal = netTotal + taxTotal` asserted on every row. Include the product definition's worked example (`19,96 × 0,21 = 4,19`). Verify: the spec fails.
- [ ] 5.2 Implement the totals and VAT step per design.md D5, using the helpers from tasks 1.1–1.2, and returning every amount already rounded to two decimals (four for a rate) so the composer's `Number(...)` boundary stays lossless. Verify: the table from 5.1 is green.
- [ ] 5.3 Write the failing test for `main()`'s **composition order** — a fixture producing all six concepts at once, asserting the `lines` array in the exact order of design.md D4 (annual fee, pay-per-use fee, refund, tolls, parkings, other services, charges), plus a second run with the input's transits, services and charges supplied in a different order producing an identical array. Verify: the spec fails.
- [ ] 5.4 Rewrite the body of `biller-calculate-invoice.service.ts` as the ordered composition of the rule functions, then the totals step. Keep the constructor at zero arguments and `calculate/index.ts` exporting only the service (HR-BARRELS-003). Verify: the table from 5.3 is green.

## 6. Nothing to bill, and the negative total (CN-11, CN-12)

- [ ] 6.1 Write the failing table for the **refined nothing-to-bill criterion** — a customer with an annual device outside its anniversary month and nothing else returns `null` (the case the old input-based criterion could not see); a customer with no data at all returns `null` (unchanged); a customer producing exactly one non-zero concept returns a draft. Name the extension of BR-BILLER-015 in the test titles. Verify: the spec fails.
- [ ] 6.2 Replace the placeholder's four-empty-collections check with the result-based criterion — `null` when and only when the composed line set is empty. Verify: the table from 6.1 is green.
- [ ] 6.3 Write the failing table for **`toRefund` (CN-12)** — a refund larger than the month's consumption inverting the invoice (negative net, tax and gross, `toRefund: true`), a positive total leaving it false, and a total of exactly zero leaving it false. Verify: the spec fails.
- [ ] 6.4 Implement `toRefund`. Verify: the table from 6.3 is green.

## 7. Repair the pinned contract test and prove nothing else moved

- [ ] 7.1 Fix the fixture of `biller-calculate-invoice.service.spec.ts` — its `buildInput()` builds an annual device delivered `2020-01-01` for period `202607`, which under the refined criterion produces no line and therefore returns `null`, while the test `'returns a draft with the documented shape and field types for a fully populated input'` asserts a non-null draft (design.md D3). Give the fixture something billable (a July anniversary, or one transit) **without weakening any assertion**, and add a comment recording why the fixture changed and the contract did not. Verify: all six pinned contract assertions pass — `npx jest --testPathPatterns "biller-calculate-invoice"` from `backend/`.
- [ ] 7.2 Run the whole biller unit suite and confirm nothing outside the calculator moved — in particular the customer worker's and the invoice composer's specs, which consume the draft. Verify: `npx jest --testPathPatterns "billing-run"` from `backend/` is green, exit code captured (not read off a piped tail).
- [ ] 7.3 Run the full backend suite once, before the review gates. Verify: `pnpm --filter aurora-back test` exits 0.
- [ ] 7.4 Run the application bootstrap probe. The previous change shipped two boot-time failures that `nest build` and the whole unit suite passed straight through, so a green unit suite is not evidence the app boots. Verify: `npx jest --config test/jest-e2e.json --testPathPatterns "app.e2e" --forceExit` from `backend/` exits 0.
- [ ] 7.5 Optional, encouraged: add `@rule BR-BILLER-…` JSDoc citations on the rule functions once `/business-rules:promote` has assigned the real identifiers (task 9.4). Verify: `pnpm br:validate:citations` reports no orphan citation.

## 8. Verification gates

- [ ] 8.1 **Spec conformity**, in FRESH context and **not** by the implementer, with a read-only verifier (Read/Grep/Glob plus Bash for scoped tests; it never edits code). Walk every requirement and every scenario of `openspec/changes/add-biller-calculation-rules/specs/**` and classify each as implemented, partial or missing, citing `file:line` and the covering test. Checked boxes in this file are self-reported and are **not** evidence. Verify: a written classification covering all requirements, with every partial or missing one sent back to implementation before task 8.2 runs.
- [ ] 8.2 **`judgment-day`** (blind dual review → fix → re-judge), in FRESH context and not by the implementer — this is a Complex change. The review must judge **test quality**, not test presence: for each new table, would it fail if the rule it covers were broken? A tautological row is a finding to fix. Verify: both judges' confirmed findings are fixed and the re-judgment is clean.
- [ ] 8.3 Confirm no security-surface file was touched — no `o-auth/`, no `iam/`, no guard, no `@Auth`/permission wiring, no secret or env change, no new public endpoint, no upload, no raw query, no crypto or token handling. Verify: the diff is confined to `backend/src/@app/biller/billing-run/application/calculate/` and `.../shared/functions/`, so the surface-based security gate correctly does not fire.

## 9. Close-out

- [ ] 9.1 **Regenerate the CLI scaffold mirror, LAST** — after every other code change is final. This change touches `backend/**`, which is one of the packager's inputs, so the PR's drift check will fail without it. Verify: `node scripts/packager/publish.mjs` from the repo root, then `git status --porcelain packages/cli/src/templates/backend packages/cli/src/templates/frontend packages/cli/src/templates/monorepo` reports the regenerated tree and nothing under `packages/cli/src/templates/codegen/`.
- [ ] 9.2 Open the PR to `main` from this worktree's branch, following `superpowers:finishing-a-development-branch`. Verify: CI is green, including the CLI template drift check and the schema drift check.
- [ ] 9.3 Archive the change with `/opsx:archive`. Verify: the delta specs are promoted — `openspec/specs/biller-calculation-rules/spec.md` exists with a real Purpose, and `openspec/specs/biller-billing-run/spec.md` no longer carries "The pipeline runs before the calculation rules exist" but does carry "The calculator is the pipeline's only pricing seam".
- [ ] 9.4 Run **`/business-rules:promote`** after the archive, to crystallize the seven new `BR-BILLER` rules declared in `proposal.md` and the `extiende` relationship against BR-BILLER-015. The promote script creates scaffolds with `state: proposed` and `[VERIFICAR]` markers; a human fills each statement and case table and flips the state to `active`. Verify: `pnpm br:generate && pnpm br:validate` exits 0.
- [ ] 9.5 While filling those rule bodies, repair BR-BILLER-015's `### Implementa` section — it cites line numbers inside `biller-calculate-invoice.service.ts` that this change moves, and add the sibling-rule cross-reference under `### Reglas relacionadas`. Verify: `pnpm br:validate` reports no unresolved path, and `/business-rules:audit` lists no new drift for `biller/invoice`.
