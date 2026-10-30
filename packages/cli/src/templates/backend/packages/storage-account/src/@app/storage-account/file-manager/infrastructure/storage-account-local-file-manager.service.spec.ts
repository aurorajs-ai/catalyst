import { BadRequestException } from '@nestjs/common';
import { existsSync, writeFileSync } from 'node:fs';
import { rm } from 'node:fs/promises';
import { join } from 'node:path';
import { Readable } from 'node:stream';

import {
  StorageAccountFileManagerFileInput,
  StorageAccountFileManagerFileUploadedInput,
  StorageAccountLocalFileManagerService,
} from '@app/storage-account/file-manager/index.js';

// Reads the whole readable stream into a single Buffer, so tests can assert
// on the exact bytes the stream yields.
async function readStreamToBuffer(stream: Readable): Promise<Buffer> {
  const chunks: Buffer[] = [];
  for await (const chunk of stream) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
  }
  return Buffer.concat(chunks);
}

// Builds an uploaded-file input backed by an in-memory readable stream, the
// same shape the GraphQL Upload resolver mapping will produce in a later slice.
function buildUploadedInput(
  id: string,
  contents: string,
  originFilename: string,
  mimetype: string,
): StorageAccountFileManagerFileUploadedInput {
  return {
    id,
    file: {
      stream: Readable.from(Buffer.from(contents)),
      filename: originFilename,
      mimetype,
    },
    relativePathSegments: ['documents'],
    containerName: 'test-container',
  };
}

describe('StorageAccountLocalFileManagerService', () => {
  // Fs.storagePublicBasePath() resolves join(process.cwd(), STORAGE_ACCOUNT_PUBLIC_PATH),
  // so the public root MUST be a path relative to cwd, not an absolute tmp path.
  const publicRootName = `.tmp-storage-fm-${Date.now()}-${Math.random().toString(36).slice(2)}`;
  const publicRootAbsolute = join(process.cwd(), publicRootName);
  let service: StorageAccountLocalFileManagerService;

  beforeAll(() => {
    process.env.STORAGE_ACCOUNT_PUBLIC_PATH = publicRootName;
    process.env.STORAGE_ACCOUNT_URL = 'http://localhost:3000';
  });

  beforeEach(() => {
    service = new StorageAccountLocalFileManagerService();
  });

  afterAll(async () => {
    await rm(publicRootAbsolute, { recursive: true, force: true });
  });

  describe('uploadFile', () => {
    it('persists the file under the public root and returns an isUploaded descriptor', async () => {
      const input = buildUploadedInput('upload-1', 'hello world', 'photo.png', 'image/png');

      const descriptor = await service.uploadFile(input);

      expect(descriptor.id).toBe('upload-1');
      expect(descriptor.filename).toBe('upload-1.png');
      expect(descriptor.originFilename).toBe('photo.png');
      expect(descriptor.mimetype).toBe('image/png');
      expect(descriptor.extension).toBe('.png');
      expect(descriptor.relativePathSegments).toEqual(['documents']);
      expect(descriptor.containerName).toBe('test-container');
      expect(descriptor.size).toBe(Buffer.from('hello world').length);
      expect(descriptor.url).toBe(
        'http://localhost:3000/' + publicRootName + '/documents/upload-1.png',
      );
      expect(descriptor.isUploaded).toBe(true);
      expect(descriptor.meta).toEqual({});
      expect(existsSync(join(publicRootAbsolute, 'documents', 'upload-1.png'))).toBe(true);
    });

    it('normalizes a .jpeg extension to .jpg', async () => {
      const input = buildUploadedInput('upload-jpeg', 'data', 'picture.JPEG', 'image/jpeg');

      const descriptor = await service.uploadFile(input);

      expect(descriptor.extension).toBe('.jpg');
      expect(descriptor.filename).toBe('upload-jpeg.jpg');
    });

    it('does NOT expose any of the removed library/crop fields', async () => {
      const input = buildUploadedInput('upload-2', 'x', 'a.png', 'image/png');

      const descriptor = await service.uploadFile(input);

      expect(descriptor).not.toHaveProperty('isCropable');
      expect(descriptor).not.toHaveProperty('hasCreateLibrary');
      expect(descriptor).not.toHaveProperty('library');
      expect(descriptor).not.toHaveProperty('libraryId');
      expect(descriptor).not.toHaveProperty('libraryFilename');
    });
  });

  // D3 — the private branch (visibility: 'private') writes under
  // STORAGE_ACCOUNT_PRIVATE_PATH via the shared resolver, never the public
  // root; the descriptor carries `visibility: 'private'` and the canonical
  // UNSIGNED `/api/storage-account/file-manager/private/...` reference (D2 —
  // signing is per-read, never at write time). Public/absent is unchanged.
  describe('uploadFile visibility routing', () => {
    const privateRootName = `.tmp-storage-fm-private-${Date.now()}-${Math.random().toString(36).slice(2)}`;
    const privateRootAbsolute = join(process.cwd(), privateRootName);

    beforeAll(() => {
      process.env.STORAGE_ACCOUNT_PRIVATE_PATH = privateRootName;
    });

    afterAll(async () => {
      await rm(privateRootAbsolute, { recursive: true, force: true });
    });

    it("writes under the private root (not the public root) when visibility is 'private'", async () => {
      const input = buildUploadedInput('priv-1', 'top secret', 'invoice.pdf', 'application/pdf');

      await service.uploadFile(input, { visibility: 'private' });

      expect(existsSync(join(privateRootAbsolute, 'documents', 'priv-1.pdf'))).toBe(true);
      expect(existsSync(join(publicRootAbsolute, 'documents', 'priv-1.pdf'))).toBe(false);
    });

    it("stamps visibility: 'private' and an unsigned canonical private URL on the descriptor", async () => {
      const input = buildUploadedInput('priv-2', 'top secret', 'invoice.pdf', 'application/pdf');

      const descriptor = await service.uploadFile(input, { visibility: 'private' });

      expect(descriptor.visibility).toBe('private');
      expect(descriptor.url).toBe('/api/storage-account/file-manager/private/documents/priv-2.pdf');
      expect(descriptor.url).not.toContain('?');
      expect(descriptor.isUploaded).toBe(true);
      expect(descriptor.size).toBe(Buffer.from('top secret').length);
    });

    it('leaves a PUBLIC upload (explicit) unchanged — public root, no visibility field', async () => {
      const input = buildUploadedInput('pub-1', 'not secret', 'photo.png', 'image/png');

      const descriptor = await service.uploadFile(input, { visibility: 'public' });

      expect(existsSync(join(publicRootAbsolute, 'documents', 'pub-1.png'))).toBe(true);
      expect(descriptor).not.toHaveProperty('visibility');
      expect(descriptor.url).toBe(
        'http://localhost:3000/' + publicRootName + '/documents/pub-1.png',
      );
    });

    it('leaves an upload with NO visibility (absent) unchanged — public root, no visibility field', async () => {
      const input = buildUploadedInput('pub-2', 'not secret', 'photo.png', 'image/png');

      const descriptor = await service.uploadFile(input);

      expect(existsSync(join(publicRootAbsolute, 'documents', 'pub-2.png'))).toBe(true);
      expect(descriptor).not.toHaveProperty('visibility');
    });

    it('rejects a private upload whose relativePathSegments escape the private root', async () => {
      const input = buildUploadedInput('priv-escape', 'malicious', 'x.png', 'image/png');
      input.relativePathSegments = ['..', '..', 'tmp'];

      await expect(service.uploadFile(input, { visibility: 'private' })).rejects.toBeInstanceOf(
        BadRequestException,
      );
    });

    // deleteFile is reached only through the cross-BC port, server side: a
    // consumer passes back the visibility of the descriptor it stored.
    it("deleteFile with visibility 'private' removes the file under the private root", async () => {
      const input = buildUploadedInput('priv-del', 'top secret', 'invoice.pdf', 'application/pdf');
      const descriptor = await service.uploadFile(input, { visibility: 'private' });
      const absolutePath = join(privateRootAbsolute, 'documents', 'priv-del.pdf');
      expect(existsSync(absolutePath)).toBe(true);

      await service.deleteFile({
        filename: descriptor.filename,
        relativePathSegments: descriptor.relativePathSegments,
        visibility: descriptor.visibility,
      });

      expect(existsSync(absolutePath)).toBe(false);
    });

    it("deleteFile with visibility 'private' rejects segments escaping the private root", async () => {
      await expect(
        service.deleteFile({
          filename: 'x.pdf',
          relativePathSegments: ['..', '..', 'tmp'],
          visibility: 'private',
        }),
      ).rejects.toBeInstanceOf(BadRequestException);
    });

    // readFile is the server-side read for internal consumers (e.g. OCR): like
    // deleteFile it honours the visibility stored in the descriptor, and it
    // returns bytes to the caller process only, never over HTTP.
    it("readFile with visibility 'private' returns the bytes stored under the private root", async () => {
      const input = buildUploadedInput('priv-read', 'top secret', 'invoice.pdf', 'application/pdf');
      const descriptor = await service.uploadFile(input, { visibility: 'private' });

      const content = await service.readFile({
        filename: descriptor.filename,
        relativePathSegments: descriptor.relativePathSegments,
        visibility: descriptor.visibility,
      });

      expect(content.toString()).toBe('top secret');
    });

    it('readFile without visibility reads the public root, not the private one', async () => {
      const privateInput = buildUploadedInput(
        'same-name',
        'private bytes',
        'a.pdf',
        'application/pdf',
      );
      const publicInput = buildUploadedInput(
        'same-name',
        'public bytes',
        'a.pdf',
        'application/pdf',
      );
      await service.uploadFile(privateInput, { visibility: 'private' });
      const publicDescriptor = await service.uploadFile(publicInput);

      const content = await service.readFile({
        filename: publicDescriptor.filename,
        relativePathSegments: publicDescriptor.relativePathSegments,
      });

      expect(content.toString()).toBe('public bytes');
    });

    it("readFile with visibility 'private' rejects segments escaping the private root", async () => {
      await expect(
        service.readFile({
          filename: 'x.pdf',
          relativePathSegments: ['..', '..', 'tmp'],
          visibility: 'private',
        }),
      ).rejects.toBeInstanceOf(BadRequestException);
    });

    it('readFile rejects a missing file with a generic message', async () => {
      await expect(
        service.readFile({
          filename: 'does-not-exist.pdf',
          relativePathSegments: ['documents'],
          visibility: 'private',
        }),
      ).rejects.toThrow('Attachment file not found');
    });

    // Only deleteFile and readFile honour `visibility`: a read or copy naming the private
    // side is rejected, so private bytes are reachable only through a signed URL.
    describe("public operations reject visibility 'private'", () => {
      // `pub-1.png` exists in the public root (uploaded above), so a rejection
      // can only come from the `visibility` field, never from a missing file.
      const privateReference: StorageAccountFileManagerFileInput = {
        filename: 'pub-1.png',
        relativePathSegments: ['documents'],
        visibility: 'private',
      };
      const publicReference: StorageAccountFileManagerFileInput = {
        filename: 'copy-target.png',
        relativePathSegments: ['documents'],
      };

      it('getBase64File', async () => {
        await expect(service.getBase64File(privateReference)).rejects.toBeInstanceOf(
          BadRequestException,
        );
      });

      it('getStreamFile', async () => {
        await expect(service.getStreamFile(privateReference)).rejects.toBeInstanceOf(
          BadRequestException,
        );
      });

      it('copy (source or destination)', async () => {
        await expect(service.copy(privateReference, publicReference)).rejects.toBeInstanceOf(
          BadRequestException,
        );
        await expect(service.copy(publicReference, privateReference)).rejects.toBeInstanceOf(
          BadRequestException,
        );
      });
    });
  });

  describe('uploadFiles', () => {
    it('persists every file and returns one descriptor per input', async () => {
      const inputs = [
        buildUploadedInput('multi-1', 'one', 'one.txt', 'text/plain'),
        buildUploadedInput('multi-2', 'two', 'two.txt', 'text/plain'),
      ];

      const descriptors = await service.uploadFiles(inputs);

      expect(descriptors).toHaveLength(2);
      expect(descriptors.every((descriptor) => descriptor.isUploaded)).toBe(true);
      expect(existsSync(join(publicRootAbsolute, 'documents', 'multi-1.txt'))).toBe(true);
      expect(existsSync(join(publicRootAbsolute, 'documents', 'multi-2.txt'))).toBe(true);
    });
  });

  describe('getBase64File / getBase64Files', () => {
    it('reads a stored file and returns its base64 contents', async () => {
      await service.uploadFile(buildUploadedInput('b64-1', 'base64 me', 'b.txt', 'text/plain'));
      const fileInput: StorageAccountFileManagerFileInput = {
        filename: 'b64-1.txt',
        relativePathSegments: ['documents'],
      };

      const result = await service.getBase64File(fileInput);

      expect(result.base64).toBe(Buffer.from('base64 me').toString('base64'));
    });

    it('reads several stored files', async () => {
      await service.uploadFile(buildUploadedInput('b64-2', 'aaa', 'a.txt', 'text/plain'));
      await service.uploadFile(buildUploadedInput('b64-3', 'bbb', 'c.txt', 'text/plain'));

      const results = await service.getBase64Files([
        { filename: 'b64-2.txt', relativePathSegments: ['documents'] },
        { filename: 'b64-3.txt', relativePathSegments: ['documents'] },
      ]);

      expect(results.map((result) => result.base64)).toEqual([
        Buffer.from('aaa').toString('base64'),
        Buffer.from('bbb').toString('base64'),
      ]);
    });

    it('throws BadRequestException when the file is missing', async () => {
      await expect(
        service.getBase64File({ filename: 'missing.txt', relativePathSegments: ['documents'] }),
      ).rejects.toBeInstanceOf(BadRequestException);
    });
  });

  describe('getStreamFile', () => {
    it('returns a readable stream of the file bytes', async () => {
      await service.uploadFile(
        buildUploadedInput('stream-1', 'stream contents', 's.txt', 'text/plain'),
      );

      const stream = await service.getStreamFile({
        filename: 'stream-1.txt',
        relativePathSegments: ['documents'],
      });

      expect(stream).toBeInstanceOf(Readable);
      const buffer = await readStreamToBuffer(stream);
      expect(buffer.toString()).toBe('stream contents');
    });
  });

  describe('deleteFile', () => {
    it('removes the file asynchronously (returns a Promise)', async () => {
      await service.uploadFile(buildUploadedInput('del-1', 'delete me', 'd.txt', 'text/plain'));
      const absolutePath = join(publicRootAbsolute, 'documents', 'del-1.txt');
      expect(existsSync(absolutePath)).toBe(true);

      const pending = service.deleteFile({
        filename: 'del-1.txt',
        relativePathSegments: ['documents'],
      });
      expect(pending).toBeInstanceOf(Promise);
      await pending;

      expect(existsSync(absolutePath)).toBe(false);
    });

    it('is idempotent when the file does not exist', async () => {
      await expect(
        service.deleteFile({ filename: 'never.txt', relativePathSegments: ['documents'] }),
      ).resolves.toBeUndefined();
    });
  });

  describe('copy', () => {
    it('copies the file asynchronously and returns the destination descriptor', async () => {
      await service.uploadFile(
        buildUploadedInput('copy-src', 'copy contents', 'src.txt', 'text/plain'),
      );

      const pending = service.copy(
        { filename: 'copy-src.txt', relativePathSegments: ['documents'] },
        {
          filename: 'copy-dest.txt',
          relativePathSegments: ['documents', 'copies'],
          containerName: 'dest',
        },
      );
      expect(pending).toBeInstanceOf(Promise);
      const descriptor = await pending;

      expect(descriptor).toBeDefined();
      expect(descriptor.filename).toBe('copy-dest.txt');
      expect(descriptor.relativePathSegments).toEqual(['documents', 'copies']);
      expect(descriptor.containerName).toBe('dest');
      expect(descriptor.isUploaded).toBe(true);
      expect(descriptor.size).toBe(Buffer.from('copy contents').length);
      expect(existsSync(join(publicRootAbsolute, 'documents', 'copies', 'copy-dest.txt'))).toBe(
        true,
      );
    });
  });

  // Path-traversal hardening. The public root's PARENT is process.cwd()
  // (publicRootAbsolute = join(cwd, publicRootName)), so a single `..` segment
  // reaches cwd — where we plant an "outside" target the attacker aims for.
  describe('path traversal hardening', () => {
    const outsideSecretName = `outside-secret-${Date.now()}-${Math.random().toString(36).slice(2)}.txt`;
    const outsideSecretPath = join(process.cwd(), outsideSecretName);
    const outsideSecretContents = 'TOP-SECRET do-not-leak';

    // The `..`-based escape targets below collapse to fixed locations regardless
    // of the random public-root name. Scrub them around every test so a stale
    // artifact (e.g. from a run against a regressed guard) can never turn an
    // "escapes → wrote nothing outside" assertion into a false pass or fail.
    const escapedArtifactPaths = [
      join(publicRootAbsolute, '..', '..', 'tmp', 'escape-1.png'),
      join(publicRootAbsolute, 'documents', '..', '..', 'evil.png'),
      join(publicRootAbsolute, '..', 'copied-outside.txt'),
    ];

    const scrubEscapedArtifacts = async (): Promise<void> => {
      await Promise.all(escapedArtifactPaths.map((path) => rm(path, { force: true })));
    };

    beforeEach(async () => {
      await scrubEscapedArtifacts();
      writeFileSync(outsideSecretPath, outsideSecretContents);
    });

    afterEach(async () => {
      await rm(outsideSecretPath, { force: true });
      await scrubEscapedArtifacts();
    });

    it('uploadFile rejects relativePathSegments that escape the public root and writes nothing outside', async () => {
      const input = buildUploadedInput('escape-1', 'malicious', 'x.png', 'image/png');
      input.relativePathSegments = ['..', '..', 'tmp'];
      const escapedPath = join(publicRootAbsolute, '..', '..', 'tmp', 'escape-1.png');

      await expect(service.uploadFile(input)).rejects.toBeInstanceOf(BadRequestException);
      expect(existsSync(escapedPath)).toBe(false);
    });

    it('uploadFile rejects a traversing filePayload.id that would produce a path-bearing filename', async () => {
      const input = buildUploadedInput('../../evil', 'malicious', 'x.png', 'image/png');
      const escapedPath = join(publicRootAbsolute, 'documents', '..', '..', 'evil.png');

      await expect(service.uploadFile(input)).rejects.toBeInstanceOf(BadRequestException);
      expect(existsSync(escapedPath)).toBe(false);
    });

    it('getBase64File rejects a `..` segment targeting a real file outside the root and does not leak it', async () => {
      expect(existsSync(outsideSecretPath)).toBe(true);

      await expect(
        service.getBase64File({ filename: outsideSecretName, relativePathSegments: ['..'] }),
      ).rejects.toBeInstanceOf(BadRequestException);
    });

    it('getBase64File rejects a traversal encoded in the filename', async () => {
      await expect(
        service.getBase64File({
          filename: `../../${outsideSecretName}`,
          relativePathSegments: ['documents'],
        }),
      ).rejects.toBeInstanceOf(BadRequestException);
    });

    it('getStreamFile rejects a `..` segment targeting a real file outside the root', async () => {
      await expect(
        service.getStreamFile({ filename: outsideSecretName, relativePathSegments: ['..'] }),
      ).rejects.toBeInstanceOf(BadRequestException);
    });

    it('deleteFile rejects traversal and leaves the outside file intact', async () => {
      await expect(
        service.deleteFile({ filename: outsideSecretName, relativePathSegments: ['..'] }),
      ).rejects.toBeInstanceOf(BadRequestException);
      expect(existsSync(outsideSecretPath)).toBe(true);
    });

    it('copy rejects a traversing source', async () => {
      await expect(
        service.copy(
          { filename: outsideSecretName, relativePathSegments: ['..'] },
          { filename: 'copied.txt', relativePathSegments: ['documents'] },
        ),
      ).rejects.toBeInstanceOf(BadRequestException);
    });

    it('copy rejects a traversing destination and writes nothing outside', async () => {
      await service.uploadFile(
        buildUploadedInput('copy-guard-src', 'contents', 'src.txt', 'text/plain'),
      );
      const escapedPath = join(publicRootAbsolute, '..', 'copied-outside.txt');

      await expect(
        service.copy(
          { filename: 'copy-guard-src.txt', relativePathSegments: ['documents'] },
          { filename: 'copied-outside.txt', relativePathSegments: ['..'] },
        ),
      ).rejects.toBeInstanceOf(BadRequestException);
      expect(existsSync(escapedPath)).toBe(false);
    });

    it('does NOT leak the absolute filesystem path in the not-found error message', async () => {
      let thrown: unknown;
      try {
        await service.getBase64File({
          filename: 'missing.txt',
          relativePathSegments: ['documents'],
        });
      } catch (error) {
        thrown = error;
      }

      expect(thrown).toBeInstanceOf(BadRequestException);
      expect((thrown as BadRequestException).message).not.toContain(publicRootAbsolute);
    });

    it('still serves a legitimate in-root file (regression)', async () => {
      await service.uploadFile(
        buildUploadedInput('legit-1', 'legit contents', 'l.txt', 'text/plain'),
      );

      const result = await service.getBase64File({
        filename: 'legit-1.txt',
        relativePathSegments: ['documents'],
      });

      expect(result.base64).toBe(Buffer.from('legit contents').toString('base64'));
    });
  });
});
