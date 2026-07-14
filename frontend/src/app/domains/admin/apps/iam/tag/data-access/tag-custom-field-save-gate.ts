// #region customizations — custom-field capture form orchestration (fixes for code-review
// findings #3/#4/#8)
/**
 * Pure decision helpers extracted from `TagListComponent`'s save orchestration so the
 * save-button decoupling (#3), catalog-load race (#4), and submission gating (#8) fixes are
 * unit-testable without an Angular TestBed / Apollo harness.
 */

export interface SaveButtonGateInput {
  readonly mode: 'new' | 'edit';
  readonly entityInvalid: boolean;
  readonly entityDirty: boolean;
  readonly customFieldsValid: boolean;
  readonly customFieldsDirty: boolean;
  readonly customFieldCatalogLoading: boolean;
  readonly saving: boolean;
}

/**
 * Whether the dialog's "Save"/"Create" button should be DISABLED.
 *
 * Contract (#3, user decision) — the two modes treat custom-field validity ASYMMETRICALLY:
 *
 *  - **CREATE (`mode: 'new'`)** — a brand-new tag MUST NOT be created with a `required` custom
 *    field left empty, so the button is disabled until `customFieldsValid` (on top of the entity's
 *    own validity). This is the only place `customFieldsValid` may gate the button.
 *  - **EDIT (`mode: 'edit'`)** — the ENTITY's own validity/dirty state gates saving the Tag;
 *    `customFieldsValid` is deliberately IGNORED, or a legacy Tag with a `required` custom field
 *    added AFTER it was created (its stored value now invalid/absent) would become permanently
 *    un-editable — even a plain rename. The value-submission itself is gated separately downstream
 *    (`resolveCustomFieldSubmission` → `'blocked'` + warning), never by blocking the entity save.
 *
 * `customFieldCatalogLoading` gates BOTH modes: the catalog starts empty and loads asynchronously,
 * so a dialog opened and saved before it resolves would read `customFieldsValid` as trivially true
 * (zero definitions rendered, zero `required` violations possible), silently skipping `required`
 * custom fields that simply had not loaded yet.
 */
export function isSaveDisabled(input: SaveButtonGateInput): boolean {
  if (input.saving) return true;
  if (input.customFieldCatalogLoading) return true;
  if (input.entityInvalid) return true;
  if (!input.entityDirty && !input.customFieldsDirty) return true;
  // CREATE only: block until required custom fields are filled (EDIT never blocks on this).
  if (input.mode === 'new' && !input.customFieldsValid) return true;
  return false;
}

export interface CustomFieldSubmissionGateInput {
  readonly hasGroups: boolean;
  readonly valid: boolean;
}

export type CustomFieldSubmissionDecision = 'skip' | 'blocked' | 'submit';

/**
 * Whether — and how — to handle the custom-field values submission mutation, evaluated AFTER the
 * Tag entity itself has already been saved successfully.
 *
 *  - `'skip'`    — the entity has NO associated custom-field groups (`hasGroups` false). Fix for
 *                  code-review finding #8: `<au-custom-field-capture-form>` always renders (even
 *                  for entities with zero groups), so its viewChild ref always exists — gating the
 *                  submission on the ref's mere presence fired an empty-payload mutation
 *                  (`{tagId, values: []}`) on EVERY save, for every Tag.
 *  - `'blocked'` — the entity HAS groups but the captured values are invalid. Fix for code-review
 *                  finding #3's non-atomic follow-up: the Tag was already saved by the time this
 *                  is evaluated — do NOT retroactively undo that. Skip ONLY the values mutation
 *                  and let the caller surface a warning instead of the generic success toast.
 *  - `'submit'`  — the entity has groups and the captured values are valid: submit them.
 */
export function resolveCustomFieldSubmission(
  input: CustomFieldSubmissionGateInput,
): CustomFieldSubmissionDecision {
  if (!input.hasGroups) return 'skip';
  if (!input.valid) return 'blocked';
  return 'submit';
}
// #endregion
