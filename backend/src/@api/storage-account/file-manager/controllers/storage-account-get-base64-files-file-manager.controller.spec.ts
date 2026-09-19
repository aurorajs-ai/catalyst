// See storage-account-copy-file-manager.controller.spec.ts header — same
// documented "Jest + @Auth ESM limitation" workaround.
vi.mock('@aurora/modules/authentication/infrastructure/strategies/aurora-hub/index.js', () => ({
  AuroraHubConsumerAdapter: class AuroraHubConsumerAdapterMock {
    getPassportOptions() {
      return { jwtFromRequest: () => null, secretOrKey: 'mock' };
    }
    validate(): Promise<Record<string, never>> {
      return Promise.resolve({});
    }
  },
}));

import type { Mock } from 'vitest';
import { StorageAccountFileManagerFileInput } from '@api/graphql.js';
import {
  StorageAccountFileManagerBase64,
  StorageAccountFileManagerService,
} from '@app/storage-account/file-manager/index.js';

import { StorageAccountGetBase64FilesFileManagerController } from './storage-account-get-base64-files-file-manager.controller.js';

describe('StorageAccountGetBase64FilesFileManagerController', () => {
  const fileManagerService = {
    getBase64Files: vi.fn(),
  } as unknown as StorageAccountFileManagerService;
  let controller: StorageAccountGetBase64FilesFileManagerController;

  beforeEach(() => {
    vi.clearAllMocks();
    controller = new StorageAccountGetBase64FilesFileManagerController(fileManagerService);
  });

  it('delegates the request body array to StorageAccountFileManagerService.getBase64Files and returns its result', async () => {
    const files: StorageAccountFileManagerFileInput[] = [
      { filename: 'a.pdf', relativePathSegments: ['documents'] },
      { filename: 'b.pdf', relativePathSegments: ['documents'] },
    ];
    const base64Results: StorageAccountFileManagerBase64[] = [
      { base64: 'YQ==' },
      { base64: 'Yg==' },
    ];
    (fileManagerService.getBase64Files as Mock).mockResolvedValue(base64Results);

    const result = await controller.getBase64Files(files);

    expect(fileManagerService.getBase64Files).toHaveBeenCalledWith(files);
    expect(result).toBe(base64Results);
  });
});
