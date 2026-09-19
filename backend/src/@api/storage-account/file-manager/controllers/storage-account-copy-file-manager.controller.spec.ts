// The `@Auth` decorator on this controller transitively pulls
// `@aurora/modules/authentication.module.ts`, which references
// `AuroraHubConsumerAdapter` (imports `jwks-rsa`, ESM-only — not transformed
// by ts-jest). Mocked BEFORE any import, per the documented "Jest + @Auth ESM
// limitation" (catalyst-backend-testing SKILL.md) — same workaround used by
// `authentication.module.spec.ts` and the storage-account GraphQL e2e spec.
// Mocked via the `aurora-hub/` sub-barrel (HR-BARRELS-004), matching what production code
// (`authentication.module.ts`, `authentication-strategy.factory.ts`) now imports: mocking a
// specifier different from production's leaves the real adapter loadable (vi.mock keys on the resolved module path).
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
