import { Readable } from 'node:stream';

import { storageAccountMapMulterFileWithStream } from './storage-account-map-multer-file-with-stream.function.js';

async function readAll(stream: Readable): Promise<Buffer> {
  const chunks: Buffer[] = [];
  for await (const chunk of stream) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
  }
  return Buffer.concat(chunks);
}

describe('storageAccountMapMulterFileWithStream', () => {
  it('maps a multer memory file + payload into the domain upload input with a readable stream', async () => {
    const file = {
      buffer: Buffer.from('hello world'),
      originalname: 'hello.txt',
      mimetype: 'text/plain',
    };
    const payload = { id: 'uuid-1', relativePathSegments: ['docs', 'nested'] };

    const result = storageAccountMapMulterFileWithStream(file, payload);

    expect(result.id).toBe('uuid-1');
    expect(result.relativePathSegments).toEqual(['docs', 'nested']);
    expect(result.file.filename).toBe('hello.txt');
    expect(result.file.mimetype).toBe('text/plain');
    expect(result.file.stream).toBeInstanceOf(Readable);
    await expect(readAll(result.file.stream)).resolves.toEqual(Buffer.from('hello world'));
  });

  it('passes containerName through when present in the payload', () => {
    const file = { buffer: Buffer.from('x'), originalname: 'a.bin', mimetype: 'application/octet-stream' };
    const payload = { id: 'uuid-2', relativePathSegments: ['root'], containerName: 'my-container' };

    const result = storageAccountMapMulterFileWithStream(file, payload);

    expect(result.containerName).toBe('my-container');
  });

  it('omits containerName (undefined, not null) when absent from the payload', () => {
    const file = { buffer: Buffer.from('x'), originalname: 'a.bin', mimetype: 'application/octet-stream' };
    const payload = { id: 'uuid-3', relativePathSegments: ['root'] };

    const result = storageAccountMapMulterFileWithStream(file, payload);

    expect(result.containerName).toBeUndefined();
  });
});
