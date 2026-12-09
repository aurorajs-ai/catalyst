describe('@aurora/modules/file-storage barrel', () => {
  // Dynamic import: the `@aurora` path alias only resolves through a real `import()`.
  it('exports the port surface and no adapter', async () => {
    const barrel = await import('@aurora/modules/file-storage/index.js');

    expect(Object.keys(barrel).sort()).toEqual([
      'FILE_STORAGE_CONFLICT_STRATEGY',
      'FILE_STORAGE_ERROR_CODE',
      'FILE_STORAGE_ERROR_KIND',
      'FILE_STORAGE_PROVIDER',
      'FileStorageCatalogProviders',
      'FileStorageError',
    ]);
  });

  it('names SFTP as the only provider', async () => {
    const { FILE_STORAGE_PROVIDER } = await import('@aurora/modules/file-storage/index.js');

    expect(Object.values(FILE_STORAGE_PROVIDER)).toEqual(['SFTP']);
  });
});
