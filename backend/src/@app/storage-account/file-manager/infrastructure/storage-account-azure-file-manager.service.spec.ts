import {
  StorageAccountAzureFileManagerService,
  StorageAccountFileManagerService,
} from '@app/storage-account/file-manager';

const CONNECTION_STRING_ENV_KEY = 'AZURE_STORAGE_ACCOUNT_CONNECTION_STRING';
const CONTAINER_NAME_ENV_KEY = 'AZURE_STORAGE_ACCOUNT_CONTAINER_NAME';
const LEGACY_NAME_ENV_KEY = 'AZURE_STORAGE_ACCOUNT_NAME';
const LEGACY_KEY_ENV_KEY = 'AZURE_STORAGE_ACCOUNT_KEY';

const AZURITE_KEY =
  'Eby8vdM02xNOcqFlqUwJPLlmEtlCDXJ1OUzFT50uSRZ6IFsuFq2UVErCz4I6tq/K1SZFPTOtr/KBHBeksoGMGw==';
const DUMMY_CONNECTION_STRING = `DefaultEndpointsProtocol=https;AccountName=devstoreaccount1;AccountKey=${AZURITE_KEY};EndpointSuffix=core.windows.net`;

// NOTE: live blob I/O (upload/download/copy/delete against a real or emulated
// Azure account) is out of scope for unit tests — it is deferred to manual/e2e
// verification. These tests cover construction and credential unification (D3),
// which are the parts observable without a network.
describe('StorageAccountAzureFileManagerService (construction / credentials)', () => {
  const snapshot = {
    connectionString: process.env[CONNECTION_STRING_ENV_KEY],
    containerName: process.env[CONTAINER_NAME_ENV_KEY],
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
    restore(LEGACY_NAME_ENV_KEY, snapshot.legacyName);
    restore(LEGACY_KEY_ENV_KEY, snapshot.legacyKey);
  });

  it('constructs from the connection string alone (ignoring legacy NAME/KEY) and is a StorageAccountFileManagerService', () => {
    process.env[CONNECTION_STRING_ENV_KEY] = DUMMY_CONNECTION_STRING;
    delete process.env[LEGACY_NAME_ENV_KEY];
    delete process.env[LEGACY_KEY_ENV_KEY];

    const service = new StorageAccountAzureFileManagerService();

    expect(service).toBeInstanceOf(StorageAccountFileManagerService);
  });

  it('throws when the connection string is missing (fail-closed)', () => {
    delete process.env[CONNECTION_STRING_ENV_KEY];
    // Legacy pair present must NOT rescue construction.
    process.env[LEGACY_NAME_ENV_KEY] = 'devstoreaccount1';
    process.env[LEGACY_KEY_ENV_KEY] = AZURITE_KEY;

    expect(() => new StorageAccountAzureFileManagerService()).toThrow();
  });
});
