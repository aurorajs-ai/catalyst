/**
 * TDD spec for useMailboxConnectionTests (add-tools-mailbox-catalog, 8.3): the inbound test and the
 * outbound test (which sends a real e-mail to a recipient), the translated failure and the refresh
 * of the record afterwards.
 */
import '@angular/compiler';
import { TestBed } from '@angular/core/testing';
import { TranslocoTestingModule } from '@jsverse/transloco';
import { toast } from '@spartan-ng/brain/sonner';
import { Apollo } from 'apollo-angular';
import { of, throwError } from 'rxjs';
import { useMailboxConnectionTests } from './use-mailbox-connection-tests';

vi.mock('@spartan-ng/brain/sonner', () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}));

const apollo = { mutate: vi.fn(), query: vi.fn() };

const en = {
  tools: {
    mailbox: {
      TestInboundSuccess: 'Inbound OK',
      TestOutboundSuccess: 'Outbound OK',
      TestFailed: 'Test failed: {{ reason }}',
      ConnectionError: { INVALID_CREDENTIALS: 'Credentials refused' },
    },
  },
};

describe('useMailboxConnectionTests (TDD 8.3)', () => {
  const onTested = vi.fn();

  function setup() {
    return TestBed.runInInjectionContext(() => useMailboxConnectionTests({ onTested }));
  }

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [
        TranslocoTestingModule.forRoot({
          langs: { en, es: {} },
          translocoConfig: { defaultLang: 'en', availableLangs: ['en', 'es'] },
          preloadLangs: true,
        }),
      ],
      providers: [{ provide: Apollo, useValue: apollo }],
    });
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  it('inbound test sends only the id, reports success and refreshes the record', async () => {
    apollo.mutate.mockReturnValue(
      of({ data: { toolsTestInboundConnectionMailbox: { success: true, errorCode: null } } }),
    );
    const tests = setup();

    await tests.testInbound('mb-1');

    expect(apollo.mutate.mock.calls[0][0].variables).toEqual({ payload: { id: 'mb-1' } });
    expect(toast.success).toHaveBeenCalledWith('Inbound OK');
    expect(onTested).toHaveBeenCalledWith('mb-1');
  });

  it('outbound test sends the id AND the recipient, reports success and refreshes', async () => {
    apollo.mutate.mockReturnValue(
      of({ data: { toolsTestOutboundConnectionMailbox: { success: true, errorCode: null } } }),
    );
    const tests = setup();

    await tests.testOutbound('mb-1', 'ops@example.com');

    expect(apollo.mutate.mock.calls[0][0].variables).toEqual({
      payload: { id: 'mb-1', recipient: 'ops@example.com' },
    });
    expect(toast.success).toHaveBeenCalledWith('Outbound OK');
    expect(onTested).toHaveBeenCalledWith('mb-1');
  });

  it('a failed test shows the TRANSLATED errorCode and still refreshes (the status may have changed)', async () => {
    apollo.mutate.mockReturnValue(
      of({
        data: {
          toolsTestInboundConnectionMailbox: { success: false, errorCode: 'INVALID_CREDENTIALS' },
        },
      }),
    );
    const tests = setup();

    await tests.testInbound('mb-1');

    expect(toast.error).toHaveBeenCalledWith('Test failed: Credentials refused');
    expect(toast.success).not.toHaveBeenCalled();
    expect(onTested).toHaveBeenCalledWith('mb-1');
  });

  it('an errorCode without translation falls back to the raw code', async () => {
    apollo.mutate.mockReturnValue(
      of({
        data: {
          toolsTestInboundConnectionMailbox: { success: false, errorCode: 'SOMETHING_NEW' },
        },
      }),
    );
    const tests = setup();

    await tests.testInbound('mb-1');

    expect(toast.error).toHaveBeenCalledWith('Test failed: SOMETHING_NEW');
  });

  it('a transport error neither toasts here nor refreshes, and releases the testing flag', async () => {
    apollo.mutate.mockReturnValue(throwError(() => new Error('network')));
    const tests = setup();

    await tests.testInbound('mb-1');

    expect(toast.success).not.toHaveBeenCalled();
    expect(toast.error).not.toHaveBeenCalled();
    expect(onTested).not.toHaveBeenCalled();
    expect(tests.testing()).toBe(false);
  });

  it('the testing flag is on while the mutation is in flight', async () => {
    let release: (value: unknown) => void = () => undefined;
    apollo.mutate.mockReturnValue(
      new (await import('rxjs')).Observable((subscriber) => {
        release = (value) => {
          subscriber.next(value);
          subscriber.complete();
        };
      }),
    );
    const tests = setup();

    const running = tests.testInbound('mb-1');
    expect(tests.testing()).toBe(true);
    release({ data: { toolsTestInboundConnectionMailbox: { success: true, errorCode: null } } });
    await running;

    expect(tests.testing()).toBe(false);
  });

  // -- unsaved variants ---------------------------------------------------------

  const inboundInput = { provider: 'IMAP', secret: '{"host":"h"}', address: 'a@example.com' };
  const outboundInput = { ...inboundInput, provider: 'SMTP', recipient: 'ops@example.com' };

  it('testUnsavedInbound sends the form data to the stateless mutation and never reloads', async () => {
    apollo.mutate.mockReturnValue(
      of({
        data: { toolsTestUnsavedInboundConnectionMailbox: { success: true, errorCode: null } },
      }),
    );
    const tests = setup();

    await tests.testUnsavedInbound(inboundInput as never);

    const call = apollo.mutate.mock.calls[0][0];
    expect(call.variables).toEqual({ payload: inboundInput });
    expect(call.mutation.definitions[0].selectionSet.selections[0].name.value).toBe(
      'toolsTestUnsavedInboundConnectionMailbox',
    );
    expect(toast.success).toHaveBeenCalledWith('Inbound OK');
    expect(onTested).not.toHaveBeenCalled();
  });

  it('testUnsavedOutbound sends the form data AND the recipient and never reloads', async () => {
    apollo.mutate.mockReturnValue(
      of({
        data: { toolsTestUnsavedOutboundConnectionMailbox: { success: true, errorCode: null } },
      }),
    );
    const tests = setup();

    await tests.testUnsavedOutbound(outboundInput as never);

    const call = apollo.mutate.mock.calls[0][0];
    expect(call.variables).toEqual({ payload: outboundInput });
    expect(call.mutation.definitions[0].selectionSet.selections[0].name.value).toBe(
      'toolsTestUnsavedOutboundConnectionMailbox',
    );
    expect(toast.success).toHaveBeenCalledWith('Outbound OK');
    expect(onTested).not.toHaveBeenCalled();
  });

  it('an unsaved test toasts the TRANSLATED errorCode of a refused credential', async () => {
    apollo.mutate.mockReturnValue(
      of({
        data: {
          toolsTestUnsavedInboundConnectionMailbox: {
            success: false,
            errorCode: 'INVALID_CREDENTIALS',
          },
        },
      }),
    );
    const tests = setup();

    await tests.testUnsavedInbound(inboundInput as never);

    expect(toast.error).toHaveBeenCalledWith('Test failed: Credentials refused');
    expect(toast.success).not.toHaveBeenCalled();
    expect(onTested).not.toHaveBeenCalled();
  });
});
