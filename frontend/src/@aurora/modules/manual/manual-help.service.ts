import { Service, signal, type Signal } from '@angular/core';

/**
 * State of the contextual help panel. A screen opens it with the chapter id it got from
 * `ManualService.chapterForRoute`; `ManualHelpPanel` (mounted once in the admin layout) renders it.
 */
@Service()
export class ManualHelpService {
  private readonly _chapterId = signal<string | null>(null);

  /** Chapter currently shown by the panel; `null` while it is closed. */
  readonly chapterId: Signal<string | null> = this._chapterId.asReadonly();

  /** Opens the side panel on that chapter without leaving the current screen. */
  openHelp(chapterId: string): void {
    this._chapterId.set(chapterId);
  }

  close(): void {
    this._chapterId.set(null);
  }
}
