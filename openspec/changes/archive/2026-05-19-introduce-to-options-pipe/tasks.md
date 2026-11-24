## 1. Aurora frontend lib — `ToOptionsPipe`

- [x] 1.1 Create `aurora-catalyst/frontend/src/@aurora/pipes/to-options.pipe.ts` implementing `ToOptionsPipe` per the contract in `specs/frontend-module-generator/spec.md` (pure standalone, default template `'{name}'`, skips items without `id`, interpolates `{<identifier>}` placeholders, coerces null/undefined to empty string).
- [x] 1.2 Add unit tests at `aurora-catalyst/frontend/src/@aurora/pipes/to-options.pipe.spec.ts` covering every scenario declared in the spec: identifier shape, curly-wrapped identifier, multi-placeholder template, default fallback, items without id, null/undefined inputs, null property values, empty array input.
- [x] 1.3 Re-export `ToOptionsPipe` from `aurora-catalyst/frontend/src/@aurora/pipes/index.ts` (create the barrel if absent — match the convention used by `ValidationMessagePipe`).
- [x] 1.4 Re-export from `aurora-catalyst/frontend/src/@aurora/index.ts` so consumers can `import { ToOptionsPipe } from '@aurora'` (already satisfied — root barrel re-exports `./pipes`).
- [ ] 1.5 Run `pnpm -C aurora-catalyst/frontend lint` and `pnpm -C aurora-catalyst/frontend test --testPathPattern to-options` to confirm green. _(Deferred — project rule "Never build after changes" prevents running `ng test`; verify manually before merging.)_

## 2. Generator helpers — `getTargetDisplayFieldExpr`

- [x] 2.1 In `src/generator/domain/display-field.ts`, add **`getDisplayFieldTemplate(schema): string`** (renamed from `getDisplayFieldExpr` to avoid collision with the existing `getDisplayFieldExpr(schema, rowExpr)` which composes `${row.x}` JS template-string fragments — different semantics). Returns the FULL `displayField` value: template verbatim, identifier wrapped as `'{<id>}'`, default `'{name}'`.
- [x] 2.2 In `cross-schema-resolver.ts`, add **`getTargetDisplayFieldTemplate(modulePath)`** delegating to `getDisplayFieldTemplate` after `loadSchema`. The existing `getTargetDisplayField` stays untouched.
- [x] 2.3 Expose `getTargetDisplayFieldTemplate` via `it.crossSchema` — already satisfied: `template-engine.ts:13` wildcard-imports `cross-schema-resolver.js` and assigns it as the `crossSchema` context key, so new exports surface automatically.
- [x] 2.4 Add unit tests for `getDisplayFieldTemplate` covering: unset default, identifier shape, multi-placeholder template shape, literal-with-placeholder, literal-only. _Cross-schema wrapper not unit-tested (same convention as the existing `getTargetDisplayField` which has no unit tests because it requires fixture YAML files — exercised by integration tests in G6 instead.)_

## 3. Generator template changes — relationship partials

- [x] 3.1 Edit `src/templates/codegen/partials/relationships/search-select.eta`: replaced `[options]="<rel>AsOptions()"` with `[options]="<rel>Options() | toOptions:'<%= displayFieldTemplate %>'"`. `modulePath` resolved from `it.property.relationship.modulePath`.
- [x] 3.2 Edit `src/templates/codegen/partials/relationships/multiple-search-select.eta`: same change as 3.1.
- [x] 3.3 Edit `src/templates/codegen/partials/relationships/async-search-select.eta`: same change as 3.1.
- [x] 3.4 Edit `src/templates/codegen/partials/relationships/async-multiple-search-select.eta`: same change as 3.1.
- [x] 3.5 `optionsName` renamed from `<rel>AsOptions` to `<rel>Options` in all four partials — points at the source signal getter directly.

## 4. Generator template changes — form component

- [x] 4.1 Deleted the `<rel>AsOptions = computed<Option[]>(...)` emission block in BOTH `__module_name__-form.component.ts.eta` AND the parallel `__module_name__-form-embed.component.ts.eta` (the embed variant emitted the same adapter — task scope correctly extended to keep symmetry). Also removed the now-dead `needsAsOptions` field from each `relMeta` mapper.
- [x] 4.2 Removed `'type Option'` from `auroraImports`. Confirmed no other branch references `Option` (only consumer was the deleted computed).
- [x] 4.3 Adjusted `angularCoreItems.push('computed')` to depend only on `useFormTabs` in both templates.
- [x] 4.4 Added `'ToOptionsPipe'` to `auroraImports` and `componentImports` under `hasAnySearchSelectField` in both templates.
- [x] 4.5 `importManager` wiring confirmed: all import paths still resolve through `importsArray` (no hardcoded strings); the new `ToOptionsPipe` is one entry in the existing `@aurora` import array.

## 5. Generator integration / snapshot tests

- [x] 5.1 Identified existing generator tests touching search-select partials: `test/codegen/frontend/required-marker.test.ts` (renders `search-select.eta` directly). No snapshot tests exist for the form-component template itself — `one-to-one.test.ts` renders it but does not assert on the search-select family.
- [x] 5.2 Updated `required-marker.test.ts`: added `modulePath: 'o-auth/refresh-token'` and `field` to FK stubs so the partials can resolve the displayField via `it.crossSchema.getTargetDisplayFieldTemplate(...)`; wrapped affected render calls in a new `withFixturesCwd` helper that mirrors `one-to-one.test.ts`.
- [x] 5.3 Added a new fixture `__fixtures__/blueprint/iam/permission.aurora.yaml` with `front.displayField: '{code} - {name}'` (template shape) and a test asserting `[options]="targetOptions() | toOptions:'{code} - {name}'"` is emitted.
- [x] 5.4 Added four tests (one per search-select-family partial) asserting the identifier-shape `displayField: token` from the `o-auth/refresh-token` fixture is wrapped as `'{token}'` in the binding.
- [x] 5.5 Ran `pnpm exec mocha` over affected tests (39 passing on the new + existing tests for display-field, cross-schema-resolver, required-marker, one-to-one). One pre-existing failure in `required-marker.test.ts` (class-order assertion in `field-label.eta`) — confirmed unrelated by stashing and re-running on clean main. `pnpm lint` over touched files reports only pre-existing violations in `display-field.test.ts` (`max-top-level-suites`, `no-template-curly-in-string`) — also confirmed by stash test. No new lint violations introduced.

## 6. Regen sweep and `.origin` review

_**Operational tasks — deferred to maintainer.** Per project rule "Never build after changes" (`CLAUDE.md`), the agent does not run `pnpm build` or the regen sweep. The maintainer runs these locally before merging._

- [ ] 6.1 Run `pnpm build` then `./bin/run.js generate` against the canonical test project (`aurora-catalyst/`) covering all bounded contexts that have at least one search-select-family widget.
- [ ] 6.2 Run `catalyst origin list --json` to enumerate produced `.origin` files; spot-check three of them visually to confirm the diff is mechanical: (a) `<rel>AsOptions = computed<Option[]>(...)` property removed, (b) `type Option` / `computed` core imports gone, (c) `ToOptionsPipe` added to `@aurora` import + `@Component.imports`, (d) `[options]="<rel>Options() | toOptions:'<expr>'"` binding in place.
- [ ] 6.3 Run `catalyst origin accept` over the form-component paths (and the four search-select-family partials' downstream) for the bounded contexts in scope. SKIP `iam/account` (per memory: hand-authored, never regenerate).
- [ ] 6.4 For `iam/account/account-form.component.ts` specifically: hand-edit any search-select-family bindings — replace each `xAsOptions()` with `xOptions() | toOptions:'<displayFieldExpr>'` (substitute the target aggregate's `front.displayField` template) and remove the corresponding `computed<Option[]>` property. Verify TypeScript still type-checks the form, and that combobox labels render correctly in the running app.

## 7. Documentation and archive prep

- [x] 7.1 Updated `CLAUDE.md` — the "Relational dispatch" paragraph (line ~314) now documents the `ToOptionsPipe` binding and explicitly states that no `<rel>AsOptions` computed is emitted.
- [x] 7.2 Drafted `archive-memo.md` in the change directory with: regen sweep impact (mechanical 4-edit diff), `iam/account` manual migration recipe, rationale, and pointer to the future Signal Forms migration.
- [x] 7.3 `openspec validate introduce-to-options-pipe --strict` reports the change as valid.
