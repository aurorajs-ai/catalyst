import { Service, signal } from '@angular/core';
import { forkJoin, of, type Observable } from 'rxjs';
import { catchError, tap } from 'rxjs/operators';

export const UPLOAD_STATUS = {
  PENDING: 'pending',
  UPLOADING: 'uploading',
  COMPLETED: 'completed',
  ERROR: 'error',
} as const;

export type UploadStatus = (typeof UPLOAD_STATUS)[keyof typeof UPLOAD_STATUS];

export interface UploadItem {
  fileName: string;
  status: UploadStatus;
  error?: string;
}

/**
 * Signal-based file upload tracker. Migrated from the legacy REST
 * `ProgressUploaderService` (percent-based `HttpClient` progress events) to
 * work with the GraphQL multipart Upload transport used by Aurora Catalyst
 * (`apollo-upload-client` / `UploadHttpLink`).
 *
 * Adaptation note: GraphQL multipart uploads do not expose byte-level
 * progress the way `HttpClient.request({ reportProgress: true })` did over
 * REST — there is no XHR progress hook in the fetch-based upload link. This
 * primitive intentionally trades the percentage bar for a per-file STATUS
 * tracker (pending → uploading → completed/error), which is the granularity
 * the transport can actually provide.
 *
 * Transport-agnostic by design: the caller supplies `uploadFn` (any
 * Observable-returning call — typically an Apollo `mutate`), so this
 * primitive only owns state tracking + panel visibility, never the
 * HTTP/GraphQL call itself.
 */
@Service()
export class ProgressUploaderService {
  private readonly uploadsSignal = signal<UploadItem[]>([]);
  private readonly visibleSignal = signal(false);

  readonly uploads = this.uploadsSignal.asReadonly();
  readonly visible = this.visibleSignal.asReadonly();

  /**
   * Tracks `files` as new upload items (resetting the list first when every previous item has
   * settled) and runs `uploadFn` once per file,
   * updating each item's status as its own call settles. A failing file is
   * caught so it does not abort the others — the returned Observable emits
   * once every file has settled (successfully or not).
   *
   * MUST be called from an Angular injection context if `uploadFn` itself
   * calls `inject()` (e.g. `inject(Apollo)`) — wrap the call site in
   * `runInInjectionContext` when invoking from outside a constructor/field
   * initializer (mirrors the `toggleReportFavorite` escape-hatch fetcher
   * convention).
   */
  uploadFiles<T>(
    files: File[],
    uploadFn: (file: File, index: number) => Observable<T>,
  ): Observable<(T | null)[]> {
    // A new batch replaces the history of settled ones; a batch still in flight is never dropped.
    const hasInFlight = this.uploadsSignal().some(
      (item) => item.status === UPLOAD_STATUS.PENDING || item.status === UPLOAD_STATUS.UPLOADING,
    );
    if (!hasInFlight) this.uploadsSignal.set([]);
    const startIndex = this.uploadsSignal().length;
    const items: UploadItem[] = files.map((file) => ({
      fileName: file.name,
      status: UPLOAD_STATUS.PENDING,
    }));
    this.uploadsSignal.update((current) => [...current, ...items]);
    this.visibleSignal.set(true);

    const calls = files.map((file, offset) => {
      const index = startIndex + offset;
      this.setStatus(index, UPLOAD_STATUS.UPLOADING);
      return uploadFn(file, index).pipe(
        tap(() => this.setStatus(index, UPLOAD_STATUS.COMPLETED)),
        catchError((error: unknown) => {
          this.setStatus(index, UPLOAD_STATUS.ERROR, this.toErrorMessage(error));
          return of(null);
        }),
      );
    });

    return forkJoin(calls);
  }

  /** Clears tracked items and hides the panel. */
  clear(): void {
    this.uploadsSignal.set([]);
    this.visibleSignal.set(false);
  }

  /** Hides the panel without discarding item history. */
  hide(): void {
    this.visibleSignal.set(false);
  }

  private setStatus(index: number, status: UploadStatus, error?: string): void {
    this.uploadsSignal.update((items) =>
      items.map((item, i) => (i === index ? { ...item, status, error } : item)),
    );
  }

  private toErrorMessage(error: unknown): string {
    return error instanceof Error ? error.message : 'Upload failed';
  }
}
