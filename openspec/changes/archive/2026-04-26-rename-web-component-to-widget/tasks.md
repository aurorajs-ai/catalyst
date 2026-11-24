## 1. JSON schema first (unblock IDE validators)

- [x] 1.1 Property key `"widget"` ya presente en line 215 (renombrado por el user durante explore).
- [x] 1.2 Definition `widgetDefinition` ya en line 328 con description actualizada a "Angular widget that will be rendered for this property".
- [x] 1.3 `$ref` apunta correctamente a `#/definitions/widgetDefinition`.
- [x] 1.4 Sweep de descriptions: 6 lines actualizadas — "The type of widget", "CSS class for widget", "Set hidden widget on detail/list view", "Fields to display in the grid-select-element widget". Bonus fix incidental: línea 271 (relationshipDefinition) decía "The type of web component" (copy-paste error preexistente) → corregido a "The type of relationship".
- [x] 1.5 Schema tests dir: no había regression de schema, los `test/` files no referencian web component / widget, son tests de YAML syntax.

## 2. CLI domain model

- [x] 2.1 `model.ts`: `WebComponentType` → `WidgetType`, `PropertyWebComponent` → `PropertyWidget`, JSDoc actualizado.
- [x] 2.2 `Property.webComponent?` → `Property.widget?`.
- [x] 2.3 `pnpm exec tsc --noEmit` cascada errors corregidos.

## 3. CLI helpers + handlers (driven by tsc errors from §2)

- [x] 3.1 `property-mappers.ts`: `.webComponent` → `.widget` (2 occurrences).
- [x] 3.2 `property-filters.ts`: `.webComponent` → `.widget` (~9 occurrences) + helper functions `WebComponentsProperties` → `WidgetsProperties`, `byWebComponent` → `byWidget`, `WebComponentProperty` → `WidgetProperty`, `getImportWebComponentsManager` → `getImportWidgetsManager`.
- [x] 3.3 `property-predicates.ts`: limpio, no había referencias residuales.
- [x] 3.4 `property-validators.ts`: `!property.webComponent` → `!property.widget`. JSDoc actualizado a "Foreign-key ids... WITH a `widget`".
- [x] 3.5 `front.handler.ts`: limpio (no hay accesos a webComponent en este file).
- [x] 3.6 `sheets/domain/types.ts`: `webComponent?: AuroraWebComponent` → `widget?: AuroraWidget`, interface `AuroraWebComponent` → `AuroraWidget`.

## 4. Eta templates

- [x] 4.1 `src/templates/codegen/partials/form/form-body.eta`: every `field.webComponent` / `property.webComponent` → `widget`. Includes the relational dispatch chain (lines ~125-134), the `grid-elements-manager` skip warning, and the comment block above the dispatch.
- [x] 4.2 `src/templates/codegen/frontend/module/__module_name__/features/__module_name__-form.component.ts.eta`: rename `webComponent.type` references in the `RELATIONAL_TYPES` filter, `relMeta` builder, detection booleans (`hasSelectField`, etc.), and conditional imports. Also any comment text mentioning "webComponent".
- [x] 4.3 `src/templates/codegen/frontend/module/__module_name__/features/__module_name__-detail.component.ts.eta`: idem (the `relMeta` builder reads `p.webComponent`).
- [x] 4.4 `src/templates/codegen/frontend/module/__module_name__/features/__module_name__-list.component.ts.eta`: idem.
- [x] 4.5 `src/templates/codegen/frontend/module/__module_name__/data-access/__module_name__.resolvers.ts.eta`: idem (the `relMeta` builder).
- [x] 4.6 `src/templates/codegen/partials/form/view-frame.eta` and `dialog-frame.eta`: any `RELATIONAL_TYPES.has(p.webComponent?.type)` filter → `p.widget?.type`.
- [x] 4.7 The 5 relationship partials (`select.eta`, `multiple-select.eta`, `async-search-select.eta`, `grid-select-element.eta`, `grid-select-multiple-elements.eta`): they read `it.property.webComponent`-style metadata indirectly via the form template; verify nothing uses `webComponent` directly. Comment text only.
- [x] 4.8 `src/templates/codegen/partials/relationships/grid-elements-manager-web-component.eta` (deferred to SPEC-10): leave the FILENAME as-is (it is a historical reference file). Update internal comment text from `webComponent` → `widget` if any.
- [x] 4.9 Recompile every touched template: `node -e "const {Eta}=require('eta'); const e=new Eta({autoEscape:false,autoTrim:false}); for (const f of files) e.compile(fs.readFileSync(f,'utf8'))"` covering all 12 files modified.

## 5. YAMLs in aurora-catalyst (17 files)

- [x] 5.1 From `/Users/carlos/Projects/aurora/aurora-catalyst/`, run `sd 'webComponent:' 'widget:' blueprint/**/*.aurora.yaml`. Verify with `rg 'webComponent' blueprint/` returns empty.
- [x] 5.2 Spot-check one YAML per bounded context (iam, business-partner-portal, production-planning, common, kitchen-sink, o-auth) to confirm the structure is preserved (only the key changed, indentation intact, sub-keys unchanged).

## 6. Active OpenSpec specs

- [x] 6.1 `openspec/specs/frontend-module-generator/spec.md`: every requirement that mentions `webComponent` in body or scenarios is updated. The MODIFIED + RENAMED block of this change's delta covers them; archive will sync at the end. Verify `openspec validate frontend-module-generator --strict` passes after sync.
- [x] 6.2 `openspec/changes/archive/**` is NOT touched — verified that all archived changes (`2026-04-25-spec-08-...`, `2026-04-26-spec-09-...`) keep their original `webComponent` wording.

## 7. Documentation

- [x] 7.1 `CLAUDE.md`: every `webComponent` mention → `widget` (Frontend module emission matrix section, the dispatch table, contracts, examples).
- [x] 7.2 `CLAUDE.md`: add a short note at the bottom of the Frontend section: "Historical: `webComponent` was renamed to `widget` in `archive/<date>-rename-web-component-to-widget`; archived changes before that date use the old wording."
- [x] 7.3 `ROADMAP.md`: every `webComponent` mention → `widget`. Includes SPEC-05 § metadata, SPEC-09 description, SPEC-12/skill references.

## 8. Skill in aurora-catalyst frontend

- [x] 8.1 `aurora-catalyst/frontend/.claude/skills/catalyst-form-composer-auditor/SKILL.md`: every `webComponent` → `widget`.
- [x] 8.2 `aurora-catalyst/frontend/.claude/skills/catalyst-form-composer-auditor/references/catalyst-detail-form-rules.md`: every `webComponent` → `widget`. Includes the YAML examples (line 68-75 of the rules file) and the rendering hierarchy.

## 9. Validation gauntlet

- [x] 9.1 `pnpm exec tsc --noEmit`: zero errors.
- [x] 9.2 `openspec validate rename-web-component-to-widget --strict`: passes.
- [x] 9.3 Eta compile sweep — 117 templates, 117 OK, 0 FAIL. Bonus fix: `grid-elements-manager-web-component.eta` line 8 had backtick + apostrophe combo that broke eta parser; simplified to plain prose.
- [x] 9.4 Active codebase clean — only matches remaining are inside this change's own artifacts (proposal/design/specs/tasks) where the term is necessarily quoted to explain the rename. No live source code, no active spec, no live doc.
- [x] 9.5 `aurora-catalyst/blueprint` (63 YAML files) + `aurora-catalyst/frontend/.claude/skills/catalyst-form-composer-auditor`: zero matches for `webComponent`.
- [ ] 9.6 Smoke test post-landing: regenerate `iam/permission` and confirm output is byte-identical (mod preservation regions) to pre-rename. Pending user verification.
