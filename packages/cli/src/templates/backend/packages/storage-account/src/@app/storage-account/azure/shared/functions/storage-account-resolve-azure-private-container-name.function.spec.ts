import { storageAccountResolveAzurePrivateContainerName } from './storage-account-resolve-azure-private-container-name.function.js';

const PRIVATE_CONTAINER_NAME_ENV_KEY = 'AZURE_STORAGE_ACCOUNT_PRIVATE_CONTAINER_NAME';

describe('storageAccountResolveAzurePrivateContainerName', () => {
  const originalPrivateContainerName = process.env[PRIVATE_CONTAINER_NAME_ENV_KEY];

  afterEach(() => {
    if (originalPrivateContainerName === undefined) {
      delete process.env[PRIVATE_CONTAINER_NAME_ENV_KEY];
    } else {
      process.env[PRIVATE_CONTAINER_NAME_ENV_KEY] = originalPrivateContainerName;
    }
  });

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
