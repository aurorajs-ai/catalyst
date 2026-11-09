import { ToolsFileStorageConnectionTestService } from '@app/tools/file-storage/shared/services/index.js';
import { Test } from '@nestjs/testing';

import { ToolsTestConnectionFileStorageHandler } from './tools-test-connection-file-storage.handler.js';

const handlerMeta = { timezone: 'UTC', repositoryOptions: { auditing: null } } as never;
const ID = 'f47ac10b-58cc-4372-a567-0e02b2c3d479';

describe('ToolsTestConnectionFileStorageHandler', () => {
  let handler: ToolsTestConnectionFileStorageHandler;
  const connectionTest = { main: vi.fn() };

  beforeEach(async () => {
    vi.clearAllMocks();

    const moduleRef = await Test.createTestingModule({
      providers: [
        ToolsTestConnectionFileStorageHandler,
        { provide: ToolsFileStorageConnectionTestService, useValue: connectionTest },
      ],
    }).compile();

    handler = moduleRef.get(ToolsTestConnectionFileStorageHandler);
  });

  it('delegates to the connection-test service with the id and returns its answer', async () => {
    connectionTest.main.mockResolvedValue({ success: false, errorCode: 'HOST_KEY_MISMATCH' });

    const result = await handler.main({ id: ID }, undefined, handlerMeta);

    expect(result).toEqual({ success: false, errorCode: 'HOST_KEY_MISMATCH' });
    expect(connectionTest.main).toHaveBeenCalledWith(ID, undefined, handlerMeta);
  });

  it('answers success without an error code on a passing test', async () => {
    connectionTest.main.mockResolvedValue({ success: true });

    await expect(handler.main({ id: ID }, undefined, handlerMeta)).resolves.toEqual({
      success: true,
    });
  });

  it('lets a failure of the service (an unknown id) surface', async () => {
    const notFound = new Error('not found');
    connectionTest.main.mockRejectedValue(notFound);

    await expect(handler.main({ id: ID }, undefined, handlerMeta)).rejects.toBe(notFound);
  });
});
