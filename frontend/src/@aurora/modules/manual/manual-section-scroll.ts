import { afterNextRender, effect, inject, Injector, signal, type Signal } from '@angular/core';
import type { ManualLocation } from './manual-help.service';

export interface SectionScroll {
  /** Target waiting for its chapter to render; `null` when there is none. */
  readonly pending: Signal<ManualLocation | null>;
  /** Sets the target; a location without a section clears any previous one. */
  scrollTo(location: ManualLocation): void;
}

/**
 * Brings the section of a location into view once ITS chapter has rendered. The chapter id travels
 * with the target because opening a chapter is async (a router navigation, a query): until it
 * lands, the rendered chapter is still the previous one and the section does not exist yet. The
 * element is found by id (the section id is the DOM id), and `scrollIntoView` scrolls the nearest
 * scrollable ancestor: the panel's own container, or the document on the `/manual` page.
 * Call it in an injection context.
 *
 * @param renderedChapterId Id of the chapter currently rendered, `null` while none is.
 */
export function injectSectionScroll(renderedChapterId: () => string | null): SectionScroll {
  const injector = inject(Injector);
  const pending = signal<ManualLocation | null>(null);

  effect(() => {
    const target = pending();
    if (!target?.sectionId || renderedChapterId() !== target.chapterId) return;

    afterNextRender(
      () => {
        document.getElementById(target.sectionId!)?.scrollIntoView({ behavior: 'smooth' });
        // A newer target may have replaced this one while the render was pending.
        if (pending() === target) pending.set(null);
      },
      { injector },
    );
  });

  return {
    pending: pending.asReadonly(),
    scrollTo: (location) => pending.set(location.sectionId ? location : null),
  };
}
