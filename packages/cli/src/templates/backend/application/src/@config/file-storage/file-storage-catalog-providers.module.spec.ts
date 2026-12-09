import { ClassProvider } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import {
  FILE_STORAGE_PROVIDER,
  FileStorageCatalogProviders,
} from '@aurora/modules/file-storage/index.js';
import { sftpDescriptor } from '@aurora/modules/file-storage/sftp/index.js';

import { fileStorageCatalogProviderBindings } from './file-storage-catalog-providers.module.js';
import { FileStorageCatalogProvidersService } from './file-storage-catalog-providers.service.js';

describe('fileStorageCatalogProviderBindings', () => {
  it('holds exactly one binding, for FileStorageCatalogProviders', () => {
    expect(fileStorageCatalogProviderBindings).toHaveLength(1);
    expect((fileStorageCatalogProviderBindings[0] as ClassProvider).provide).toBe(
      FileStorageCatalogProviders,
    );
  });

  it('binds FileStorageCatalogProviders to FileStorageCatalogProvidersService by a fixed useClass', () => {
    const binding = fileStorageCatalogProviderBindings[0] as ClassProvider;

    expect(binding.useClass).toBe(FileStorageCatalogProvidersService);
  });

  it('resolves the abstract class to the service through the container', async () => {
    const moduleRef = await Test.createTestingModule({
      providers: [...fileStorageCatalogProviderBindings],
    }).compile();

    const catalog = moduleRef.get(FileStorageCatalogProviders);

    expect(catalog).toBeInstanceOf(FileStorageCatalogProvidersService);
    expect(catalog).toBeInstanceOf(FileStorageCatalogProviders);
  });

  // The binding is a code decision a reviewer reads in a diff, never a runtime switch. Source-scanned
  // because "no environment read" is a property of the FILE TEXT.
  it.each([
    'file-storage-catalog-providers.module.ts',
    'file-storage-catalog-providers.service.ts',
  ])('reads no environment variable in %s', (fileName) => {
    const source = readFileSync(join(import.meta.dirname, fileName), 'utf8');

    expect(source).not.toMatch(/process\.env/);
  });
});

describe('FileStorageCatalogProvidersService', () => {
  const catalog = new FileStorageCatalogProvidersService();

  it('returns the SFTP descriptor by provider only', () => {
    expect(catalog.descriptor(FILE_STORAGE_PROVIDER.SFTP)).toBe(sftpDescriptor);
  });

  it('has a descriptor for every declared provider', () => {
    const providers = Object.values(FILE_STORAGE_PROVIDER);

    expect(providers.length).toBeGreaterThan(0);
    for (const provider of providers) {
      const descriptor = catalog.descriptor(provider);

      expect(typeof descriptor.parse).toBe('function');
      expect(typeof descriptor.write).toBe('function');
      expect(typeof descriptor.testConnection).toBe('function');
      expect(typeof descriptor.template).toBe('string');
    }
  });
});
