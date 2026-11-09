import { inject, Injector, runInInjectionContext, signal } from '@angular/core';
import { resolveEnumLabel } from '@aurora';
import { TranslocoService } from '@jsverse/transloco';
import { toast } from '@spartan-ng/brain/sonner';
import {
  type ToolsMailboxConnectionTestResult,
  type ToolsTestUnsavedInboundConnectionMailboxInput,
  type ToolsTestUnsavedOutboundConnectionMailboxInput,
} from '@src/src/app/aurora.types';
import { lastValueFrom, type Observable } from 'rxjs';
import {
  mutateTestInboundConnectionMailbox,
  mutateTestOutboundConnectionMailbox,
  mutateTestUnsavedInboundConnectionMailbox,
  mutateTestUnsavedOutboundConnectionMailbox,
} from '../data-access/mailbox-actions.fetcher';

export interface UseMailboxConnectionTestsOptions {
  /** Runs after a test that got an answer, so the screen reloads the statuses the test changed. */
  readonly onTested: (id: string) => void | Promise<void>;
}

/**
 * The two connection tests of a mailbox, shared by the list row menu and the detail toolbar.
 * Call it from an injection context (constructor or field initializer).
 *
 * A failed test is an ANSWER, not an exception: it is toasted with the translated `errorCode` and
 * the record is still reloaded, because the backend may have moved the status to CONNECTION_ERROR.
 * A transport error is left to GRAPHQL_ERROR_HANDLER.
 */
export function useMailboxConnectionTests(options: UseMailboxConnectionTestsOptions) {
  const injector = inject(Injector);
  const transloco = inject(TranslocoService);
  const testing = signal(false);

  async function run(
    call: () => Observable<ToolsMailboxConnectionTestResult | null>,
    successKey: string,
    afterAnswer?: () => void | Promise<void>,
  ): Promise<void> {
    testing.set(true);
    try {
      const result = await lastValueFrom(runInInjectionContext(injector, call));
      if (!result) return;

      if (result.success) {
        toast.success(transloco.translate(successKey));
      } else {
        toast.error(
          transloco.translate('tools.mailbox.TestFailed', {
            reason: resolveEnumLabel(transloco, 'tools.mailbox.ConnectionError', result.errorCode),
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

  return {
    testing: testing.asReadonly(),
    testInbound: (id: string) =>
      run(
        () => mutateTestInboundConnectionMailbox(id),
        'tools.mailbox.TestInboundSuccess',
        () => options.onTested(id),
      ),
    testOutbound: (id: string, recipient: string) =>
      run(
        () => mutateTestOutboundConnectionMailbox(id, recipient),
        'tools.mailbox.TestOutboundSuccess',
        () => options.onTested(id),
      ),
    // The unsaved variants test what is typed in the form and change no status, so no reload.
    testUnsavedInbound: (input: ToolsTestUnsavedInboundConnectionMailboxInput) =>
      run(
        () => mutateTestUnsavedInboundConnectionMailbox(input),
        'tools.mailbox.TestInboundSuccess',
      ),
    testUnsavedOutbound: (input: ToolsTestUnsavedOutboundConnectionMailboxInput) =>
      run(
        () => mutateTestUnsavedOutboundConnectionMailbox(input),
        'tools.mailbox.TestOutboundSuccess',
      ),
  };
}
