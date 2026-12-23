/**
 * e2e — `add-storage-account-file-manager-rest`, task 9.1.
 *
 * Verifies the REAL five REST controllers — including their REAL
 * `@Auth('storageAccount.fileManager.{copy,get,upload}')` guard chain — over
 * REAL HTTP requests, backed by the REAL `StorageAccountLocalFileManagerService`
 * writing to a temp filesystem root. Mirrors the module-minimal +
 * real-`AuthenticationModule` pattern already established by
 * `storage-account-file-manager-graphql.e2e-spec.ts` and
 * `storage-account-private-file-signature.e2e-spec.ts`, but exercises the NEW
 * REST transport (JSON bodies for copy/base64, real multipart for upload).
 *
 * Env-at-module-scope gotcha (specific to this suite): the upload
 * controllers read `APP_MAX_FILE_SIZE_UPLOADED` / `APP_MAX_FILES_UPLOADED`
 * at MODULE-SCOPE (outside any class, mirroring `storage-account.module.ts`'s
 * own `isAzureProvider` convention) so `FileInterceptor`/`FilesInterceptor`
 * can receive static `limits` at decoration time. The env vars MUST be set
 * via `vi.hoisted`, not a plain statement placed before the import:
 * ECMAScript modules hoist every static `import` above any other top-level
 * code regardless of source order, so a plain assignment written "before"
 * the controllers barrel import still runs AFTER it — the controllers would
 * read `undefined` limits (measured: every upload/copy/base64 test failed
 * with an empty written file or a spurious 400, because `FileInterceptor`'s
 * static `limits` silently defaulted). `vi.hoisted` (like `vi.mock`) is
 * hoisted to the very top of the file, before the import graph resolves.
 */

// See file-header note — MUST run before the controllers barrel import below.
vi.hoisted(() => {
  process.env.APP_MAX_FILE_SIZE_UPLOADED = '50000000';
  process.env.APP_MAX_FILES_UPLOADED = '10';
});

import {
  StorageAccountCopyFileManagerController,
  StorageAccountGetBase64FileFileManagerController,
  StorageAccountGetBase64FilesFileManagerController,
  StorageAccountUploadFileFileManagerController,
  StorageAccountUploadFilesFileManagerController,
} from '@api/storage-account/file-manager/controllers/index.js';
import {
  StorageAccountFileManagerService,
  StorageAccountLocalFileManagerService,
} from '@app/storage-account/file-manager/index.js';
import { permissions as storageAccountPermissions } from '@app/storage-account/storage-account.seed.js';
import { AuthenticationModule } from '@aurora/modules/authentication/authentication.module.js';
import {
  ACCOUNT_LOADER,
  BROWSER_SESSION_RESOLVER,
} from '@aurora/modules/authentication/domain/ports/index.js';
import {
  AccessTokenLivenessService,
  BrowserSessionCredentialService,
} from '@aurora/modules/authentication/infrastructure/strategies/index.js';
import { LocalProviderAdapter } from '@aurora/modules/authentication/infrastructure/strategies/local-provider/local-provider.adapter.js';
import { NullBrowserSessionResolverAdapter } from '@aurora/modules/authentication/infrastructure/strategies/local-provider/null-browser-session-resolver.adapter.js';
import { RequestContextModule } from '@aurora/modules/request-context/index.js';
import { CacheModule } from '@nestjs/cache-manager';
import { INestApplication, Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { Test } from '@nestjs/testing';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { ExtractJwt } from 'passport-jwt';
import request from 'supertest';
import type { App } from 'supertest/types.js';

const TEST_JWT_SECRET = 'storage-account-rest-e2e-jwt-secret';

function permissionNamed(name: string): string {
  const permission = storageAccountPermissions.find((candidate) => candidate.name === name);
  if (!permission) throw new Error(`Seed permission not found: ${name}`);
  return permission.name;
}

const uploadPermission = permissionNamed('storageAccount.fileManager.upload');
const getPermission = permissionNamed('storageAccount.fileManager.get');
const copyPermission = permissionNamed('storageAccount.fileManager.copy');

/** Account holding ALL THREE permissions this suite exercises. */
const fullyAuthorizedAccount = {
  id: 'e2e-storage-account-rest-authorized',
  dTenants: [] as string[],
  impersonatedBy: null as string | null,
  dPermissions: { all: [uploadPermission, getPermission, copyPermission] },
};

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    CacheModule.register({ isGlobal: true }),
    PassportModule.register({ defaultStrategy: 'jwt' }),
    AuthenticationModule,
    // This suite composes its own modules (no CoreModule): it declares the middleware the guard needs.
    RequestContextModule,
  ],
  controllers: [
    StorageAccountCopyFileManagerController,
    StorageAccountGetBase64FileFileManagerController,
    StorageAccountGetBase64FilesFileManagerController,
    StorageAccountUploadFileFileManagerController,
    StorageAccountUploadFilesFileManagerController,
  ],
  providers: [
    { provide: BROWSER_SESSION_RESOLVER, useClass: NullBrowserSessionResolverAdapter },
    { provide: StorageAccountFileManagerService, useClass: StorageAccountLocalFileManagerService },
  ],
})
class StorageAccountRestTestModule {}

describe('storage-account file-manager REST endpoints (e2e)', () => {
  let app: INestApplication<App>;
  let authorizedToken: string;
  let publicRootAbsolutePath: string;

  function buildApp(account: {
    id: string;
    dTenants: string[];
    impersonatedBy: string | null;
    dPermissions: { all: string[] };
  }) {
    return (
      Test.createTestingModule({ imports: [StorageAccountRestTestModule] })
        .overrideProvider(ACCOUNT_LOADER)
        .useValue({ loadById: vi.fn() })
        // The strategy is stubbed, so the liveness service it consumes is never reached; the stub only
        // satisfies DI (ACCOUNT_LOADER and ACCESS_TOKEN_STATE_READER come from BridgesModule, not imported here).
        .overrideProvider(BrowserSessionCredentialService)
        .useValue({ authenticate: vi.fn() })
        .overrideProvider(AccessTokenLivenessService)
        .useValue({ assertLive: vi.fn() })
        .overrideProvider(LocalProviderAdapter)
        .useValue({
          getPassportOptions: () => ({
            jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
            passReqToCallback: true,
            secretOrKey: TEST_JWT_SECRET,
          }),
          validate: () => Promise.resolve(account),
        })
        .compile()
    );
  }

  beforeAll(async () => {
    process.env.OAUTH_STRATEGY = 'local-provider';

    // `Fs.storagePublicBasePath()` resolves `path.join(process.cwd(), STORAGE_ACCOUNT_PUBLIC_PATH)`
    // — relative to `process.cwd()` (same gotcha as the GraphQL e2e suite).
    const relativePublicPath = await mkdtemp(join('.tmp-storage-account-rest-e2e-public-'));
    publicRootAbsolutePath = join(process.cwd(), relativePublicPath);
    process.env.STORAGE_ACCOUNT_PUBLIC_PATH = relativePublicPath;
    process.env.STORAGE_ACCOUNT_URL = 'http://e2e.local';

    const moduleRef = await buildApp(fullyAuthorizedAccount);
    app = moduleRef.createNestApplication();
    await app.listen(0, '127.0.0.1');

    authorizedToken = new JwtService({ secret: TEST_JWT_SECRET }).sign({
      sub: fullyAuthorizedAccount.id,
    });
  });

  afterAll(async () => {
    delete process.env.OAUTH_STRATEGY;
    delete process.env.STORAGE_ACCOUNT_PUBLIC_PATH;
    delete process.env.STORAGE_ACCOUNT_URL;
    await app.close();
    await rm(publicRootAbsolutePath, { recursive: true, force: true });
  });

  async function uploadOne(fileId: string, filename: string, content: string) {
    const res = await request(app.getHttpServer())
      .post('/storage-account/file-manager/upload')
      .set('Authorization', `Bearer ${authorizedToken}`)
      .field('payload', JSON.stringify({ id: fileId, relativePathSegments: ['rest-e2e'] }))
      .attach('file', Buffer.from(content), filename);
    return res;
  }

  it('POST /storage-account/file-manager/upload uploads a single file via multipart and writes it to disk', async () => {
    const content = 'hello rest e2e single upload';
    const res = await uploadOne('rest-upload-1', 'hello.txt', content);

    expect(res.status).toBeLessThan(300);
    expect(res.body.isUploaded).toBe(true);
    expect(res.body.relativePathSegments).toEqual(['rest-e2e']);

    const writtenFileAbsolutePath = join(
      publicRootAbsolutePath,
      ...res.body.relativePathSegments,
      res.body.filename,
    );
    const writtenContent = await readFile(writtenFileAbsolutePath, 'utf-8');
    expect(writtenContent).toBe(content);
  });

  it('an unauthenticated upload request is rejected with 401', async () => {
    const res = await request(app.getHttpServer())
      .post('/storage-account/file-manager/upload')
      .field('payload', JSON.stringify({ id: 'rest-unauth', relativePathSegments: ['rest-e2e'] }))
      .attach('file', Buffer.from('should never be written'), 'unauth.txt');

    expect(res.status).toBe(401);
  });

  it('POST /storage-account/file-manager/upload/bulk uploads N files via multipart, index-correlated with payload', async () => {
    const payload = [
      { id: 'rest-bulk-1', relativePathSegments: ['rest-e2e', 'bulk'] },
      { id: 'rest-bulk-2', relativePathSegments: ['rest-e2e', 'bulk'] },
    ];

    const res = await request(app.getHttpServer())
      .post('/storage-account/file-manager/upload/bulk')
      .set('Authorization', `Bearer ${authorizedToken}`)
      .field('payload', JSON.stringify(payload))
      .attach('files', Buffer.from('bulk file one'), 'one.txt')
      .attach('files', Buffer.from('bulk file two'), 'two.txt');

    expect(res.status).toBeLessThan(300);
    expect(Array.isArray(res.body)).toBe(true);
    expect(res.body).toHaveLength(2);
    expect(res.body[0].relativePathSegments).toEqual(['rest-e2e', 'bulk']);
    expect(res.body[1].relativePathSegments).toEqual(['rest-e2e', 'bulk']);

    const firstContent = await readFile(
      join(publicRootAbsolutePath, ...res.body[0].relativePathSegments, res.body[0].filename),
      'utf-8',
    );
    expect(firstContent).toBe('bulk file one');
  });

  it('POST /storage-account/file-manager/upload/bulk rejects a files/payload length mismatch with 400, without calling the service', async () => {
    const res = await request(app.getHttpServer())
      .post('/storage-account/file-manager/upload/bulk')
      .set('Authorization', `Bearer ${authorizedToken}`)
      .field('payload', JSON.stringify([{ id: 'only-one', relativePathSegments: ['rest-e2e'] }]))
      .attach('files', Buffer.from('one'), 'one.txt')
      .attach('files', Buffer.from('two'), 'two.txt');

    expect(res.status).toBe(400);
  });

  it('POST /storage-account/file-manager/copy copies a previously uploaded file and returns the destination descriptor', async () => {
    const sourceContent = 'copy me via rest';
    const uploadRes = await uploadOne('rest-copy-source', 'source.txt', sourceContent);
    const uploaded = uploadRes.body;

    const res = await request(app.getHttpServer())
      .post('/storage-account/file-manager/copy')
      .set('Authorization', `Bearer ${authorizedToken}`)
      .set('Content-Type', 'application/json') // see `mime` mock note in the GraphQL e2e spec header.
      .send({
        src: { filename: uploaded.filename, relativePathSegments: uploaded.relativePathSegments },
        dest: { filename: 'destination.txt', relativePathSegments: ['rest-e2e', 'copied'] },
      });

    expect(res.status).toBeLessThan(300);
    expect(res.body.filename).toBe('destination.txt');

    const copiedContent = await readFile(
      join(publicRootAbsolutePath, 'rest-e2e', 'copied', 'destination.txt'),
      'utf-8',
    );
    expect(copiedContent).toBe(sourceContent);
  });

  it('POST /storage-account/file-manager/base64 returns the base64-encoded contents of an uploaded file', async () => {
    const sourceContent = 'base64 round-trip via rest';
    const uploadRes = await uploadOne('rest-base64-source', 'base64.txt', sourceContent);
    const uploaded = uploadRes.body;

    const res = await request(app.getHttpServer())
      .post('/storage-account/file-manager/base64')
      .set('Authorization', `Bearer ${authorizedToken}`)
      .set('Content-Type', 'application/json') // see `mime` mock note in the GraphQL e2e spec header.
      .send({ filename: uploaded.filename, relativePathSegments: uploaded.relativePathSegments });

    expect(res.status).toBeLessThan(300);
    expect(Buffer.from(res.body.base64, 'base64').toString('utf-8')).toBe(sourceContent);
  });

  it('POST /storage-account/file-manager/base64/bulk returns the base64-encoded contents of multiple uploaded files', async () => {
    const firstContent = 'bulk base64 one';
    const secondContent = 'bulk base64 two';
    const firstUpload = (await uploadOne('rest-base64-bulk-1', 'one.txt', firstContent)).body;
    const secondUpload = (await uploadOne('rest-base64-bulk-2', 'two.txt', secondContent)).body;

    const res = await request(app.getHttpServer())
      .post('/storage-account/file-manager/base64/bulk')
      .set('Authorization', `Bearer ${authorizedToken}`)
      .set('Content-Type', 'application/json') // see `mime` mock note in the GraphQL e2e spec header.
      .send([
        { filename: firstUpload.filename, relativePathSegments: firstUpload.relativePathSegments },
        {
          filename: secondUpload.filename,
          relativePathSegments: secondUpload.relativePathSegments,
        },
      ]);

    expect(res.status).toBeLessThan(300);
    expect(res.body).toHaveLength(2);
    expect(Buffer.from(res.body[0].base64, 'base64').toString('utf-8')).toBe(firstContent);
    expect(Buffer.from(res.body[1].base64, 'base64').toString('utf-8')).toBe(secondContent);
  });

  it('a get-base64 request without the required permission is rejected (Forbidden)', async () => {
    const uploadOnlyAccount = {
      id: 'e2e-storage-account-rest-upload-only',
      dTenants: [] as string[],
      impersonatedBy: null as string | null,
      dPermissions: { all: [uploadPermission] },
    };
    const moduleRef = await buildApp(uploadOnlyAccount);
    const scopedApp = moduleRef.createNestApplication();
    await scopedApp.listen(0, '127.0.0.1');

    try {
      const token = new JwtService({ secret: TEST_JWT_SECRET }).sign({ sub: uploadOnlyAccount.id });

      const res = await request(scopedApp.getHttpServer())
        .post('/storage-account/file-manager/base64')
        .set('Authorization', `Bearer ${token}`)
        .set('Content-Type', 'application/json') // see `mime` mock note in the GraphQL e2e spec header.
        .send({ filename: 'irrelevant.txt', relativePathSegments: ['rest-e2e'] });

      // A permission (not authentication) mismatch is a 403 with the Forbidden body.
      expect(res.status).toBe(403);
      expect(res.body.statusCode).toBe(403);
      expect(res.body.error).toBe('Forbidden');
    } finally {
      await scopedApp.close();
    }
  });
});
