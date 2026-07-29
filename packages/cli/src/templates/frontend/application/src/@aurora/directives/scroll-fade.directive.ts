import {
  afterNextRender,
  Directive,
  ElementRef,
  inject,
  OnDestroy,
  Renderer2,
} from '@angular/core';
import { computeScrollFadeState } from '../lib/scroll-fade';

/**
 * auScrollFade — reusable horizontal scroll-fade directive for @aurora.
 *
 * Apply to any horizontally-scrollable container. The directive toggles two
 * CSS classes on the host element:
 *   - is-fade-start — present when there IS hidden content to the left.
 *   - is-fade-end   — present when there IS hidden content to the right.
 *
 * The actual visual fade is rendered with mask-image: linear-gradient(...)
 * keyed off those classes (no extra DOM nodes — CDK drag-preview is never
 * occluded because it lives on body, outside this element).
 *
 * The directive recomputes the fade state on:
 *   1. Scroll events on the host (user scrolling).
 *   2. A ResizeObserver on the host — fires on container box changes (viewport
 *      resize, sidebar collapse).
 *   3. A MutationObserver on the host subtree — fires when items are added,
 *      removed, or reordered. This is necessary because a child-only change
 *      grows/shrinks scrollWidth WITHOUT changing the host's own box, so the
 *      ResizeObserver alone would leave a stale fade. It also covers the
 *      "scrollWidth settles late" case (async icons/fonts) since those mutate
 *      the subtree.
 *
 * The app is zoneless (no zone.js), so no NgZone plumbing is needed — the
 * observer/listener callbacks run directly and class mutations go through
 * Renderer2 for SSR safety.
 *
 * Usage example (HTML):
 *   ul.flex.overflow-x-auto[auScrollFade]
 *
 * Usage example (CSS):
 *   .my-scroller { mask-image: linear-gradient(to right, transparent, black 3rem, black calc(100% - 3rem), transparent); }
 *   .my-scroller:not(.is-fade-start) { mask-image: linear-gradient(to right, black, black calc(100% - 3rem), transparent); }
 *   .my-scroller:not(.is-fade-end)   { mask-image: linear-gradient(to right, transparent, black 3rem, black); }
 *   .my-scroller:not(.is-fade-start):not(.is-fade-end) { mask-image: none; }
 *
 * See hub-launchpad.component.ts and styles.css (.hub-favorites-dock) for a
 * complete real-world implementation.
 */
@Directive({
  selector: '[auScrollFade]',
})
export class AuScrollFadeDirective implements OnDestroy {
  private readonly el = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly renderer = inject(Renderer2);

  private resizeObserver: ResizeObserver | null = null;
  private mutationObserver: MutationObserver | null = null;
  private scrollListener: (() => void) | null = null;

  /** Pending coalesced-update frame id; `null` when no update is scheduled. */
  private rafId: number | null = null;

  constructor() {
    afterNextRender(() => {
      this.attachScrollListener();
      this.attachResizeObserver();
      this.attachMutationObserver();
      this.update();
    });
  }

  ngOnDestroy(): void {
    this.scrollListener?.();
    this.scrollListener = null;
    this.resizeObserver?.disconnect();
    this.resizeObserver = null;
    this.mutationObserver?.disconnect();
    this.mutationObserver = null;
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  /**
   * Coalesces multiple observer callbacks into a single `update()` per animation frame. The
   * ResizeObserver and the subtree MutationObserver can each fire several times in the same frame
   * on first paint (async icons/fonts, reflow), and `update()` forces a layout read each time. The
   * rAF debounce collapses that burst into one read; the guard skips double-scheduling. Stays
   * zoneless — `requestAnimationFrame` runs the callback directly, no NgZone involved.
   */
  private scheduleUpdate(): void {
    if (this.rafId !== null) {
      return;
    }
    this.rafId = requestAnimationFrame(() => {
      this.rafId = null;
      this.update();
    });
  }

  private update(): void {
    const host = this.el.nativeElement;
    const state = computeScrollFadeState({
      scrollLeft: host.scrollLeft,
      scrollWidth: host.scrollWidth,
      clientWidth: host.clientWidth,
    });

    this.toggleClass('is-fade-start', !state.atStart);
    this.toggleClass('is-fade-end', !state.atEnd);
  }

  private toggleClass(cls: string, add: boolean): void {
    if (add) {
      this.renderer.addClass(this.el.nativeElement, cls);
    } else {
      this.renderer.removeClass(this.el.nativeElement, cls);
    }
  }

  private attachScrollListener(): void {
    const host = this.el.nativeElement;
    this.scrollListener = this.renderer.listen(host, 'scroll', () => this.update());
  }

  private attachResizeObserver(): void {
    if (typeof ResizeObserver === 'undefined') {
      return;
    }

    this.resizeObserver = new ResizeObserver(() => this.scheduleUpdate());
    this.resizeObserver.observe(this.el.nativeElement);
  }

  private attachMutationObserver(): void {
    if (typeof MutationObserver === 'undefined') {
      return;
    }

    // Watch direct children (add/remove/reorder) and deep subtree (async icons,
    // late-loading fonts) — both change scrollWidth without resizing the host box.
    this.mutationObserver = new MutationObserver(() => this.scheduleUpdate());
    this.mutationObserver.observe(this.el.nativeElement, {
      childList: true,
      subtree: true,
    });
  }
}
