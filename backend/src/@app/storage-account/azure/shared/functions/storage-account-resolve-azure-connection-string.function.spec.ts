import { storageAccountResolveAzureConnectionString } from './storage-account-resolve-azure-connection-string.function.js';

const CONNECTION_STRING_ENV_KEY = 'AZURE_STORAGE_ACCOUNT_CONNECTION_STRING';

const AZURITE_KEY =
  'Eby8vdM02xNOcqFlqUwJPLlmEtlCDXJ1OUzFT50uSRZ6IFsuFq2UVErCz4I6tq/K1SZFPTOtr/KBHBeksoGMGw==';
const DUMMY_CONNECTION_STRING = `DefaultEndpointsProtocol=https;AccountName=devstoreaccount1;AccountKey=${AZURITE_KEY};EndpointSuffix=core.windows.net`;

describe('storageAccountResolveAzureConnectionString', () => {
  const originalConnectionString = process.env[CONNECTION_STRING_ENV_KEY];

  afterEach(() => {
    if (originalConnectionString === undefined) delete process.env[CONNECTION_STRING_ENV_KEY];
    else process.env[CONNECTION_STRING_ENV_KEY] = originalConnectionString;
  });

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
