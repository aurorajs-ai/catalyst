/**
 * `getDialogWidthClass` must ALSO emit `sm:max-w-none`, not just the
 * `w-[min(...)]` width class.
 *
 * Root cause (confirmed live in the browser, viewport 1920px): Spartan's
 * `HlmDialogContent` (consuming monorepo's `libs/ui/dialog`) carries a BASE
 * host class `sm:max-w-md` (`max-width: 28rem` = 448px). The old template
 * literal `sm:max-w-2xl` happened to twMerge-override that `max-width` cap
 * (same CSS property, same breakpoint namespace). `w-[min(92vw,Nrem)]` sets
 * `width`, a DIFFERENT property — it does not touch `max-width`, so the host's
 * `sm:max-w-md` cap still applies and silently clips every token except `sm`
 * (which happens to equal 448px) to 448px. Appending `sm:max-w-none` makes
 * twMerge drop the host's `sm:max-w-md`, so the `width` takes effect
 * unclipped. Verified live: with `sm:max-w-none` in the class list,
 * `computedMaxWidth` becomes `none` and `computedWidth` matches the intended
 * token (e.g. 672px for `md`), stable across content changes.
 */

import { expect } from 'chai';

import { getDialogWidthClass } from '../../../src/generator/domain/dialog-width.js';

describe('getDialogWidthClass', () => {
  it('sm → w-[min(92vw,28rem)] sm:max-w-none', () => {
    expect(getDialogWidthClass('sm')).to.equal(
      'w-[min(92vw,28rem)] sm:max-w-none',
    );
  });

  it('md → w-[min(92vw,42rem)] sm:max-w-none', () => {
    expect(getDialogWidthClass('md')).to.equal(
      'w-[min(92vw,42rem)] sm:max-w-none',
    );
  });

  it('lg → w-[min(92vw,56rem)] sm:max-w-none', () => {
    expect(getDialogWidthClass('lg')).to.equal(
      'w-[min(92vw,56rem)] sm:max-w-none',
    );
  });

  it('xl → w-[min(92vw,72rem)] sm:max-w-none', () => {
    expect(getDialogWidthClass('xl')).to.equal(
      'w-[min(92vw,72rem)] sm:max-w-none',
    );
  });

  it('full → w-[min(95vw,90rem)] sm:max-w-none (ultrawide-capped, not a bare w-[95vw])', () => {
    expect(getDialogWidthClass('full')).to.equal(
      'w-[min(95vw,90rem)] sm:max-w-none',
    );
  });

  it('undefined (unset) defaults to the md class + sm:max-w-none', () => {
    expect(getDialogWidthClass()).to.equal(
      'w-[min(92vw,42rem)] sm:max-w-none',
    );
  });

  it('every token neutralizes the Spartan host cap (sm:max-w-none present, never a bare width)', () => {
    for (const token of ['sm', 'md', 'lg', 'xl', 'full'] as const) {
      expect(getDialogWidthClass(token)).to.match(/ sm:max-w-none$/);
    }
  });
});
