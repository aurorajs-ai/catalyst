import { storageAccountResolveAzureContainerName } from './storage-account-resolve-azure-container-name.function.js';

const CONTAINER_NAME_ENV_KEY = 'AZURE_STORAGE_ACCOUNT_CONTAINER_NAME';

describe('storageAccountResolveAzureContainerName', () => {
  const originalContainerName = process.env[CONTAINER_NAME_ENV_KEY];

  afterEach(() => {
    if (originalContainerName === undefined) delete process.env[CONTAINER_NAME_ENV_KEY];
    else process.env[CONTAINER_NAME_ENV_KEY] = originalContainerName;
  });

  it('returns the configured container name', () => {
    process.env[CONTAINER_NAME_ENV_KEY] = 'my-container';

    expect(storageAccountResolveAzureContainerName()).toBe('my-container');
  });

  it('returns undefined when not configured', () => {
    delete process.env[CONTAINER_NAME_ENV_KEY];

    expect(storageAccountResolveAzureContainerName()).toBeUndefined();
  });
});
