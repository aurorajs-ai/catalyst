**Test runner for every backend task below: `pnpm --filter aurora-back test`** (jest). Scope it while
working — the file under test, not the whole suite; the full run belongs to the close.

**TDD is mandatory for every hand-written code task marked RED/GREEN.** Each pair is red → green: write the
FAILING test first, RUN it, SEE it fail, and only then write the implementation
(`superpowers:test-driven-development`). The arithmetic reconciliation of tasks 5.1/5.2 is the prime case —
it is acceptance criteria 5 and 7 of T-99, and criterion 7 is satisfied by the test itself, not by the code
under it.

A test that passes whether or not the logic exists is a defect, not a tick. For each new test ask: *would
this fail if I deleted the rule it covers?* If not, rewrite it. `design.md` D10 states, per unit, what each
test must be able to catch.

**Exempt from TDD — CLI-generated files** (`@aurora-catalyst-generated` header): `biller.module.ts`,
`invoice-list-actions-cell.component.ts`, `invoice-list.component.ts`, `invoice-detail.component.ts` and
every generated DTO or GraphQL fragment. They are rewritten by the next `catalyst generate`; testing them
pins a moving target, and logic that genuinely belonged to the generator would be a Framework-mode change to
the `.eta` template instead. Edit them directly (`HR-CODEGEN-001`) and mark the change inside a
`#region customizations` block, as those components already do.

No `/business-rules:promote` task appears below, deliberately: `proposal.md`'s "Business rules affected"
declares `mantiene` for every rule it names and no `Nuevas`, so there is nothing to crystallize after
archive. No `/harness-rules:promote` task appears either — no such lifecycle exists.

## 1. Dependency and assets — INTERACTIVE SESSION ONLY

> **This group cannot be dispatched.** `package.json` and `pnpm-lock.yaml` are on the dispatcher's hard path
> list, which is why T-99 carries "No despachable" in its description. Run this group by hand, in an
> interactive session, before anything else.

- [x] 1.1 Install `pdfmake` and its type definitions into the backend workspace. Verify with
      `pnpm --filter aurora-back exec node -e "require('pdfmake/build/pdfmake')"` exiting 0, and confirm
      `backend/package.json` and `pnpm-lock.yaml` are the only manifest files the diff touches.
- [x] 1.2 Extract the Bip&Drive logo from `.backlog/docs/beep-and-drive/factura_ejemplo.pdf` into
      `backend/src/assets/pdf/`. Verify the file opens as an image and that
      `pnpm --filter aurora-back build` leaves a copy at `backend/dist/src/assets/pdf/` — proving the
      existing `assets/**/*` entry in `nest-cli.json` carries it with no build change (design D2).

## 2. The rendering port and its composition point

- [x] 2.1 RED — write the composition-point spec asserting that the binding array in `@config/pdf` binds the
      abstract port to the pdfmake adapter by `useClass`, with no environment read and no ternary anywhere in
      the file. Run the runner and see it fail because neither file exists.
- [x] 2.2 GREEN — create `@aurora/modules/pdf/` with the abstract port (an abstract class used as the DI
      token), the engine-neutral document-definition types, and an `index.ts` that exports ONLY those two.
      Re-export `./pdf` from `@aurora/modules/index.ts`. Create `@aurora/modules/pdf/pdfmake/` with the
      adapter and its own sub-barrel. Create `@config/pdf/` with the binding module and its `index.ts`, and
      re-export it from `@config/index.ts`. Verify 2.1 goes green.
- [x] 2.3 RED — write the barrel-isolation spec (design D2, `catalyst-provider-composition`): mock `pdfmake`
      to THROW the instant it is required, then assert that requiring `@aurora/modules/pdf` and requiring
      `@config/pdf`'s port surface do not throw. Run it and see it fail if any current export reaches the
      library.
- [x] 2.4 GREEN — adjust the barrels until 2.3 passes, then **prove the guard can fail**: temporarily
      re-export the adapter from `@aurora/modules/pdf/index.ts`, run the spec, SEE it throw, revert. A guard
      nobody has watched fail proves nothing.
- [x] 2.5 RED/GREEN — the adapter renders: a spec that hands the adapter a minimal document definition and
      asserts a non-empty buffer whose first four bytes are `%PDF`. This is the one assertion made against a
      binary rather than a value; everything else in this change asserts against the document definition.
- [x] 2.6 Write the adapter's doc comment explaining why the concrete lives beside the port but OUTSIDE its
      barrel, diverging from `@aurora/modules/mailer` which exports its concrete from the module barrel
      (design D2). Without it the next reader "fixes" the split and silently reintroduces the dependency.

## 3. Reading the invoice

- [x] 3.1 RED — spec the page-one read: given a stubbed `BillerFindInvoiceByIdHandler`, the composer's read
      step asks for the invoice with the constraint
      `{ relations: { lines: { relations: { device: true } }, customer: true } }`, and an id that yields
      nothing propagates as a not-found. Run it and see it fail.
- [x] 3.2 GREEN — implement the read inside `@app/biller/flows/application/render-invoice-document/`.
      `catalyst-backend-testing`'s gotcha applies: `@Format` on that handler fires inside `TestingModule`, so
      the spec stubs the HANDLER, never the decorator. Verify 3.1 green.
- [x] 3.3 RED — spec the detail re-query: transits selected by device and by the period window with NO filter
      on device status (`BR-BILLER-022`), services selected by customer over the same window, and amounts
      passed through unrepriced (`BR-BILLER-003`). Assert that a deregistered device's in-period transits are
      still returned. Run it and see it fail.
- [x] 3.4 GREEN — implement the detail re-query. Verify 3.3 green.

## 4. Composing the document definition — page one

Every unit in this group is a pure function over plain inputs returning part of the port's document
definition, so every assertion below is made against a value (design D10).

- [x] 4.1 RED/GREEN — the IBAN mask: all characters asterisked except the last four; an absent IBAN yields an
      empty value, never a run of asterisks. Verify against the spec scenarios "The account is masked to its
      last four digits" and "A customer with no account on file prints no account".
- [x] 4.2 RED/GREEN — the customer block and the mailing window: holder, tax identifier, the address on two
      lines, the masked account, the customer identifier beside it, and the three-line repeated address.
- [x] 4.3 RED/GREEN — the invoice block: number, issue date, period pair and due date read from the stored
      invoice, with the highlighted total equal to `grossTotal`. Assert nothing reformats `number`
      (`BR-BILLER-017`).
- [x] 4.4 RED/GREEN — the summary rows: one row per stored line in stored `sort` order, with no line added,
      merged, split, reordered or recomputed; a line whose `deviceCount` is zero renders a dash; a negative
      line renders negative (`BR-BILLER-023`). Assert that a concept absent from the lines produces no row.
- [x] 4.5 RED/GREEN — the page header and footer builders: the logo and contact line, `Pág. N / M` fed by the
      engine's page callbacks, and the two legal footer lines, on EVERY page. Verify a one-page document
      reads `Pág. 1 / 1` and a two-page document numbers both.
- [x] 4.6 RED/GREEN — the formatters: amounts as `1.234,05 €`, dates as `dd/mm/aaaa`, times as `hh:mm:ss`,
      independent of the caller's or the server's locale (spec: "Amounts, dates and times follow the
      document's own formats").

## 5. The arithmetic reconciliation — acceptance criteria 5 and 7

- [x] 5.1 RED — the reconciliation spec, over a fixture invoice with SEVERAL lines spanning SEVERAL devices
      (this fixture is what acceptance criterion 7 asks for). Assert: the sum of the printed line amounts
      equals the printed total before tax; the printed total equals base plus tax; both match the invoice's
      stored `netTotal`, `taxTotal` and `grossTotal`; the printed rate is read from the lines' `taxRate`, not
      from a literal; and a negative invoice satisfies the same balance. Add the case `BR-BILLER-024` warns
      about: lines whose GROSS amounts sum to one cent more than `grossTotal`, asserting the document prints
      the stored gross total and never sums gross amounts. Run it and see every assertion fail.
- [x] 5.2 GREEN — implement the totals block so 5.1 passes. Then sanity-check the test's teeth: break the sum
      (drop one line from the accumulation), SEE 5.1 fail, restore.
- [x] 5.3 Verify the worked example of `BR-BILLER-024` case 1 end to end: a single line of 19,96 yields base
      19,96, tax 4,19 and total 24,15 — the same figures as the sample invoice the PRD was written against.

## 6. Composing the document definition — the detail pages

- [x] 6.1 RED/GREEN — the device/service attachment rule of design D6: a service is attached to a device when
      its `deviceCode` equals that device's `code` or its `serialNumber`, tried in that order; a service
      matching neither, or carrying none, falls into a customer-level section and is NEVER dropped. Assert
      both the match-by-`serialNumber` case and the unmatched case explicitly.
- [x] 6.2 RED/GREEN — the device list and the per-device sections: the list names every device of the
      customer using `serialNumber` and falling back to `code` when it is null (design D7); a section is
      emitted only for a device with activity in the period; the transit table carries date, time, concept,
      amount and discount, one row per transit ordered by date and time, closed by a total row summing the
      amount and the discount columns; a negative transit appears as a row and moves the total.
- [x] 6.3 RED/GREEN — the service tables: parking and regulated-zone services under one heading, other
      services under another, never merged into one combined figure.
- [x] 6.4 RED/GREEN — the two shapes without devices: a customer with no device produces a single services
      section with no device identifier in its title and no device list above it; and an invoice whose period
      produced no transit and no service produces a ONE-page document.
- [x] 6.5 RED/GREEN — the non-validation of design D12: a fixture whose re-read detail total disagrees with
      the corresponding summary row still produces a document, with no error, no exception and no warning
      inserted into the page. This asserts a deliberate absence, so write it as a test rather than trusting
      that nobody adds the check later.

## 7. The endpoint

- [x] 7.1 RED — the controller spec: an authorized call returns a `StreamableFile` with the PDF media type
      and a `Content-Disposition: attachment` filename derived from `invoice.number`; an unknown id is a
      not-found with no body; the `@Auth('biller.invoice.get')` metadata is present. Run it and see it fail.
- [x] 7.2 GREEN — create `@api/biller/flows/` with `controllers/` and an `index.ts` exporting
      `BillerFlowsApiControllers`, and `@app/biller/flows/index.ts` exporting `BillerFlowsHandlers` /
      `BillerFlowsServices`, following `@api/o-auth/flows` and `HR-FLOWS-001`. No `<flow>.module.ts`, no
      `resolvers/`, no `graphql/`, no `app.module.ts` entry. Verify 7.1 green.
- [x] 7.3 Register the flow in the generated `@api/biller/biller.module.ts`: spread the barrels into
      `controllers:` and `providers:` and import the `@config/pdf` module, each line carrying the same
      `// manually maintained, re-apply after regen` comment its seven neighbours already carry. Verify the
      backend boots — `pnpm --filter aurora-back build` succeeds and the app's e2e probe still starts,
      catching a DI registration miss before it reaches a browser.
- [x] 7.4 Verify the guard actually guards: exercise the endpoint with no credential and with a credential
      lacking `biller.invoice.get`, and confirm both are refused. `catalyst-backend-testing`'s
      `dPermissions.all` seed pattern is the shape for the second case.

## 8. The panel

- [x] 8.1 RED/GREEN — the download service at
      `frontend/src/app/domains/admin/apps/biller/invoice/data-access/invoice-document.service.ts`: requests
      the endpoint with `responseType: 'blob'` and an explicit `Authorization: Bearer …` header read from
      `TokenStore`, and hands the blob to the browser (design D9). Its spec asserts the header is present and
      that a failed request surfaces through the panel's error path without writing a file. This is
      hand-written, not generated, so TDD applies.
- [x] 8.2 Add the third dropdown item to `invoice-list-actions-cell.component.ts` — a third
      `input.required<(invoice: BillerInvoice) => void>()` beside `onRequestView` and `onRequestDelete` —
      and wire it in `invoice-list.component.ts`. Generated files: mark the change inside the existing
      `#region customizations` block. Verify by downloading from a row in the running panel.
- [x] 8.3 Add the download button to `invoice-detail.component.ts`'s toolbar beside Back, calling the same
      service. Generated file, same `#region` treatment. Verify by downloading from the detail screen and
      confirming the file is byte-identical to the one task 8.2 produced for the same invoice.
- [x] 8.4 Add the new keys under `invoice.*` to `frontend/public/i18n/biller/es.json` and `en.json`. Verify
      both files carry the same key set — a key present in one and missing in the other renders as its own
      path on screen.

## 9. Documentation and citations

- [ ] 9.1 OPTIONAL — add `@rule BR-BILLER-023` and `@rule BR-BILLER-024` JSDoc citations on the summary-rows
      builder and the totals builder respectively. Verify with `pnpm br:check` that neither citation is an
      orphan. Optional by `openspec/config.yaml`'s own task rule; skipping it fails nothing.
- [ ] 9.2 Verify the whole diff is free of review provenance: no comment, test name or commit message
      mentions a review round, a finding number, a judge or this task list. Grep the added lines before the
      pull request.

## 10. Verification gates

- [ ] 10.1 SPEC CONFORMITY — run in FRESH context, NOT by the implementer, with a READ-ONLY verifier
      (Read/Grep/Glob plus Bash for scoped tests; it never edits). Walk EVERY requirement and scenario of
      `specs/backend-pdf-rendering/spec.md` and `specs/biller-invoice-document/spec.md` and classify each as
      implemented, partial or missing, citing evidence (file path, symbol, and the covering test). Checked
      boxes above are self-reported and are NOT evidence. Any partial or missing requirement goes back to
      implementation BEFORE 10.2 runs — completeness first, then defects.
- [ ] 10.2 SECURITY — run `/security-review` over the change's diff in FRESH context, NOT by the
      implementer. The gate fires because the diff introduces a NEW public endpoint and touches
      authorization wiring. Point the reviewer at design D4 first: the reuse of `biller.invoice.get`, what
      that makes reachable, and the IBAN masking that bounds it. Fix confirmed findings before 10.3.
- [ ] 10.3 FINAL — `judgment-day` for a Complex change: two blind judges, the orchestrator verifies EVERY
      severe finding against the code, fixes are applied, and one scoped re-judge follows. Judge test
      quality, not test presence: for each new test, would it FAIL if the logic it covers were broken?
      (Add `/code-review high` only if the session is running in Framework mode; this change is Solution
      mode, so it does not apply.)
- [ ] 10.4 Tick every acceptance criterion of T-99 with its evidence, and run `pnpm --filter aurora-back
      test` plus the Prettier and barrels lint over the diff, BEFORE opening the pull request to `main`.
