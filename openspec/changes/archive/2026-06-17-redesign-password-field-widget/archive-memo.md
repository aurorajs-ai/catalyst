# Archive Memo — Redesign password field widget

**Change:** redesign-password-field-widget  
**Archived:** 2026-06-17  
**Status:** Implementation complete and verified.

## Summary

This change introduced a shared `<aurora-password-input>` component for password fields in generated forms, replacing bare `<input type="password">` markup. The component encapsulates password visibility toggle (eye icon) and password generation capabilities. The component is built in the frontend repo (`aurora-catalyst`); the CLI emits references to it in template forms.

## Transient Notes

### Global i18n Keys — Manual Seeding Required

The three password chrome accessibility labels (`ShowPassword`, `HidePassword`, `GeneratePassword`) were seeded **manually** into the frontend repo's global i18n files:
- `public/i18n/en.json`
- `public/i18n/es.json`

This was done as **task 4.1 (decision 4.2)** — the CLI's i18n seeding handler (`generateFrontTranslations`) only seeds per-BC JSON files. The global root i18n is a different call site, and extending the handler was deferred as out-of-scope.

**Action required for fresh scaffolds:** Any new Aurora project scaffolded fresh (not inheriting from an existing project) will need these 3 global keys added manually to their `public/i18n/` JSON files, or via a one-time migration script in the frontend setup. The keys are:

| Key | en.json | es.json |
|-----|---------|---------|
| `ShowPassword` | `"Show password"` | `"Mostrar contraseña"` |
| `HidePassword` | `"Hide password"` | `"Ocultar contraseña"` |
| `GeneratePassword` | `"Generate password"` | `"Generar contraseña"` |

### Module Regeneration — `.origin` Reconciliation

Modules with a `type: password` field will regenerate after this change to emit:
- `<aurora-password-input>` component wrapping the password input, replacing the bare `<input hlmInput>`
- A sibling `<au-hlm-password-strength>` meter in its own grid cell

When regenerating an existing module with password fields, the `.origin` flow will detect changes. Reconcile them via:
```bash
catalyst origin diff [<module-path>]
catalyst origin accept [<module-path>]
```

The `<mod>-form.component.ts` file will show the new template structure. If you have custom edits in the form body, apply them on top of the accepted template using the interactive `catalyst origin review` walk-through.

### Account Form — Hand-Authored File

The `account-form.component.ts` (an `excludedFiles` file in `aurora-catalyst/frontend`) was migrated manually and does **NOT** regenerate. The manual migration replaced the inline password input + button pair with `<aurora-password-input>` and is already committed to the frontend repo.

## Specification

All password-related requirements were added to the main capability spec: `openspec/specs/frontend-module-generator/spec.md`.

See sections:
- "Password field emits the shared `<aurora-password-input>` component"
- "Form-component template gates the password component import with `hasPasswordField`"
- "Codegen emits an optional password-strength meter as a sibling element"
- "Shared `<aurora-password-input>` component contract"
- "Global i18n chrome keys for password actions"
- "Account form migrated to consume `<aurora-password-input>`"

## Incomplete Tasks

Two tasks were marked incomplete at archive time (by design):

1. **Task 4.3** — "Test of i18n seeding handler" — Deferred because the handler extension (task 4.2) was not implemented. If the handler is extended in the future to seed global i18n keys, this test should be revisited.

2. **Task 6.6** — "Reconcile `.origin` files from module regenerations" — Marked N/A at archive because the change used a test fixture module (not a real generated module). Real `.origin` reconciliation will occur when projects regenerate their password-field modules post-deployment.

## Related Artifacts

- **Frontend component:** `aurora-catalyst/src/@aurora/components/password-input/` (built in parallel, committed separately)
- **CLI template:** `aurora-catalyst-cli/src/templates/codegen/partials/fields/password-field.eta` (updated to emit the component)
- **Form component template:** `aurora-catalyst-cli/src/templates/codegen/frontend/module/__module_name__/features/__module_name__-form.component.ts.eta` (added `hasPasswordField` gate)
