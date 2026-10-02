import {
  STORAGE_ACCOUNT_SHARED_ACCESS_SIGNATURE_EXPIRATION,
  StorageAccountLocalSharedAccessSignatureService,
  StorageAccountSharedAccessSignatureService,
} from '@app/storage-account/shared-access-signature/index.js';
import { storageAccountVerifyPrivateUrlSignature } from '@app/storage-account/shared/index.js';

const SIGNING_SECRET_ENV_KEY = 'STORAGE_ACCOUNT_SIGNING_SECRET';

describe('StorageAccountLocalSharedAccessSignatureService', () => {
  const originalSecret = process.env[SIGNING_SECRET_ENV_KEY];

  beforeEach(() => {
    process.env[SIGNING_SECRET_ENV_KEY] = 'local-service-unit-test-secret';
  });

  afterEach(() => {
    if (originalSecret === undefined) {
      delete process.env[SIGNING_SECRET_ENV_KEY];
    } else {
      process.env[SIGNING_SECRET_ENV_KEY] = originalSecret;
    }
  });

  it('is a StorageAccountSharedAccessSignatureService', () => {
    const service = new StorageAccountLocalSharedAccessSignatureService();

    expect(service).toBeInstanceOf(StorageAccountSharedAccessSignatureService);
  });

  it('appends exp and sig query params to the original URL', () => {
    const service = new StorageAccountLocalSharedAccessSignatureService();
    const url = 'https://cdn.internal/private/documents/invoice.pdf';

    const signedUrl = service.generateReadSharedAccessSignature(
      url,
      STORAGE_ACCOUNT_SHARED_ACCESS_SIGNATURE_EXPIRATION.TEN_MINUTES,
    );

    const [baseUrl, query] = signedUrl.split('?');
    expect(baseUrl).toBe(url);
    const params = new URLSearchParams(query);
    expect(params.get('exp')).toBeTruthy();
    expect(params.get('sig')).toBeTruthy();
  });

  // Regression (encoding mismatch, see storage-account-extract-private-relative-path
  // function spec): a full URL signed with a percent-encoded space must verify
  // against the DECODED path form that Express `@Param` hands the controller —
  // otherwise a correctly-signed link with a space or non-ASCII char 403s forever.
  it('signs a full URL with a percent-encoded space so it verifies OK against the controller decoded-param form', () => {
    const service = new StorageAccountLocalSharedAccessSignatureService();
    const url = 'https://cdn.internal/private/documents/my%20file.pdf';

    const signedUrl = service.generateReadSharedAccessSignature(
      url,
      STORAGE_ACCOUNT_SHARED_ACCESS_SIGNATURE_EXPIRATION.TEN_MINUTES,
    );

    const [, query] = signedUrl.split('?');
    const params = new URLSearchParams(query);
    const exp = Number(params.get('exp'));
    const sig = params.get('sig')!;

    // This is exactly the string Express hands the controller via `@Param('path')`
    // after automatic percent-decoding — NOT the raw `my%20file.pdf` segment.
    const decodedPathAsControllerReceivesIt = 'documents/my file.pdf';

    expect(
      storageAccountVerifyPrivateUrlSignature(decodedPathAsControllerReceivesIt, exp, sig),
    ).toBe(true);
  });
});
