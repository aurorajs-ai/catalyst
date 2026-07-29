/**
 * Single source of truth for the HTML id that pairs a generated `<form>`
 * with its shell Save button.
 *
 * The generated shells (view-frame, view-frame-tabbed, dialog-frame) render
 * the Save button OUTSIDE the `<form>` element (page toolbar / dialog
 * footer). Enter-to-submit therefore relies on the HTML `form` attribute:
 * `form-body.eta` stamps `id="<formHtmlId>"` on the `<form>` and every frame
 * partial stamps `form="<formHtmlId>"` on its `type="submit"` Save button.
 * If the two literals ever diverge the button silently goes dead (no compile
 * or template error), so BOTH sides must resolve the id through this helper
 * — reachable from templates as `it.filters.getFormHtmlId(...)`.
 *
 * The `embed` variant suffixes `-embed` so a module's standalone form and
 * its form-embed can never collide on the same page (the dialog frame can
 * render either branch).
 */
import { toKebabCase } from '../utils/string-utils.js';

export function getFormHtmlId(moduleName: string, options?: { embed?: boolean }): string {
  return `${toKebabCase(moduleName)}-form${options?.embed ? '-embed' : ''}`;
}
