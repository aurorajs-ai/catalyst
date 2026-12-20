/**
 * Two generator domain helpers for the `add-custom-field-layout` change
 * (design.md D2 and D5) — the SINGLE source of truth for a `hasCustomFields`
 * view-mode form's runtime tab decision and its detail-card width, each read
 * by more than one template so they cannot drift apart (the same reason
 * `getDialogWidthClass`/`getEmittedFormFields` exist as one function each).
 */

import type { DetailMode, ModuleDefinitionSchema } from './model.ts';

import { DETAIL_MODE } from './config.ts';

/**
 * Whether a `hasCustomFields` form renders group-tabs at runtime (design D2).
 * Group-tabs exist only in the standalone view-mode form:
 * `hasCustomFields && detailMode !== 'dialog' && !embed`. Dialog mode already
 * ignores YAML tabs (SPEC-12); the owner applied the same rule to group-tabs.
 * The form-embed always renders inside a dialog (the parent's grid manager),
 * so it follows the same rule even when the child module's OWN `detailMode`
 * is `'view'` — pass `{ embed: true }` from the form-embed template.
 *
 * Read by three templates (the form component TS, `form-body.eta`,
 * `view-frame.eta`), re-exported through `property-filters.ts` like
 * `getDialogWidthClass`, so the three cannot disagree.
 */
export function hasCustomFieldGroupTabs(
  schema: Pick<ModuleDefinitionSchema, 'hasCustomFields'> & {
    front?: { detailMode?: DetailMode };
  },
  options?: { embed?: boolean },
): boolean {
  if (!schema.hasCustomFields) return false;
  if (options?.embed) return false;
  return schema.front?.detailMode !== DETAIL_MODE.DIALOG;
}

/**
 * The view-mode detail card's max-width class, by visible static field count
 * (design D5). Same three-tier rule `view-frame.eta` applied inline before
 * this change: ≤5 fields → `max-w-lg`, ≤10 → `max-w-3xl`, more → no width
 * class. Moved here so both `view-frame.eta` (the flat, no-group-tab card)
 * and the form template (the `main`/flat card it now owns per D3) apply the
 * exact same rule instead of each re-deriving it.
 */
export function getViewCardWidthClass(fieldCount: number): string {
  if (fieldCount <= 5) return 'max-w-lg';
  if (fieldCount <= 10) return 'max-w-3xl';
  return '';
}
