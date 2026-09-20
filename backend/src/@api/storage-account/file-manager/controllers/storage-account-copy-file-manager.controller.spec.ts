import type { Mock, Mocked } from 'vitest';
import { StorageAccountFileManagerFileInput } from '@api/graphql.js';
import {
  StorageAccountFileManagerFile,
  StorageAccountFileManagerService,
} from '@app/storage-account/file-manager/index.js';

import { StorageAccountCopyFileManagerController } from './storage-account-copy-file-manager.controller.js';

describe('StorageAccountCopyFileManagerController', () => {
  const fileManagerService = { copy: vi.fn() } as unknown as StorageAccountFileManagerService;
  let controller: StorageAccountCopyFileManagerController;

  beforeEach(() => {
    vi.clearAllMocks();
    controller = new StorageAccountCopyFileManagerController(fileManagerService);
  });

  it('delegates to StorageAccountFileManagerService.copy(src, dest) and returns its result', async () => {
    const src: StorageAccountFileManagerFileInput = {
      filename: 'source.txt',
      relativePathSegments: ['a'],
    };
    const dest: StorageAccountFileManagerFileInput = {
      filename: 'destination.txt',
      relativePathSegments: ['b'],
    };
    const copied: StorageAccountFileManagerFile = {
      id: 'uuid-1',
      originFilename: 'source.txt',
      filename: 'destination.txt',
      mimetype: 'text/plain',
      extension: '.txt',
      relativePathSegments: ['b'],
      isUploaded: true,
    };
    (fileManagerService.copy as Mock).mockResolvedValue(copied);

    const result = await controller.copy(src, dest);

    expect(fileManagerService.copy).toHaveBeenCalledWith(src, dest);
    expect(result).toBe(copied);
  });
});
