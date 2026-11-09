/**
 * TDD spec for useFileStorageConnectionTest: the one connection test of a file storage, the
 * translated failure and the refresh of the record afterwards.
 */
import '@angular/compiler';
import { TestBed } from '@angular/core/testing';
import { TranslocoTestingModule } from '@jsverse/transloco';
import { toast } from '@spartan-ng/brain/sonner';
import { Apollo } from 'apollo-angular';
import { Observable, of, throwError } from 'rxjs';
import { useFileStorageConnectionTest } from './use-file-storage-connection-test';

vi.mock('@spartan-ng/brain/sonner', () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}));

const apollo = { mutate: vi.fn(), query: vi.fn() };

const en = {
  tools: {
    'file-storage': {
      TestSuccess: 'Connection OK',
      TestFailed: 'Test failed: {{ reason }}',
      ConnectionError: { INVALID_CREDENTIALS: 'Credentials refused' },
    },
  },
};

describe('useFileStorageConnectionTest', () => {
  const onTested = vi.fn();

  function setup() {
    return TestBed.runInInjectionContext(() => useFileStorageConnectionTest({ onTested }));
  }

  const answer = (success: boolean, errorCode: string | null) =>
    of({ data: { toolsTestConnectionFileStorage: { success, errorCode } } });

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

  it('sends only the id, reports success and refreshes the record', async () => {
    apollo.mutate.mockReturnValue(answer(true, null));
    const connection = setup();

    await connection.test('fs-1');

    expect(apollo.mutate.mock.calls[0][0].variables).toEqual({ payload: { id: 'fs-1' } });
    expect(toast.success).toHaveBeenCalledWith('Connection OK');
    expect(onTested).toHaveBeenCalledWith('fs-1');
  });

  it('a failed test shows the TRANSLATED errorCode and still refreshes (the status moved)', async () => {
    apollo.mutate.mockReturnValue(answer(false, 'INVALID_CREDENTIALS'));
    const connection = setup();

    await connection.test('fs-1');

    expect(toast.error).toHaveBeenCalledWith('Test failed: Credentials refused');
    expect(toast.success).not.toHaveBeenCalled();
    expect(onTested).toHaveBeenCalledWith('fs-1');
  });

  it('an errorCode without translation falls back to the raw code', async () => {
    apollo.mutate.mockReturnValue(answer(false, 'SOMETHING_NEW'));
    const connection = setup();

    await connection.test('fs-1');

    expect(toast.error).toHaveBeenCalledWith('Test failed: SOMETHING_NEW');
  });

  it('a transport error neither toasts here nor refreshes, and releases the testing flag', async () => {
    apollo.mutate.mockReturnValue(throwError(() => new Error('network')));
    const connection = setup();

    await connection.test('fs-1');

    expect(toast.success).not.toHaveBeenCalled();
    expect(toast.error).not.toHaveBeenCalled();
    expect(onTested).not.toHaveBeenCalled();
    expect(connection.testing()).toBe(false);
  });

  it('the testing flag is on while the mutation is in flight', async () => {
    let release: (value: unknown) => void = () => undefined;
    apollo.mutate.mockReturnValue(
      new Observable((subscriber) => {
        release = (value) => {
          subscriber.next(value);
          subscriber.complete();
        };
      }),
    );
    const connection = setup();

    const running = connection.test('fs-1');
    expect(connection.testing()).toBe(true);
    release({ data: { toolsTestConnectionFileStorage: { success: true, errorCode: null } } });
    await running;

    expect(connection.testing()).toBe(false);
  });

  // -- unsaved variant ----------------------------------------------------------

  const unsavedAnswer = (success: boolean, errorCode: string | null) =>
    of({ data: { toolsTestUnsavedConnectionFileStorage: { success, errorCode } } });
  const unsavedInput = { provider: 'SFTP', secret: '{"host":"h"}' } as never;

  it('testUnsaved sends the provider and secret to the stateless mutation and toasts success', async () => {
    apollo.mutate.mockReturnValue(unsavedAnswer(true, null));
    const connection = setup();

    await connection.testUnsaved(unsavedInput);

    const call = apollo.mutate.mock.calls[0][0];
    expect(call.variables).toEqual({ payload: unsavedInput });
    expect(call.mutation.definitions[0].selectionSet.selections[0].name.value).toBe(
      'toolsTestUnsavedConnectionFileStorage',
    );
    expect(toast.success).toHaveBeenCalledWith('Connection OK');
  });

  it('testUnsaved toasts the TRANSLATED errorCode of a refused credential', async () => {
    apollo.mutate.mockReturnValue(unsavedAnswer(false, 'INVALID_CREDENTIALS'));
    const connection = setup();

    await connection.testUnsaved(unsavedInput);

    expect(toast.error).toHaveBeenCalledWith('Test failed: Credentials refused');
    expect(toast.success).not.toHaveBeenCalled();
  });

  it('testUnsaved never reloads the record: no status changed', async () => {
    apollo.mutate.mockReturnValue(unsavedAnswer(true, null));
    const connection = setup();

    await connection.testUnsaved(unsavedInput);

    expect(onTested).not.toHaveBeenCalled();
  });

  it('testUnsaved releases the testing flag after a transport error', async () => {
    apollo.mutate.mockReturnValue(throwError(() => new Error('network')));
    const connection = setup();

    await connection.testUnsaved(unsavedInput);

    expect(toast.error).not.toHaveBeenCalled();
    expect(connection.testing()).toBe(false);
  });
});
