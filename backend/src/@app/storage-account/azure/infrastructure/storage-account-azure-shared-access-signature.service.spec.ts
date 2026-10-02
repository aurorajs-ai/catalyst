import {
  STORAGE_ACCOUNT_SHARED_ACCESS_SIGNATURE_EXPIRATION,
  StorageAccountSharedAccessSignatureService,
} from '@app/storage-account/shared-access-signature/index.js';

import { StorageAccountAzureSharedAccessSignatureService } from './storage-account-azure-shared-access-signature.service.js';

const CONNECTION_STRING_ENV_KEY = 'AZURE_STORAGE_ACCOUNT_CONNECTION_STRING';
const LEGACY_NAME_ENV_KEY = 'AZURE_STORAGE_ACCOUNT_NAME';
const LEGACY_KEY_ENV_KEY = 'AZURE_STORAGE_ACCOUNT_KEY';

const AZURITE_KEY =
  'Eby8vdM02xNOcqFlqUwJPLlmEtlCDXJ1OUzFT50uSRZ6IFsuFq2UVErCz4I6tq/K1SZFPTOtr/KBHBeksoGMGw==';
const DUMMY_CONNECTION_STRING = `DefaultEndpointsProtocol=https;AccountName=devstoreaccount1;AccountKey=${AZURITE_KEY};EndpointSuffix=core.windows.net`;
const BLOB_URL = 'https://devstoreaccount1.blob.core.windows.net/media/documents/invoice.pdf';

describe('StorageAccountAzureSharedAccessSignatureService', () => {
  const snapshot = {
    connectionString: process.env[CONNECTION_STRING_ENV_KEY],
    legacyName: process.env[LEGACY_NAME_ENV_KEY],
    legacyKey: process.env[LEGACY_KEY_ENV_KEY],
  };

  const restore = (key: string, value: string | undefined): void => {
    if (value === undefined) {
      delete process.env[key];
    } else {
      process.env[key] = value;
    }
  };

  beforeEach(() => {
    process.env[CONNECTION_STRING_ENV_KEY] = DUMMY_CONNECTION_STRING;
    // Prove the SAS never reads the legacy name/key pair.
    delete process.env[LEGACY_NAME_ENV_KEY];
    delete process.env[LEGACY_KEY_ENV_KEY];
  });

  afterEach(() => {
    restore(CONNECTION_STRING_ENV_KEY, snapshot.connectionString);
    restore(LEGACY_NAME_ENV_KEY, snapshot.legacyName);
    restore(LEGACY_KEY_ENV_KEY, snapshot.legacyKey);
  });

  it('is a StorageAccountSharedAccessSignatureService', () => {
    const service = new StorageAccountAzureSharedAccessSignatureService();

    expect(service).toBeInstanceOf(StorageAccountSharedAccessSignatureService);
  });

  it('generates a real Blob SAS read URL offline (from the connection string alone)', () => {
    const service = new StorageAccountAzureSharedAccessSignatureService();

    const signedUrl = service.generateReadSharedAccessSignature(
      BLOB_URL,
      STORAGE_ACCOUNT_SHARED_ACCESS_SIGNATURE_EXPIRATION.TEN_MINUTES,
    );

    const [baseUrl, query] = signedUrl.split('?');
    expect(baseUrl).toBe(BLOB_URL);

    const params = new URLSearchParams(query);
    expect(params.get('sig')).toBeTruthy(); // signature present
    expect(params.get('sp')).toBe('r'); // read permission
    expect(params.get('spr')).toBe('https'); // HTTPS-only protocol
    expect(params.get('se')).toBeTruthy(); // expiry present
  });

  it('sets the expiry from the requested expiration window', () => {
    const service = new StorageAccountAzureSharedAccessSignatureService();
    const before = Date.now();

    const signedUrl = service.generateReadSharedAccessSignature(
      BLOB_URL,
      STORAGE_ACCOUNT_SHARED_ACCESS_SIGNATURE_EXPIRATION.TEN_MINUTES,
    );

    const expiresOn = new Date(new URLSearchParams(signedUrl.split('?')[1]).get('se')!).getTime();
    // Expiry is roughly now + 10 minutes (allow generous slack for clock/rounding).
    expect(expiresOn).toBeGreaterThan(
      before + STORAGE_ACCOUNT_SHARED_ACCESS_SIGNATURE_EXPIRATION.TEN_MINUTES - 60_000,
    );
    expect(expiresOn).toBeLessThan(
      before + STORAGE_ACCOUNT_SHARED_ACCESS_SIGNATURE_EXPIRATION.TEN_MINUTES + 60_000,
    );
  });

  it('back-dates the start time (`st`) by five minutes so a signing clock running ahead of the storage service does not yield a 403', () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-10-02T12:00:00Z'));

    try {
      const service = new StorageAccountAzureSharedAccessSignatureService();
      const signedUrl = service.generateReadSharedAccessSignature(
        BLOB_URL,
        STORAGE_ACCOUNT_SHARED_ACCESS_SIGNATURE_EXPIRATION.TEN_MINUTES,
      );

      const params = new URLSearchParams(signedUrl.split('?')[1]);
      expect(params.get('st')).toBe('2026-10-02T11:55:00Z');
      expect(params.get('se')).toBe('2026-10-02T12:10:00Z');
    } finally {
      vi.useRealTimers();
    }
  });

  it('throws when the connection string is missing (fail-closed)', () => {
    delete process.env[CONNECTION_STRING_ENV_KEY];

    expect(() => new StorageAccountAzureSharedAccessSignatureService()).toThrow();
  });
});
