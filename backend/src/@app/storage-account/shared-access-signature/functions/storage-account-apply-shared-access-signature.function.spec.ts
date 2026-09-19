import {
  SharedAccessSignatureExpiration,
  StorageAccountSharedAccessSignatureService,
  storageAccountApplySharedAccessSignatureFunction,
} from '@app/storage-account/shared-access-signature/index.js';

describe('storageAccountApplySharedAccessSignatureFunction', () => {
  const buildService = (
    generate: (url: string, expiration: number) => string,
  ): StorageAccountSharedAccessSignatureService => ({
    generateReadSharedAccessSignature: vi.fn(generate),
  });

  it('returns the signed URL string when no wrapperObject is provided', () => {
    const service = buildService(() => 'http://host/private/a.pdf?exp=1&sig=abc');

    const result = storageAccountApplySharedAccessSignatureFunction(
      'http://host/private/a.pdf',
      service,
      { expiration: SharedAccessSignatureExpiration.TEN_MINUTES },
    );

    expect(result).toBe('http://host/private/a.pdf?exp=1&sig=abc');
    expect(service.generateReadSharedAccessSignature).toHaveBeenCalledWith(
      'http://host/private/a.pdf',
      SharedAccessSignatureExpiration.TEN_MINUTES,
    );
  });

  it('wraps the signed URL into the wrapperObject under the `url` key', () => {
    const service = buildService(() => 'http://host/private/a.pdf?exp=1&sig=abc');

    const result = storageAccountApplySharedAccessSignatureFunction(
      'http://host/private/a.pdf',
      service,
      { expiration: SharedAccessSignatureExpiration.TEN_MINUTES, wrapperObject: { id: 'doc-1' } },
    );

    expect(result).toEqual({ id: 'doc-1', url: 'http://host/private/a.pdf?exp=1&sig=abc' });
  });

  it('propagates a signing error and NEVER returns an unsigned URL (fail-closed)', () => {
    const rawUrl = 'http://host/private/a.pdf';
    const service = buildService(() => {
      throw new Error('STORAGE_ACCOUNT_SIGNING_SECRET is not configured (fail-closed).');
    });

    let returnedValue: unknown;
    let thrown: unknown;
    try {
      returnedValue = storageAccountApplySharedAccessSignatureFunction(rawUrl, service, {
        expiration: SharedAccessSignatureExpiration.TEN_MINUTES,
      });
    } catch (error) {
      thrown = error;
    }

    expect(thrown).toBeInstanceOf(Error);
    expect(returnedValue).toBeUndefined();
    expect(returnedValue).not.toBe(rawUrl);
  });

  it('propagates the signing error even when a wrapperObject is provided', () => {
    const service = buildService(() => {
      throw new Error('signing failed');
    });

    expect(() =>
      storageAccountApplySharedAccessSignatureFunction('http://host/private/a.pdf', service, {
        expiration: SharedAccessSignatureExpiration.TEN_MINUTES,
        wrapperObject: { id: 'doc-1' },
      }),
    ).toThrow('signing failed');
  });
});
