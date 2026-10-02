import { ForbiddenException, NotFoundException, StreamableFile } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { mkdir, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { Readable } from 'node:stream';
import request from 'supertest';

import { storageAccountSignPrivateUrl } from '@app/storage-account/shared/index.js';

import { StorageAccountGetPrivateFileController } from './storage-account-get-private-file.controller.js';

const SIGNING_SECRET_ENV_KEY = 'STORAGE_ACCOUNT_SIGNING_SECRET';
const PRIVATE_PATH_ENV_KEY = 'STORAGE_ACCOUNT_PRIVATE_PATH';
const TEN_MINUTES_MS = 10 * 60 * 1000;

async function readStreamableFile(streamable: StreamableFile): Promise<string> {
  const stream = streamable.getStream() as Readable;
  const chunks: Buffer[] = [];
  for await (const chunk of stream) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
  }
  return Buffer.concat(chunks).toString();
}

describe('StorageAccountGetPrivateFileController', () => {
  // Private root MUST be relative to cwd (resolved via process.cwd() + env).
  const privateRootName = `.tmp-storage-private-${Date.now()}-${Math.random().toString(36).slice(2)}`;
  const privateRootAbsolute = join(process.cwd(), privateRootName);
  const relativePath = 'documents/secret.pdf';
  const fileContents = 'top secret contents';

  const snapshot = {
    secret: process.env[SIGNING_SECRET_ENV_KEY],
    privatePath: process.env[PRIVATE_PATH_ENV_KEY],
  };

  let controller: StorageAccountGetPrivateFileController;

  beforeAll(async () => {
    process.env[SIGNING_SECRET_ENV_KEY] = 'controller-unit-test-secret';
    process.env[PRIVATE_PATH_ENV_KEY] = privateRootName;
    await mkdir(join(privateRootAbsolute, 'documents'), { recursive: true });
    await writeFile(join(privateRootAbsolute, 'documents', 'secret.pdf'), fileContents);
  });

  beforeEach(() => {
    controller = new StorageAccountGetPrivateFileController();
  });

  afterAll(async () => {
    await rm(privateRootAbsolute, { recursive: true, force: true });
    if (snapshot.secret === undefined) delete process.env[SIGNING_SECRET_ENV_KEY];
    else process.env[SIGNING_SECRET_ENV_KEY] = snapshot.secret;
    if (snapshot.privatePath === undefined) delete process.env[PRIVATE_PATH_ENV_KEY];
    else process.env[PRIVATE_PATH_ENV_KEY] = snapshot.privatePath;
  });

  it('streams the file with a 200-style StreamableFile for a valid, unexpired signature', async () => {
    const { exp, sig } = storageAccountSignPrivateUrl(relativePath, TEN_MINUTES_MS);

    const result = await controller.getPrivateFile(relativePath, String(exp), sig);

    expect(result).toBeInstanceOf(StreamableFile);
    expect(await readStreamableFile(result)).toBe(fileContents);
  });

  // A served file is never trusted as active content: an `.svg` or `.html`
  // with script must not execute in the backend origin, and the browser must
  // not sniff a different type than the one declared. Asserted over HTTP so
  // the headers are checked as the browser receives them.
  it('serves the file with script-src none CSP and nosniff headers', async () => {
    const moduleRef = await Test.createTestingModule({
      controllers: [StorageAccountGetPrivateFileController],
    }).compile();
    const app = moduleRef.createNestApplication();
    await app.init();

    try {
      const { exp, sig } = storageAccountSignPrivateUrl(relativePath, TEN_MINUTES_MS);

      const response = await request(app.getHttpServer())
        .get(`/storage-account/file-manager/private/${relativePath}`)
        .query({ exp, sig })
        .expect(200);

      expect(response.headers['content-security-policy']).toBe("script-src 'none'");
      expect(response.headers['x-content-type-options']).toBe('nosniff');
    } finally {
      await app.close();
    }
  });

  it('rejects a tampered signature with 403 and streams nothing', async () => {
    const { exp, sig } = storageAccountSignPrivateUrl(relativePath, TEN_MINUTES_MS);
    const tamperedSig = sig.slice(0, -1) + (sig.at(-1) === '0' ? '1' : '0');

    await expect(
      controller.getPrivateFile(relativePath, String(exp), tamperedSig),
    ).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('rejects an expired signature with 403', async () => {
    const { exp, sig } = storageAccountSignPrivateUrl(relativePath, -TEN_MINUTES_MS);

    await expect(controller.getPrivateFile(relativePath, String(exp), sig)).rejects.toBeInstanceOf(
      ForbiddenException,
    );
  });

  it('rejects a path-traversal attempt with 403 (no file read)', async () => {
    // A traversal path can never be signed (canonicalization throws), so forge exp+sig.
    const forgedExp = Math.floor(Date.now() / 1000) + 600;

    await expect(
      controller.getPrivateFile('../../etc/passwd', String(forgedExp), 'deadbeef'),
    ).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('returns 404 when the signature is valid but the file is genuinely missing', async () => {
    const missingRelativePath = 'documents/does-not-exist.pdf';
    const { exp, sig } = storageAccountSignPrivateUrl(missingRelativePath, TEN_MINUTES_MS);

    await expect(
      controller.getPrivateFile(missingRelativePath, String(exp), sig),
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  // D5 — the containment step now delegates to the SAME shared resolver the
  // local file-manager's private WRITE branch uses. Any resolver failure
  // (including this fail-closed case) is converted to the endpoint's
  // existing 403 contract, never a raw 400/500 leak.
  it('rejects with 403 when STORAGE_ACCOUNT_PRIVATE_PATH becomes unset between signing and serving (shared containment, fail-closed)', async () => {
    const { exp, sig } = storageAccountSignPrivateUrl(relativePath, TEN_MINUTES_MS);
    delete process.env[PRIVATE_PATH_ENV_KEY];

    try {
      await expect(
        controller.getPrivateFile(relativePath, String(exp), sig),
      ).rejects.toBeInstanceOf(ForbiddenException);
    } finally {
      process.env[PRIVATE_PATH_ENV_KEY] = privateRootName;
    }
  });
});
