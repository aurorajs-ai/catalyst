import { Readable } from 'node:stream';

import { ToolsFileStorageWriterService } from '@app/tools/file-storage/shared/services/index.js';
import { Test } from '@nestjs/testing';

import { ToolsFileStorageWriterAdapter } from './tools-file-storage-writer.adapter.js';

const ID = 'f47ac10b-58cc-4372-a567-0e02b2c3d479';

describe('ToolsFileStorageWriterAdapter', () => {
  let adapter: ToolsFileStorageWriterAdapter;
  const writer = { write: vi.fn(), testConnection: vi.fn() };

  beforeEach(async () => {
    vi.clearAllMocks();

    const moduleRef = await Test.createTestingModule({
      providers: [
        ToolsFileStorageWriterAdapter,
        { provide: ToolsFileStorageWriterService, useValue: writer },
      ],
    }).compile();

    adapter = moduleRef.get(ToolsFileStorageWriterAdapter);
  });

  it('delegates the write to the writer service with the id and the request, and returns its result', async () => {
    const request = {
      path: '2026/11/a.pdf',
      content: Readable.from([Buffer.from('pdf')]),
      onConflict: 'overwrite' as const,
    };
    writer.write.mockResolvedValue({ path: '2026/11/a.pdf', providerRef: '/base/2026/11/a.pdf' });

    const result = await adapter.write(ID, request);

    expect(result).toEqual({ path: '2026/11/a.pdf', providerRef: '/base/2026/11/a.pdf' });
    expect(writer.write).toHaveBeenCalledTimes(1);
    expect(writer.write).toHaveBeenCalledWith(ID, request);
  });

  it('lets a failure of the writer surface unchanged', async () => {
    const failure = new Error('boom');
    writer.write.mockRejectedValue(failure);

    await expect(
      adapter.write(ID, { path: 'a', content: Readable.from([]), onConflict: 'fail' }),
    ).rejects.toBe(failure);
  });

  it('delegates the connection test to the writer service', async () => {
    writer.testConnection.mockResolvedValue({ success: false, errorCode: 'CONNECTION_FAILED' });

    const result = await adapter.testConnection(ID);

    expect(result).toEqual({ success: false, errorCode: 'CONNECTION_FAILED' });
    expect(writer.testConnection).toHaveBeenCalledWith(ID);
  });
});
