/**
 * Helper that maps a `front.dialogWidth` named token to the Tailwind
 * classes emitted on `<hlm-dialog-content>` in the create/edit dialog frame.
 *
 * Every emitted width class has the shape `w-[min(<vw>,<cap>)]` — a
 * **definite**, viewport-bounded `width`. `<vw>` keeps the dialog inside the
 * viewport on small screens; `<cap>` is a fixed upper bound. Because both
 * operands are viewport- or absolute-defined (never `auto`, never
 * content-derived), the resulting width can never become content-driven
 * again — the property that caused the dialog to visibly resize ("dance")
 * as form contents changed before this helper existed.
 *
 * `sm:max-w-none` is REQUIRED alongside the width class — this was a real
 * defect found via live browser verification, not a stylistic choice.
 * Spartan's `HlmDialogContent` (consuming monorepo's `libs/ui/dialog`) host
 * carries a BASE class `sm:max-w-md` (`max-width: 28rem` = 448px). `width`
 * and `max-width` are DIFFERENT CSS properties, so a `w-[min(...)]` utility
 * alone does not override that cap — `twMerge` only drops `sm:max-w-md` when
 * a LATER `sm:max-w-*` utility is present in the merged class list. Without
 * `sm:max-w-none`, every token except `sm` (which happens to equal 448px)
 * silently renders clipped at 448px regardless of the `width` applied.
 * Confirmed live at viewport 1920px: with `sm:max-w-none` present, twMerge
 * drops `sm:max-w-md`, `computedMaxWidth` becomes `none`, and
 * `computedWidth` matches the intended token (e.g. 672px for `md`), stable
 * across content changes.
 *
 * The class map lives in `DIALOG_WIDTH` (`src/generator/domain/config.ts`),
 * mirroring `DETAIL_MODE`. This function is the only place that resolves a
 * token to classes; the `.eta` template never carries the class strings.
 *
 * Used by `dialog-frame.eta` via
 * `it.filters.getDialogWidthClass(it.schema.front?.dialogWidth)`.
 */

import type { DialogWidth } from './model.ts';

import { DIALOG_WIDTH } from './config.ts';

/** Neutralizes Spartan `HlmDialogContent`'s base `sm:max-w-md` host cap. Constant across every token. */
const NEUTRALIZE_HOST_MAX_WIDTH = 'sm:max-w-none';

/**
 * Resolve the Tailwind width class + host-cap neutralizer for a
 * `dialogWidth` token.
 *
 * An `undefined`/unset token resolves to the `md` class — the same default
 * the schema loader applies via `addDefaults`, so callers that bypass the
 * loader (e.g. direct template renders in tests) still get the correct
 * fallback. `sm:max-w-none` is always appended, for every token including
 * `sm` — omitting it for any token would leave that token's width exposed
 * to the same silent-clip defect this helper exists to prevent.
 */
export function getDialogWidthClass(token?: DialogWidth): string {
  return `${getWidthClass(token)} ${NEUTRALIZE_HOST_MAX_WIDTH}`;
}

function getWidthClass(token?: DialogWidth): string {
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
