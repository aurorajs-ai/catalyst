/**
 * Helper that maps a `front.dialogWidth` named token to the Tailwind
 * arbitrary-value width class emitted on `<hlm-dialog-content>` in the
 * create/edit dialog frame.
 *
 * Every emitted class has the shape `w-[min(<vw>,<cap>)]` — a **definite**,
 * viewport-bounded width. `<vw>` keeps the dialog inside the viewport on
 * small screens; `<cap>` is a fixed upper bound. Because both operands are
 * viewport- or absolute-defined (never `auto`, never content-derived), the
 * resulting width can never become content-driven again — the property that
 * caused the dialog to visibly resize ("dance") as form contents changed
 * before this helper existed.
 *
 * The class map lives in `DIALOG_WIDTH` (`src/generator/domain/config.ts`),
 * mirroring `DETAIL_MODE`. This function is the only place that resolves a
 * token to a class; the `.eta` template never carries the class strings.
 *
 * Used by `dialog-frame.eta` via
 * `it.filters.getDialogWidthClass(it.schema.front?.dialogWidth)`.
 */

import type { DialogWidth } from './model.js';

import { DIALOG_WIDTH } from './config.js';

/**
 * Resolve the Tailwind width class for a `dialogWidth` token.
 *
 * An `undefined`/unset token resolves to the `md` class — the same default
 * the schema loader applies via `addDefaults`, so callers that bypass the
 * loader (e.g. direct template renders in tests) still get the correct
 * fallback.
 */
export function getDialogWidthClass(token?: DialogWidth): string {
  switch (token) {
    case 'full': {
      return DIALOG_WIDTH.FULL;
    }

    case 'lg': {
      return DIALOG_WIDTH.LG;
    }

    case 'sm': {
      return DIALOG_WIDTH.SM;
    }

    case 'xl': {
      return DIALOG_WIDTH.XL;
    }

    default: {
      // Covers 'md' and undefined/unset — both resolve to the same default class.
      return DIALOG_WIDTH.MD;
    }
  }
}
