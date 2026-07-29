# Tasks: form-model-linked-signal

Quality tier: **Medium**. TDD is ACTIVE. Test target = the generator `.eta`
templates via the existing Mocha + Chai render tests under
`test/codegen/frontend/*` — NOT the generated `@aurora-catalyst-generated`
output. Test runner (scoped, no build needed — render tests load templates from
`src/`):
`pnpm exec mocha --forbid-only "test/codegen/frontend/one-to-one.test.ts" "test/codegen/frontend/scalar-array-options-input.test.ts"`.

## 1. Red tests (template render, `test/codegen/frontend/*`) — TDD ACTIVO

Write the FAILING test first, see it fail, THEN edit the template. Do NOT edit
the templates before a red test.

- [x] 1.1 Test EN ROJO `one-to-one.test.ts`: update `captureSignalForm()` — the
  regex `/model = signal<([\s\S]*?)\n {2}\}\);/` must become
  `/model = linkedSignal<([\s\S]*?)\n {2}\}\);?/` (the `linkedSignal<` form;
  the declaration now closes on `});` after the computation arrow). Confirm the
  three existing one-to-one form-group assertions (`refreshToken` absent,
  `accessTokenId` present) still resolve against the captured `linkedSignal`
  type block. RED until the template emits `linkedSignal<`.
- [x] 1.2 Test EN ROJO (new assertions, primary form fixture e.g.
  `o-auth/access-token` or `o-auth/refresh-token`): the rendered form contains
  NO `effect(` and NO `constructor()`. RED until the constructor + effect are
  removed.
- [x] 1.3 Test EN ROJO `scalar-array-options-input.test.ts` test (c) — both the
  `*-form` and `*-form-embed` cases: the projection assertion changes from
  `(init.scopeOptions ?? []).flatMap((v) => (v != null ? [v] : []))` to
  `(init?.scopeOptions ?? []).flatMap((v) => (v != null ? [v] : []))` (null-safe
  source read). RED until the template emits `init?.`.
- [x] 1.4 Test EN ROJO (imports gate): a NON-tabs form fixture's `@angular/core`
  import contains `linkedSignal` and contains NEITHER `effect` NOR `signal`. RED
  until the import array is updated.
- [x] 1.5 Test EN ROJO (imports gate, tabs): a tabs form fixture's
  `@angular/core` import contains `linkedSignal`, `computed`, and `signal` (the
  latter for `activeTab`), and does NOT contain `effect`. Use an existing
  tabs-bearing fixture if one is available; otherwise extend a fixture with a
  tab group. RED until `signal` is conditionalized to tabs mode.

## 2. Green (templates) — eta-templating whitespace discipline

- [x] 2.1 EDIT `__module_name__-form.component.ts.eta`: replace the
  `protected readonly model = signal<{...}>({ ...defaults })` block (lines
  ~338-346) with `protected readonly model = linkedSignal<{...}>(() => { const
  init = this.initial(); return { ...projections }; });`. The type-lines loop is
  reused verbatim; the projection-lines loop is the SAME `emittedFields`
  dispatch as the old `model.set({...})` body (scalar / scalar-array / m2m), but
  every source read becomes `init?.<field>` (scalar `init?.<name> ?? <default>`,
  scalar-array `(init?.<name> ?? []).flatMap(...)`, m2m `(init?.<plural> ?? []).
  flatMap((item) => (item?.id ? [item.id] : []))`). Tests 1.1, 1.3 green for the
  primary case.
- [x] 2.2 EDIT `__module_name__-form.component.ts.eta`: REMOVE the
  `constructor() { effect(() => { ... }) }` block (lines ~371-392) entirely.
  Verify no stray blank line remains where it was (eta `<% -%>` / `<%_ _%>`
  trim). Test 1.2 green.
- [x] 2.3 EDIT `__module_name__-form.component.ts.eta` core-import array (line
  ~157): `const angularCoreItems = ['Component', 'input', 'linkedSignal',
  'output'];` then `if (useFormTabs) angularCoreItems.push('computed',
  'signal');`. Tests 1.4, 1.5 green for the primary template.
- [x] 2.4 EDIT `__module_name__-form-embed.component.ts.eta`: apply the SAME
  three edits (2.1 model → `linkedSignal` with `init?.` source; 2.2 remove
  constructor; 2.3 import array at line ~168). The embed has NO m2m branch
  (`allowManyToManyRelationShip: false`) — only scalar and scalar-array
  projections. Tests 1.1-1.5 green for the embed case.

## 3. Verify suite + import correctness

- [x] 3.1 Full `pnpm test` green (includes lint via `posttest`). Zero
  regressions in the other codegen suites (one-to-one BelongsTo/HasOne,
  scalar-array a/b/b2/b3, required-marker, register-front-navigation, m2m
  widgets). The `flatMap` projection bodies are unchanged, so scalar-array
  tests (a)/(b)/(b2)/(b3) stay green; only (c) changed.
- [x] 3.2 Confirm the import gate across both templates: render a non-tabs and a
  tabs fixture for BOTH `*-form` and `*-form-embed` and assert the
  `@angular/core` import is exactly right (no dead `effect`/`signal`,
  `linkedSignal` present, `signal` present iff tabs).

## 4. Spec sync

- [x] 4.1 Apply the delta `specs/frontend-module-generator/spec.md` onto the
  live `openspec/specs/frontend-module-generator/spec.md`: the two MODIFIED
  requirements — "Form effect projects m2m read shape to FormControl write shape
  on edit" (~line 1447, currently references the obsolete `signalForm.reset(init)`
  and `effect(...)`) and "Form component receives one `<rel>Options` input per
  relational property" (~line 468/472, currently references "the constructor
  `effect`"). Both re-derive against the `linkedSignal` computation. Keep the
  live requirement TITLES verbatim so the MODIFIED matcher replaces the right
  requirements.

## 5. Regenerate consuming repo forms + reconcile (.origin)

- [ ] 5.1 NOTE: regenerating the consuming repo (`aurora-catalyst/frontend`)
  resolves templates from `dist/templates/`, so it needs a `pnpm build` first.
  Per the repo rule "Never build after changes", the build/regen is the APPLY
  agent's decision — do NOT assume it. If proceeding: `pnpm build`, then
  `catalyst generate` the ~14 modules with forms.
- [ ] 5.2 Reconcile each `.origin`: `catalyst origin diff` to confirm the diff is
  the mechanical model-declaration swap + constructor removal + two import
  symbols only, then `catalyst origin accept` per file. Run
  `npm run format -- <changed files>` (prettier) on the regenerated forms.
- [ ] 5.3 Modules with custom form BODIES (preservation regions in the template
  body) are unaffected — the change does not touch `form-body.eta` or any field
  partial. Spot-check one such module's `.origin` to confirm the body is
  untouched and only the model/constructor/imports changed.

## 6. Verification gate

- [ ] 6.1 `/code-review` (Medium tier) in FRESH context over the diff. Judge
  TEST QUALITY: each new/changed assertion must FAIL if the template reverted to
  `signal + constructor + effect` — specifically the `linkedSignal<` capture
  (1.1), the no-`effect(`/no-`constructor()` guard (1.2), the `init?.` source
  (1.3), and the import gates (1.4/1.5). Fix confirmed findings.
- [ ] 6.2 Security gate: NOT triggered — the change touches form model hydration
  only, no auth/secrets/endpoints/uploads/raw-queries surface. Skip
  `/security-review`.
- [ ] 6.3 Prepare `archive-memo.md` (repo convention): consumer regen effect —
  the next regen of any module with a form rewrites the model declaration
  (`signal` → `linkedSignal`) and removes the constructor; two `@angular/core`
  import symbols change (`effect` removed, `signal` conditional on tabs,
  `linkedSignal` added). Routes, shells, field bindings, and custom bodies are
  unchanged. Note the un-archived `migrate-codegen-to-signal-forms` stub is left
  as-is (disposition deferred to the user — see `design.md`).
