import { ClassProvider, Provider } from '@nestjs/common';

import { StorageAccountFileManagerService } from '@app/storage-account/file-manager/index.js';
import { StorageAccountSharedAccessSignatureService } from '@app/storage-account/shared-access-signature/index.js';

import { storageAccountProviderBindings } from './storage-account.providers.js';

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
  it('binds both tokens to the Local classes', () => {
    expect(
      findClassBinding(storageAccountProviderBindings, StorageAccountFileManagerService).useClass
        .name,
    ).toBe('StorageAccountLocalFileManagerService');
    expect(
      findClassBinding(storageAccountProviderBindings, StorageAccountSharedAccessSignatureService)
        .useClass.name,
    ).toBe('StorageAccountLocalSharedAccessSignatureService');
  });

  it('constructing the bound classes never throws with no Azure env present', () => {
    delete process.env.AZURE_STORAGE_ACCOUNT_CONNECTION_STRING;

    const fileManagerBinding = findClassBinding(
      storageAccountProviderBindings,
      StorageAccountFileManagerService,
    );
    const sasBinding = findClassBinding(
      storageAccountProviderBindings,
      StorageAccountSharedAccessSignatureService,
    );

    expect(() => new fileManagerBinding.useClass()).not.toThrow();
    expect(() => new sasBinding.useClass()).not.toThrow();
  });
});
