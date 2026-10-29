import { Service, signal, type Signal } from '@angular/core';

/**
 * State of the contextual help panel; `ManualHelpPanel` (mounted once in the admin layout) renders
 * it. A screen opens it on a chapter with the id it got from `ManualService.chapterForRoute`; the
 * global help action opens it with no chapter, for searching.
 */
@Service()
export class ManualHelpService {
  private readonly _isOpen = signal(false);
  private readonly _chapterId = signal<string | null>(null);

  /** Whether the panel is open, with or without a chapter. */
  readonly isOpen: Signal<boolean> = this._isOpen.asReadonly();

  /** Chapter shown by the panel; `null` when it is closed or opened for a search only. */
  readonly chapterId: Signal<string | null> = this._chapterId.asReadonly();

  /** Opens the side panel on that chapter without leaving the current screen. */
  openHelp(chapterId: string): void {
    this._chapterId.set(chapterId);
    this._isOpen.set(true);
  }

  /** Opens the side panel with no chapter, ready to search. */
  openSearch(): void {
    this._chapterId.set(null);
    this._isOpen.set(true);
  }

  close(): void {
    this._isOpen.set(false);
    this._chapterId.set(null);
  }
}
