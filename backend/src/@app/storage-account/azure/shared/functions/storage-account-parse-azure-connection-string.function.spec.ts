import { storageAccountParseAzureConnectionString } from './storage-account-parse-azure-connection-string.function.js';

// Well-formed dummy connection string using the public Azurite dev account key
// (valid base64).
const AZURITE_KEY =
  'Eby8vdM02xNOcqFlqUwJPLlmEtlCDXJ1OUzFT50uSRZ6IFsuFq2UVErCz4I6tq/K1SZFPTOtr/KBHBeksoGMGw==';
const DUMMY_CONNECTION_STRING = `DefaultEndpointsProtocol=https;AccountName=devstoreaccount1;AccountKey=${AZURITE_KEY};EndpointSuffix=core.windows.net`;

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
