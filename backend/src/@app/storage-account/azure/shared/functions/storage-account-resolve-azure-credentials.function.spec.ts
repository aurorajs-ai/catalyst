import { StorageSharedKeyCredential } from '@azure/storage-blob';

import {
  storageAccountParseAzureConnectionString,
  storageAccountResolveAzureConnectionString,
  storageAccountResolveAzureContainerName,
  storageAccountResolveAzurePrivateContainerName,
  storageAccountResolveAzureSharedKeyCredential,
} from './storage-account-resolve-azure-credentials.function.js';

const CONNECTION_STRING_ENV_KEY = 'AZURE_STORAGE_ACCOUNT_CONNECTION_STRING';
const CONTAINER_NAME_ENV_KEY = 'AZURE_STORAGE_ACCOUNT_CONTAINER_NAME';
const PRIVATE_CONTAINER_NAME_ENV_KEY = 'AZURE_STORAGE_ACCOUNT_PRIVATE_CONTAINER_NAME';
const LEGACY_NAME_ENV_KEY = 'AZURE_STORAGE_ACCOUNT_NAME';
const LEGACY_KEY_ENV_KEY = 'AZURE_STORAGE_ACCOUNT_KEY';

// Well-formed dummy connection string using the public Azurite dev account key
// (valid base64). Lets the Azure SDK build a credential entirely offline.
const AZURITE_KEY =
  'Eby8vdM02xNOcqFlqUwJPLlmEtlCDXJ1OUzFT50uSRZ6IFsuFq2UVErCz4I6tq/K1SZFPTOtr/KBHBeksoGMGw==';
const DUMMY_CONNECTION_STRING = `DefaultEndpointsProtocol=https;AccountName=devstoreaccount1;AccountKey=${AZURITE_KEY};EndpointSuffix=core.windows.net`;

describe('storage-account Azure credential resolution (unified — D3)', () => {
  const snapshot = {
    connectionString: process.env[CONNECTION_STRING_ENV_KEY],
    containerName: process.env[CONTAINER_NAME_ENV_KEY],
    privateContainerName: process.env[PRIVATE_CONTAINER_NAME_ENV_KEY],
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
    restore(CONTAINER_NAME_ENV_KEY, snapshot.containerName);
    restore(PRIVATE_CONTAINER_NAME_ENV_KEY, snapshot.privateContainerName);
    restore(LEGACY_NAME_ENV_KEY, snapshot.legacyName);
    restore(LEGACY_KEY_ENV_KEY, snapshot.legacyKey);
  });

  describe('storageAccountResolveAzureConnectionString', () => {
    it('returns the configured connection string', () => {
      process.env[CONNECTION_STRING_ENV_KEY] = DUMMY_CONNECTION_STRING;

      expect(storageAccountResolveAzureConnectionString()).toBe(DUMMY_CONNECTION_STRING);
    });

    it('throws when the connection string is missing (fail-closed)', () => {
      delete process.env[CONNECTION_STRING_ENV_KEY];

      expect(() => storageAccountResolveAzureConnectionString()).toThrow();
    });

    it('throws when the connection string is blank (fail-closed)', () => {
      process.env[CONNECTION_STRING_ENV_KEY] = '   ';

      expect(() => storageAccountResolveAzureConnectionString()).toThrow();
    });
  });

  describe('storageAccountResolveAzureContainerName', () => {
    it('returns the configured container name', () => {
      process.env[CONTAINER_NAME_ENV_KEY] = 'my-container';

      expect(storageAccountResolveAzureContainerName()).toBe('my-container');
    });

    it('returns undefined when not configured', () => {
      delete process.env[CONTAINER_NAME_ENV_KEY];

      expect(storageAccountResolveAzureContainerName()).toBeUndefined();
    });
  });

  describe('storageAccountResolveAzurePrivateContainerName', () => {
    it('returns the configured private container name', () => {
      process.env[PRIVATE_CONTAINER_NAME_ENV_KEY] = 'private-documents';

      expect(storageAccountResolveAzurePrivateContainerName()).toBe('private-documents');
    });

    it('throws when the private container name is missing (fail-closed — never falls back to default)', () => {
      delete process.env[PRIVATE_CONTAINER_NAME_ENV_KEY];

      expect(() => storageAccountResolveAzurePrivateContainerName()).toThrow();
    });

    it('throws when the private container name is blank (fail-closed)', () => {
      process.env[PRIVATE_CONTAINER_NAME_ENV_KEY] = '   ';

      expect(() => storageAccountResolveAzurePrivateContainerName()).toThrow();
    });
  });

  describe('storageAccountParseAzureConnectionString', () => {
    it('extracts AccountName and AccountKey (preserving base64 padding)', () => {
      const { accountName, accountKey } =
        storageAccountParseAzureConnectionString(DUMMY_CONNECTION_STRING);

      expect(accountName).toBe('devstoreaccount1');
      expect(accountKey).toBe(AZURITE_KEY);
    });

    it('throws when AccountKey is absent', () => {
      expect(() =>
        storageAccountParseAzureConnectionString(
          'DefaultEndpointsProtocol=https;AccountName=devstoreaccount1;EndpointSuffix=core.windows.net',
        ),
      ).toThrow();
    });
  });

  describe('storageAccountResolveAzureSharedKeyCredential', () => {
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
});
