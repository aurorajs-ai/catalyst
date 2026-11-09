import { inject, Injector, runInInjectionContext, signal } from '@angular/core';
import { resolveEnumLabel } from '@aurora';
import { TranslocoService } from '@jsverse/transloco';
import { toast } from '@spartan-ng/brain/sonner';
import {
  type ToolsFileStorageConnectionTestResult,
  type ToolsTestUnsavedConnectionFileStorageInput,
} from '@src/src/app/aurora.types';
import { lastValueFrom, type Observable } from 'rxjs';
import {
  mutateTestConnectionFileStorage,
  mutateTestUnsavedConnectionFileStorage,
} from '../data-access/file-storage-actions.fetcher';

export interface UseFileStorageConnectionTestOptions {
  /** Runs after a test that got an answer, so the screen reloads the status the test changed. */
  readonly onTested: (id: string) => void | Promise<void>;
}

/**
 * The connection test of a file storage, shared by the list row menu and the detail toolbar.
 * Call it from an injection context (constructor or field initializer).
 *
 * A failed test is an ANSWER, not an exception: it is toasted with the translated `errorCode` and
 * the record is still reloaded, because the backend moved the status to CONNECTION_ERROR. A
 * transport error is left to GRAPHQL_ERROR_HANDLER.
 */
export function useFileStorageConnectionTest(options: UseFileStorageConnectionTestOptions) {
  const injector = inject(Injector);
  const transloco = inject(TranslocoService);
  const testing = signal(false);

  /**
   * Runs one call and toasts its answer. `afterAnswer` is the reload of the stored variant; the
   * unsaved variant passes none, because it changes no status.
   */
  async function run(
    call: () => Observable<ToolsFileStorageConnectionTestResult | null>,
    afterAnswer?: () => void | Promise<void>,
  ): Promise<void> {
    testing.set(true);
    try {
      const result = await lastValueFrom(runInInjectionContext(injector, call));
      if (!result) return;

      if (result.success) {
        toast.success(transloco.translate('tools.file-storage.TestSuccess'));
      } else {
        toast.error(
          transloco.translate('tools.file-storage.TestFailed', {
            reason: resolveEnumLabel(
              transloco,
              'tools.file-storage.ConnectionError',
              result.errorCode,
            ),
          }),
        );
      }
      await afterAnswer?.();
    } catch {
      // error displayed by GRAPHQL_ERROR_HANDLER
    } finally {
      testing.set(false);
    }
  }

  const test = (id: string) =>
    run(
      () => mutateTestConnectionFileStorage(id),
      () => options.onTested(id),
    );

  /** Tests the secret typed in the form BEFORE it is saved; reads and writes no record. */
  const testUnsaved = (input: ToolsTestUnsavedConnectionFileStorageInput) =>
    run(() => mutateTestUnsavedConnectionFileStorage(input));

  return { testing: testing.asReadonly(), test, testUnsaved };
}
