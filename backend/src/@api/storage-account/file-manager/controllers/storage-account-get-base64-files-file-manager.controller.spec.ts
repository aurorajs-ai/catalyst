// See storage-account-copy-file-manager.controller.spec.ts header — same
// documented "Jest + @Auth ESM limitation" workaround.
jest.mock(
  '@aurora/modules/authentication/infrastructure/strategies/aurora-hub/aurora-hub-consumer.adapter',
  () => ({
    AuroraHubConsumerAdapter: class AuroraHubConsumerAdapterMock {
      getPassportOptions() {
        return { jwtFromRequest: () => null, secretOrKey: 'mock' };
      }
      validate(): Promise<Record<string, never>> {
        return Promise.resolve({});
      }
    },
  }),
);

import { StorageAccountFileManagerFileInput } from '@api/graphql';
import {
  StorageAccountFileManagerBase64,
  StorageAccountFileManagerService,
} from '@app/storage-account/file-manager';

import { StorageAccountGetBase64FilesFileManagerController } from './storage-account-get-base64-files-file-manager.controller';

describe('StorageAccountGetBase64FilesFileManagerController', () => {
  const fileManagerService = { getBase64Files: jest.fn() } as unknown as StorageAccountFileManagerService;
  let controller: StorageAccountGetBase64FilesFileManagerController;

  beforeEach(() => {
    jest.clearAllMocks();
    controller = new StorageAccountGetBase64FilesFileManagerController(fileManagerService);
  });

  it('delegates the request body array to StorageAccountFileManagerService.getBase64Files and returns its result', async () => {
    const files: StorageAccountFileManagerFileInput[] = [
      { filename: 'a.pdf', relativePathSegments: ['documents'] },
      { filename: 'b.pdf', relativePathSegments: ['documents'] },
    ];
    const base64Results: StorageAccountFileManagerBase64[] = [{ base64: 'YQ==' }, { base64: 'Yg==' }];
    (fileManagerService.getBase64Files as jest.Mock).mockResolvedValue(base64Results);

    const result = await controller.getBase64Files(files);

    expect(fileManagerService.getBase64Files).toHaveBeenCalledWith(files);
    expect(result).toBe(base64Results);
  });
});
