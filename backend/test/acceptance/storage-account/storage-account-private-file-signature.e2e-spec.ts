/**
 * e2e — `add-storage-account-bc`, task 8.1 (signature-gated private-file GET).
 *
 * Exercises the REAL `StorageAccountGetPrivateFileController` (public route, no
 * `@Auth`) behind its HMAC signature check. Minimal module (no database, no
 * full AppModule): the storage-account BC is stateless (design.md context —
 * "hand-written, stateless, sin tabla ni agregado"), so the controller is
 * wired standalone, mirroring `test/acceptance/health/health.e2e-spec.ts`'s
 * "minimal NestJS application" pattern rather than the full-AppModule pattern
 * used by aggregate-backed BCs.
 *
 * Signing uses the REAL production functions (`storageAccountSignPrivateUrl`
 * / `storageAccountVerifyPrivateUrlSignature`, the same ones the controller
 * and the local SAS service call) against a temp private-root directory and a
 * test-scoped `STORAGE_ACCOUNT_SIGNING_SECRET` — both env vars are read
 * fail-closed AT CALL TIME (not cached at import time; verified by reading
 * `storage-account-resolve-signing-secret.function.ts` and the controller's
 * `resolveWithinPrivateRoot`), so setting them in `beforeAll` is sufficient.
 *
 * Covers spec scenarios (storage-account-signed-url/spec.md):
 *   - Valid signature streams the file (200).
 *   - Tampered signature is rejected (403).
 *   - Expired signature is rejected (403).
 *   - Directory traversal attempt is blocked (403, file never read) — uses the
 *     `..%2F..%2Fetc%2Fpasswd`-style encoding from design.md D6 so the `..`
 *     segment survives transport as a literal segment for the wildcard route
 *     to decode, rather than being collapsed before the request is sent.
 */

// Deep import — NOT the `@api/storage-account/file-manager` barrel. That barrel
// re-exports the resolvers too, which pull in `@aurora/decorators` →
// `authentication.module` → the `aurora-hub-consumer.adapter` → `jwks-rsa`
// (ESM ts-jest cannot transform). This controller has no `@Auth` and no
// dependency on the auth module at all, so importing it directly sidesteps
// the ESM blocker entirely (see project memory "Jest + @Auth ESM limitation").
import { StorageAccountGetPrivateFileController } from '@api/storage-account/file-manager/controllers/storage-account-get-private-file.controller.js';
import {
  storageAccountSignPrivateUrl,
  storageAccountVerifyPrivateUrlSignature,
} from '@app/storage-account/shared-access-signature/index.js';
import { INestApplication, Module } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import request from 'supertest';
import { App } from 'supertest/types';

const TEST_SIGNING_SECRET = 'storage-account-e2e-signing-secret';
const KNOWN_FILE_RELATIVE_PATH = 'documents/report.txt';
const KNOWN_FILE_CONTENT = 'private e2e content — storage-account signature gate';

@Module({
  controllers: [StorageAccountGetPrivateFileController],
})
class PrivateFileTestModule {}

describe('storage-account private-file signature gate (e2e)', () => {
  let app: INestApplication<App>;
  let privateRootAbsolutePath: string;

  beforeAll(async () => {
    // Real temp dir OUTSIDE the repo tree, referenced relative to process.cwd()
    // the same way `resolveWithinPrivateRoot` resolves it (`resolve(process.cwd(), STORAGE_ACCOUNT_PRIVATE_PATH)`).
    privateRootAbsolutePath = await mkdtemp(join(tmpdir(), 'storage-account-e2e-private-'));
    process.env.STORAGE_ACCOUNT_PRIVATE_PATH = privateRootAbsolutePath;
    process.env.STORAGE_ACCOUNT_SIGNING_SECRET = TEST_SIGNING_SECRET;

    await mkdir(join(privateRootAbsolutePath, 'documents'), { recursive: true });
    await writeFile(join(privateRootAbsolutePath, KNOWN_FILE_RELATIVE_PATH), KNOWN_FILE_CONTENT);

    const moduleRef = await Test.createTestingModule({
      imports: [PrivateFileTestModule],
    }).compile();

    app = moduleRef.createNestApplication();
    await app.init();
  });

  afterAll(async () => {
    await app.close();
    delete process.env.STORAGE_ACCOUNT_PRIVATE_PATH;
    delete process.env.STORAGE_ACCOUNT_SIGNING_SECRET;
    await rm(privateRootAbsolutePath, { recursive: true, force: true });
  });

  it('sanity — the real sign/verify round-trip agrees before hitting HTTP', () => {
    const { exp, sig } = storageAccountSignPrivateUrl(KNOWN_FILE_RELATIVE_PATH, 60_000);
    expect(storageAccountVerifyPrivateUrlSignature(KNOWN_FILE_RELATIVE_PATH, exp, sig)).toBe(true);
  });

  it('GET with a valid, unexpired signature streams the file with 200', async () => {
    const { exp, sig } = storageAccountSignPrivateUrl(KNOWN_FILE_RELATIVE_PATH, 60_000);

    const res = await request(app.getHttpServer())
      .get(`/storage-account/file-manager/private/${KNOWN_FILE_RELATIVE_PATH}`)
      .query({ exp, sig })
      .buffer(true)
      .parse((response, callback) => {
        const chunks: Buffer[] = [];
        response.on('data', (chunk: Buffer) => chunks.push(chunk));
        response.on('end', () => callback(null, Buffer.concat(chunks)));
      })
      .expect(200);

    // `.txt` has no entry in the controller's content-type map, so it falls
    // back to `application/octet-stream` — superagent only auto-populates
    // `res.text` for recognized text mimetypes, hence the explicit buffering
    // parser above to read the raw streamed bytes regardless of content-type.
    expect((res.body as Buffer).toString('utf-8')).toBe(KNOWN_FILE_CONTENT);
  });

  it('GET with a tampered signature is rejected with 403 and streams nothing', async () => {
    const { exp, sig } = storageAccountSignPrivateUrl(KNOWN_FILE_RELATIVE_PATH, 60_000);
    const tamperedSig = sig.slice(0, -1) + (sig.at(-1) === '0' ? '1' : '0');

    const res = await request(app.getHttpServer())
      .get(`/storage-account/file-manager/private/${KNOWN_FILE_RELATIVE_PATH}`)
      .query({ exp, sig: tamperedSig })
      .expect(403);

    expect(res.text).not.toContain(KNOWN_FILE_CONTENT);
  });

  it('GET with an expired `exp` is rejected with 403 and streams nothing', async () => {
    // Negative expirationMs pushes `exp` into the past while still producing a
    // correctly-computed signature for that (already expired) exp — isolates
    // the "expired" branch from the "tampered signature" branch.
    const { exp, sig } = storageAccountSignPrivateUrl(KNOWN_FILE_RELATIVE_PATH, -60_000);

    const res = await request(app.getHttpServer())
      .get(`/storage-account/file-manager/private/${KNOWN_FILE_RELATIVE_PATH}`)
      .query({ exp, sig })
      .expect(403);

    expect(res.text).not.toContain(KNOWN_FILE_CONTENT);
  });

  it('a directory-traversal path is rejected and the escaped file is never read', async () => {
    // A file that legitimately exists OUTSIDE the private root — if traversal
    // ever succeeded, this is what would leak.
    const outsideSecretPath = join(
      privateRootAbsolutePath,
      '..',
      'storage-account-e2e-outside-secret.txt',
    );
    await writeFile(outsideSecretPath, 'THIS MUST NEVER BE SERVED');

    try {
      // `storageAccountSignPrivateUrl` itself THROWS for a `..`-bearing path
      // (canonicalization runs on sign too — same guard, both directions), so
      // there is no way to produce a "validly signed" traversal path at all.
      // This asserts that fail-closed property directly, then proves the HTTP
      // layer rejects the traversal attempt independently of signature
      // correctness (`storageAccountVerifyPrivateUrlSignature` canonicalizes
      // BEFORE comparing the HMAC, so it throws — caught by the controller as
      // a 403 — before any signature check happens).
      expect(() =>
        storageAccountSignPrivateUrl('../../storage-account-e2e-outside-secret.txt', 60_000),
      ).toThrow();

      const traversalRelativePath = '..%2F..%2Fstorage-account-e2e-outside-secret.txt';
      const futureExp = Math.floor(Date.now() / 1000) + 60;

      const res = await request(app.getHttpServer())
        .get(`/storage-account/file-manager/private/${traversalRelativePath}`)
        .query({ exp: futureExp, sig: 'deadbeef' })
        .expect(403);

      expect(res.text).not.toContain('THIS MUST NEVER BE SERVED');
    } finally {
      await rm(outsideSecretPath, { force: true });
    }
  });
});
