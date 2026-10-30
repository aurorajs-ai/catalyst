import { StorageSharedKeyCredential } from '@azure/storage-blob';

import { storageAccountResolveAzureSharedKeyCredential } from './storage-account-resolve-azure-shared-key-credential.function.js';

const CONNECTION_STRING_ENV_KEY = 'AZURE_STORAGE_ACCOUNT_CONNECTION_STRING';
const LEGACY_NAME_ENV_KEY = 'AZURE_STORAGE_ACCOUNT_NAME';
const LEGACY_KEY_ENV_KEY = 'AZURE_STORAGE_ACCOUNT_KEY';

// Well-formed dummy connection string using the public Azurite dev account key
// (valid base64). Lets the Azure SDK build a credential entirely offline.
const AZURITE_KEY =
  'Eby8vdM02xNOcqFlqUwJPLlmEtlCDXJ1OUzFT50uSRZ6IFsuFq2UVErCz4I6tq/K1SZFPTOtr/KBHBeksoGMGw==';
const DUMMY_CONNECTION_STRING = `DefaultEndpointsProtocol=https;AccountName=devstoreaccount1;AccountKey=${AZURITE_KEY};EndpointSuffix=core.windows.net`;

describe('storageAccountResolveAzureSharedKeyCredential (unified — D3)', () => {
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

  afterEach(() => {
    restore(CONNECTION_STRING_ENV_KEY, snapshot.connectionString);
    restore(LEGACY_NAME_ENV_KEY, snapshot.legacyName);
    restore(LEGACY_KEY_ENV_KEY, snapshot.legacyKey);
  });

  it('derives the shared-key credential FROM THE CONNECTION STRING ONLY (ignores legacy NAME/KEY)', () => {
    process.env[CONNECTION_STRING_ENV_KEY] = DUMMY_CONNECTION_STRING;
    // Legacy variables absent on purpose — the resolver must not depend on them.
    delete process.env[LEGACY_NAME_ENV_KEY];
    delete process.env[LEGACY_KEY_ENV_KEY];

    const credential = storageAccountResolveAzureSharedKeyCredential();

    expect(credential).toBeInstanceOf(StorageSharedKeyCredential);
    expect(credential.accountName).toBe('devstoreaccount1');
  });

  it('throws when the connection string is missing, regardless of legacy NAME/KEY being set', () => {
    delete process.env[CONNECTION_STRING_ENV_KEY];
    // Even if the legacy pair is present, the unified resolver must still fail.
    process.env[LEGACY_NAME_ENV_KEY] = 'devstoreaccount1';
    process.env[LEGACY_KEY_ENV_KEY] = AZURITE_KEY;

    expect(() => storageAccountResolveAzureSharedKeyCredential()).toThrow();
  });
});
