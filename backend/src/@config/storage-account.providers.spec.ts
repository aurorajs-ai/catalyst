import { ClassProvider, Provider } from '@nestjs/common';

const PROVIDER_ENV_KEY = 'STORAGE_ACCOUNT_PROVIDER';
const CONNECTION_STRING_ENV_KEY = 'AZURE_STORAGE_ACCOUNT_CONNECTION_STRING';

interface LoadedBindings {
  bindings: Provider[];
  fileManagerToken: unknown;
  sasToken: unknown;
}

// Loads the composition point (AND the token barrels it binds) in a SINGLE
// isolated module registry. The composition point's top-level
// `const isAzureProvider = process.env.STORAGE_ACCOUNT_PROVIDER === 'azure'`
// re-evaluates against whatever `process.env` is set for each test — mirroring
// how NestJS reads it once, at boot. The tokens must come from the SAME
// isolated registry as the bindings: `jest.isolateModules` re-requires the
// whole dependency subgraph, so an abstract-class token imported OUTSIDE the
// isolated block is a different object than the one the isolated bindings
// were built with — comparing across registries would always miss.
function loadBindings(): LoadedBindings {
  let loaded: LoadedBindings | undefined;
  jest.isolateModules(() => {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { storageAccountProviderBindings } = require('./storage-account.providers');
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { StorageAccountFileManagerService } = require('@app/storage-account/file-manager');
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const sasModule = require('@app/storage-account/shared-access-signature');
    const StorageAccountSharedAccessSignatureService =
      sasModule.StorageAccountSharedAccessSignatureService;

    loaded = {
      bindings: storageAccountProviderBindings,
      fileManagerToken: StorageAccountFileManagerService,
      sasToken: StorageAccountSharedAccessSignatureService,
    };
  });
  if (!loaded) {
    throw new Error('storageAccountProviderBindings failed to load');
  }
  return loaded;
}

function findClassBinding(bindings: Provider[], token: unknown): ClassProvider {
  const binding = bindings.find(
    (candidate): candidate is ClassProvider =>
      typeof candidate === 'object' &&
      candidate !== null &&
      (candidate as ClassProvider).provide === token,
  );
  if (!binding) {
    throw new Error('No binding found for the requested token');
  }
  return binding;
}

describe('storageAccountProviderBindings', () => {
  const snapshot = {
    provider: process.env[PROVIDER_ENV_KEY],
    connectionString: process.env[CONNECTION_STRING_ENV_KEY],
  };

  const restore = (key: string, value: string | undefined): void => {
    if (value === undefined) {
      delete process.env[key];
    } else {
      process.env[key] = value;
    }
  };

  afterEach(() => {
    restore(PROVIDER_ENV_KEY, snapshot.provider);
    restore(CONNECTION_STRING_ENV_KEY, snapshot.connectionString);
  });

  it('binds both tokens to the Local classes when STORAGE_ACCOUNT_PROVIDER is unset', () => {
    delete process.env[PROVIDER_ENV_KEY];
    delete process.env[CONNECTION_STRING_ENV_KEY]; // no Azure env needed for the local default

    const { bindings, fileManagerToken, sasToken } = loadBindings();

    expect(findClassBinding(bindings, fileManagerToken).useClass.name).toBe(
      'StorageAccountLocalFileManagerService',
    );
    expect(findClassBinding(bindings, sasToken).useClass.name).toBe(
      'StorageAccountLocalSharedAccessSignatureService',
    );
  });

  it('binds both tokens to the Azure classes when STORAGE_ACCOUNT_PROVIDER=azure', () => {
    process.env[PROVIDER_ENV_KEY] = 'azure';

    const { bindings, fileManagerToken, sasToken } = loadBindings();

    expect(findClassBinding(bindings, fileManagerToken).useClass.name).toBe(
      'StorageAccountAzureFileManagerService',
    );
    expect(findClassBinding(bindings, sasToken).useClass.name).toBe(
      'StorageAccountAzureSharedAccessSignatureService',
    );
  });

  it('never produces a mixed pair (both Local or both Azure, never one of each)', () => {
    for (const provider of ['local', 'azure']) {
      process.env[PROVIDER_ENV_KEY] = provider;
      const { bindings, fileManagerToken, sasToken } = loadBindings();

      const fileManagerIsAzure =
        findClassBinding(bindings, fileManagerToken).useClass.name ===
        'StorageAccountAzureFileManagerService';
      const sasIsAzure =
        findClassBinding(bindings, sasToken).useClass.name ===
        'StorageAccountAzureSharedAccessSignatureService';

      expect(fileManagerIsAzure).toBe(sasIsAzure);
    }
  });

  it('resolving the local bindings requires no Azure env (constructing them never throws)', () => {
    delete process.env[PROVIDER_ENV_KEY];
    delete process.env[CONNECTION_STRING_ENV_KEY];

    const { bindings, fileManagerToken, sasToken } = loadBindings();
    const fileManagerBinding = findClassBinding(bindings, fileManagerToken);
    const sasBinding = findClassBinding(bindings, sasToken);

    expect(() => new fileManagerBinding.useClass()).not.toThrow();
    expect(() => new sasBinding.useClass()).not.toThrow();
  });
});
