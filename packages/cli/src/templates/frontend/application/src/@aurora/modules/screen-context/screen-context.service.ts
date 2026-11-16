import { DestroyRef, inject, Service } from '@angular/core';
import type {
  ScreenContextContribution,
  ScreenContextSection,
  ScreenContextSnapshot,
} from './screen-context.types';

type Reader = () => unknown;

/**
 * Registry of what the open screen shows, published by its components in sections of a closed
 * vocabulary. Plain fields, no signals: nothing reacts to the context, it is read once per question.
 */
@Service()
export class ScreenContextService {
  private screenId: string | null = null;
  private readonly readers = new Map<ScreenContextSection, Reader>();

  /**
   * Must run in an injection context; withdrawn with the caller's `DestroyRef`. Throws, storing
   * nothing, when a section is already held or the screen id differs from the registered one:
   * sections are never merged.
   */
  contribute(screenId: string, contribution: ScreenContextContribution): void {
    const entries = Object.entries(contribution) as [ScreenContextSection, Reader][];
    if (this.readers.size > 0 && this.screenId !== screenId) {
      throw new Error(
        `Screen context: cannot contribute for screen "${screenId}" while "${this.screenId}" is registered`,
      );
    }
    for (const [section] of entries) {
      if (this.readers.has(section)) {
        throw new Error(
          `Screen context: section "${section}" of screen "${screenId}" is already contributed`,
        );
      }
    }
    if (entries.length === 0) return;

    this.screenId = screenId;
    for (const [section, reader] of entries) this.readers.set(section, reader);
    inject(DestroyRef).onDestroy(() => {
      for (const [section, reader] of entries) {
        if (this.readers.get(section) === reader) this.readers.delete(section);
      }
      if (this.readers.size === 0) this.screenId = null;
    });
  }

  /** `null` when nothing is contributed. Evaluates every reader now; omits sections that return `null`. */
  snapshot(): ScreenContextSnapshot | null {
    if (this.screenId === null) return null;
    const snapshot: Record<string, unknown> = { screenId: this.screenId };
    for (const [section, reader] of this.readers) {
      const value = reader();
      if (value !== null) snapshot[section] = value;
    }
    return snapshot as ScreenContextSnapshot;
  }
}
