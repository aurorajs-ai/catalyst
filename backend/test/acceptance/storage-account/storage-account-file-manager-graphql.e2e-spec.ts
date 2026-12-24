/**
 * e2e — `add-storage-account-bc`, task 8.1 (GraphQL upload + get-base64).
 *
 * Verifies the REAL `StorageAccountUploadFileFileManagerResolver` and
 * `StorageAccountGetBase64FileFileManagerResolver` — including their REAL
 * `@Auth('storageAccount.fileManager.{upload,get}')` guard chain — over a REAL
 * HTTP GraphQL request, backed by the REAL `StorageAccountLocalFileManagerService`
 * writing to a temp filesystem root.
 *
 * No database, no full AppModule: storage-account is a stateless BC (design.md
 * context) and the GraphQL resolvers depend only on the abstract
 * `StorageAccountFileManagerService` token — a minimal module wiring
 * `AuthenticationModule` (real guard chain, `LocalProviderAdapter` overridden
 * to a deterministic HS256 secret) plus `GraphQLModule` follows the same
 * minimal-module + real-guard-chain setup as
 * `test/acceptance/tools/custom-field-permissions.e2e-spec.ts` but for a
 * GraphQL transport instead of REST — there is no prior GraphQL e2e precedent
 * in this repo, so this suite establishes the pattern.
 *
 * Uploads are real multipart requests: `graphqlUploadExpress` (registered here as in
 * `main.ts`) parses them and the real `UploadScalar` validates each value.
 *
 * Superagent's `.send(object)` calls `.type('json')` internally ONLY when no
 * `content-type` header is already set (see `superagent/lib/request-base.js`
 * `RequestBase.prototype.send`), so every JSON POST below sets
 * `Content-Type: application/json` explicitly BEFORE `.send(...)` — this
 * predates the Vitest migration and stays regardless of any `mime` double.
 */

import {
  StorageAccountGetBase64FileFileManagerResolver,
  StorageAccountUploadFileFileManagerResolver,
  StorageAccountUploadFilesFileManagerResolver,
} from '@api/storage-account/file-manager/resolvers/index.js';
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
import { UploadScalar } from '@aurorajs.dev/core-back';
import { ApolloDriver, ApolloDriverConfig } from '@nestjs/apollo';
import { CacheModule } from '@nestjs/cache-manager';
import { INestApplication, Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { GraphQLModule } from '@nestjs/graphql';
import { JwtService } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { Test } from '@nestjs/testing';
import GraphQLJSON from 'graphql-type-json';
import { existsSync, readdirSync } from 'node:fs';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import type { Server } from 'node:http';
import { join } from 'node:path';
import { ExtractJwt } from 'passport-jwt';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { captureUncaughtExceptions, PacedUpload } from './storage-account-paced-upload.fixture.js';

const MAX_FILE_SIZE = 1_000_000;
const TEST_JWT_SECRET = 'storage-account-e2e-jwt-secret';

const uploadPermission = storageAccountPermissions.find(
  (permission) => permission.name === 'storageAccount.fileManager.upload',
).name;
const getPermission = storageAccountPermissions.find(
  (permission) => permission.name === 'storageAccount.fileManager.get',
).name;

/** Account holding BOTH permissions this suite exercises. */
const authorizedAccount = {
  id: 'e2e-storage-account-authorized',
  dPermissions: { all: [uploadPermission, getPermission] },
  dTenants: [] as string[],
};

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    CacheModule.register({ isGlobal: true }),
    PassportModule.register({ defaultStrategy: 'jwt' }),
    AuthenticationModule,
    RequestContextModule,
    GraphQLModule.forRoot<ApolloDriverConfig>({
      driver: ApolloDriver,
      context: ({ req }: { req: unknown }) => ({ req }),
      // Exact production files (not a synthesized subset) — `core.graphql` for
      // the `JSON`/`Upload`/`GraphQLString`/… scalar declarations the
      // storage-account schema depends on, mirroring how `GraphQLConfigModule`
      // assembles the real schema from every BC's `*.graphql` file.
      typePaths: [
        join(import.meta.dirname, '../../../src/@aurora/modules/graphql/core.graphql'),
        join(
          import.meta.dirname,
          '../../../src/@api/storage-account/file-manager/graphql/storage-account-file-manager.graphql',
        ),
      ],
      resolvers: { JSON: GraphQLJSON },
    }),
  ],
  providers: [
    { provide: BROWSER_SESSION_RESOLVER, useClass: NullBrowserSessionResolverAdapter },
    { provide: StorageAccountFileManagerService, useClass: StorageAccountLocalFileManagerService },
    StorageAccountUploadFileFileManagerResolver,
    StorageAccountUploadFilesFileManagerResolver,
    StorageAccountGetBase64FileFileManagerResolver,
    UploadScalar,
  ],
})
class StorageAccountGraphQLTestModule {}

describe('storage-account file-manager GraphQL mutations/queries (e2e)', () => {
  let app: INestApplication<App>;
  let authorizedToken: string;
  let publicRootAbsolutePath: string;

  beforeAll(async () => {
    process.env.OAUTH_STRATEGY = 'local-provider';

    // `Fs.storagePublicBasePath()` resolves `path.join(process.cwd(), STORAGE_ACCOUNT_PUBLIC_PATH)`
    // — `path.join` (unlike `path.resolve`) does NOT reset to root on an
    // absolute second segment, it concatenates both, so the env var must be a
    // path RELATIVE to `process.cwd()` (the jest worker's cwd, i.e. `backend/`
    // for `npm run test:e2e`), not an absolute temp path.
    const relativePublicPath = await mkdtemp(join('.tmp-storage-account-e2e-public-'));
    publicRootAbsolutePath = join(process.cwd(), relativePublicPath);
    process.env.STORAGE_ACCOUNT_PUBLIC_PATH = relativePublicPath;
    process.env.STORAGE_ACCOUNT_URL = 'http://e2e.local';

    const moduleRef = await Test.createTestingModule({
      imports: [StorageAccountGraphQLTestModule],
    })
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
        validate: () => Promise.resolve(authorizedAccount),
      })
      .compile();

    app = moduleRef.createNestApplication();
    // `main.ts` registers this middleware; the Nest testing application does not.
    const { default: graphqlUploadExpress } =
      await import('graphql-upload/graphqlUploadExpress.mjs');
    app.use('/graphql', graphqlUploadExpress({ maxFileSize: MAX_FILE_SIZE, maxFiles: 2 }));
    await app.listen(0, '127.0.0.1');

    authorizedToken = new JwtService({ secret: TEST_JWT_SECRET }).sign({
      sub: authorizedAccount.id,
    });
  });

  afterAll(async () => {
    delete process.env.OAUTH_STRATEGY;
    delete process.env.STORAGE_ACCOUNT_PUBLIC_PATH;
    delete process.env.STORAGE_ACCOUNT_URL;
    await app.close();
    await rm(publicRootAbsolutePath, { recursive: true, force: true });
  });

  const uploadMutation = `
    mutation UploadFile($file: StorageAccountFileManagerFileUploadedInput!) {
      storageAccountUploadFileFileManager(file: $file) {
        id
        filename
        relativePathSegments
        containerName
        url
        isUploaded
      }
    }
  `;

  const uploadVariables = (fileId: string, file: unknown) => ({
    file: {
      id: fileId,
      file,
      relativePathSegments: ['e2e-storage-account'],
      containerName: null,
    },
  });

  function uploadRequest(token: string | undefined, fileId: string, content: string) {
    const req = request(app.getHttpServer())
      .post('/graphql')
      .set('Apollo-Require-Preflight', 'true'); // Apollo's CSRF check blocks a bare multipart POST.
    if (token) req.set('Authorization', `Bearer ${token}`);

    return req
      .field(
        'operations',
        JSON.stringify({ query: uploadMutation, variables: uploadVariables(fileId, null) }),
      )
      .field('map', JSON.stringify({ '0': ['variables.file.file'] }))
      .attach('0', Buffer.from(content), { filename: 'hello.txt', contentType: 'text/plain' });
  }

  it('storageAccountUploadFileFileManager persists the file and returns isUploaded=true + url', async () => {
    const content = 'hello e2e storage-account';
    const res = await uploadRequest(authorizedToken, 'e2e-upload-file-id', content).expect(200);

    expect(res.body.errors).toBeUndefined();
    const descriptor = res.body.data.storageAccountUploadFileFileManager;
    expect(descriptor.isUploaded).toBe(true);
    expect(typeof descriptor.url).toBe('string');
    expect(descriptor.url.length).toBeGreaterThan(0);
    expect(descriptor.relativePathSegments).toEqual(['e2e-storage-account']);

    // Provider=local really wrote the file (not just a descriptor claim).
    const writtenFileAbsolutePath = join(
      publicRootAbsolutePath,
      ...descriptor.relativePathSegments,
      descriptor.filename,
    );
    const writtenContent = await readFile(writtenFileAbsolutePath, 'utf-8');
    expect(writtenContent).toBe(content);
  });

  it.each([
    ['authenticated', true],
    ['unauthenticated', false],
  ])('a value that is not a file is a GraphQL validation error (%s)', async (_case, withToken) => {
    const uploadFile = vi.spyOn(app.get(StorageAccountFileManagerService), 'uploadFile');
    const req = request(app.getHttpServer())
      .post('/graphql')
      .set('Content-Type', 'application/json');
    if (withToken) req.set('Authorization', `Bearer ${authorizedToken}`);

    const res = await req.send({
      query: uploadMutation,
      variables: uploadVariables('e2e-not-a-file', 'plain text'),
    });

    expect(res.body.errors).toHaveLength(1);
    expect(res.body.errors[0].message).toContain('Upload value invalid.');
    expect(res.body.errors[0].extensions.code).toBe('BAD_USER_INPUT');
    expect(uploadFile).not.toHaveBeenCalled();
  });

  it('an unauthenticated upload request is rejected (no Authorization header)', async () => {
    const res = await uploadRequest(undefined, 'e2e-unauth', 'should never be written').expect(200); // GraphQL always answers 200; the failure surfaces in `errors`.

    expect(res.body.errors).toBeDefined();
    expect(res.body.data?.storageAccountUploadFileFileManager ?? null).toBeNull();
  });

  describe('an upload that fails', () => {
    const FOLDER = 'e2e-failed-upload';
    const PART = Buffer.alloc(1_000, 'a');
    const OVERFLOW = Buffer.alloc(MAX_FILE_SIZE, 'a');
    const uploadFilesMutation = `
      mutation UploadFiles($files: [StorageAccountFileManagerFileUploadedInput!]!) {
        storageAccountUploadFilesFileManager(files: $files) {
          filename
          relativePathSegments
        }
      }
    `;

    let uncaught: ReturnType<typeof captureUncaughtExceptions>;

    beforeEach(() => {
      uncaught = captureUncaughtExceptions();
    });

    afterEach(() => uncaught.stop());

    const input = (id: string, relativePathSegments = [FOLDER]) => ({
      id,
      file: null,
      relativePathSegments,
    });

    const singleUpload = (id: string, relativePathSegments?: string[]) =>
      new PacedUpload(
        app.getHttpServer() as Server,
        authorizedToken,
        { query: uploadMutation, variables: { file: input(id, relativePathSegments) } },
        { '0': ['variables.file.file'] },
      );

    const doubleUpload = (firstId: string, secondId: string) =>
      new PacedUpload(
        app.getHttpServer() as Server,
        authorizedToken,
        { query: uploadFilesMutation, variables: { files: [input(firstId), input(secondId)] } },
        { '0': ['variables.files.0.file'], '1': ['variables.files.1.file'] },
      );

    const spyOnUploadFile = () => vi.spyOn(app.get(StorageAccountFileManagerService), 'uploadFile');

    const storedFiles = (): string[] => {
      const directory = join(publicRootAbsolutePath, FOLDER);
      return existsSync(directory) ? readdirSync(directory) : [];
    };

    it('a file over the maximum size that is not the last one returns an error', async () => {
      const upload = doubleUpload('too-large-first', 'second');
      await upload.startFile('0', 'first.txt', 'text/plain', PART);
      await upload.sendBytes(OVERFLOW);
      await upload.endFile();
      await upload.startFile('1', 'second.txt', 'text/plain', PART);
      await upload.endFile();
      const { body } = await upload.finish();

      expect(uncaught.errors).toEqual([]);
      expect(body.errors?.[0].message).toContain('exceeds the 1000000 byte size limit');
      expect(storedFiles()).not.toContain('too-large-first.txt');
    });

    it('a connection cut between two files is not an uncaught exception', async () => {
      const upload = doubleUpload('cut-first', 'cut-second');
      await upload.startFile('0', 'first.txt', 'text/plain', PART);
      await upload.disconnect();

      expect(uncaught.errors).toEqual([]);
      expect(storedFiles()).not.toContain('cut-first.txt');
    });

    it('rejected data followed by a cut connection is not an uncaught exception', async () => {
      const uploadFile = spyOnUploadFile();
      const upload = singleUpload('rejected-cut', ['..']);
      await upload.startFile('0', 'file.txt', 'text/plain', PART);
      await vi.waitFor(() => expect(uploadFile.mock.settledResults[0]?.type).toBe('rejected'));
      await upload.disconnect();

      expect(uncaught.errors).toEqual([]);
    });

    it('rejected data followed by a file over the maximum size returns the rejection', async () => {
      const uploadFile = spyOnUploadFile();
      const upload = singleUpload('rejected-too-large', ['..']);
      await upload.startFile('0', 'file.txt', 'text/plain', PART);
      await vi.waitFor(() => expect(uploadFile.mock.settledResults[0]?.type).toBe('rejected'));
      await upload.sendBytes(OVERFLOW);
      await upload.endFile();
      const { body } = await upload.finish();

      expect(uncaught.errors).toEqual([]);
      expect(body.errors).toHaveLength(1);
      expect(body.errors?.[0].message).not.toContain('size limit');
    });

    it('a file that fails before it is written returns the error and leaves no file', async () => {
      const service = app.get(StorageAccountFileManagerService);
      const original = service.uploadFile.bind(service);
      let startWriting!: () => void;
      const fileFailed = new Promise<void>((resolve) => (startWriting = resolve));
      const uploadFile = spyOnUploadFile().mockImplementation(async (...args) => {
        await fileFailed;
        return original(...args);
      });

      const upload = singleUpload('failed-before-write');
      await upload.startFile('0', 'file.txt', 'text/plain', PART);
      await vi.waitFor(() => expect(uploadFile).toHaveBeenCalled());
      await upload.sendBytes(OVERFLOW);
      startWriting();
      await upload.endFile();
      const { body } = await upload.finish();

      expect(uncaught.errors).toEqual([]);
      expect(body.errors?.[0].message).toContain('exceeds the 1000000 byte size limit');
      expect(storedFiles()).not.toContain('failed-before-write.txt');
    });

    it('a connection cut while the file is written leaves no partial file', async () => {
      const uploadFile = spyOnUploadFile();
      const upload = singleUpload('cut-while-writing');
      await upload.startFile('0', 'file.txt', 'text/plain', PART);
      await vi.waitFor(() => expect(storedFiles()).toContain('cut-while-writing.txt'));
      await upload.disconnect();

      await vi.waitFor(() => expect(uploadFile.mock.settledResults[0]?.type).toBe('rejected'));
      expect(uncaught.errors).toEqual([]);
      expect(storedFiles()).not.toContain('cut-while-writing.txt');
    });

    it('several correct files are all stored with their contents', async () => {
      const upload = doubleUpload('correct-first', 'correct-second');
      await upload.startFile('0', 'first.txt', 'text/plain', Buffer.from('first '));
      await upload.sendBytes(Buffer.from('content'));
      await upload.endFile();
      await upload.startFile('1', 'second.txt', 'text/plain', Buffer.alloc(300_000, 'b'));
      await upload.endFile();
      const { body } = await upload.finish();

      expect(body.errors).toBeUndefined();
      expect(uncaught.errors).toEqual([]);
      const read = (filename: string) => readFile(join(publicRootAbsolutePath, FOLDER, filename));
      expect((await read('correct-first.txt')).toString()).toBe('first content');
      expect((await read('correct-second.txt')).equals(Buffer.alloc(300_000, 'b'))).toBe(true);
    });
  });

  it('storageAccountGetBase64FileFileManager returns the base64-encoded contents of the uploaded file', async () => {
    // Arrange: upload a known file via the SAME real GraphQL mutation.
    const sourceContent = 'base64 round-trip payload';
    const uploadRes = await uploadRequest(
      authorizedToken,
      'e2e-base64-source-id',
      sourceContent,
    ).expect(200);
    const uploaded = uploadRes.body.data.storageAccountUploadFileFileManager;

    // Act: read it back as base64 via the get-base64 QUERY — this is the
    // `@Auth('storageAccount.fileManager.get')` path, a DIFFERENT permission
    // than upload, over the SAME authorized account (holds both).
    const getBase64Query = `
      query GetBase64($file: StorageAccountFileManagerFileInput!) {
        storageAccountGetBase64FileFileManager(file: $file) {
          base64
        }
      }
    `;

    const res = await request(app.getHttpServer())
      .post('/graphql')
      .set('Authorization', `Bearer ${authorizedToken}`)
      .set('Content-Type', 'application/json')
      .send({
        query: getBase64Query,
        variables: {
          file: {
            filename: uploaded.filename,
            relativePathSegments: uploaded.relativePathSegments,
            containerName: uploaded.containerName ?? null,
          },
        },
      })
      .expect(200);

    expect(res.body.errors).toBeUndefined();
    const base64 = res.body.data.storageAccountGetBase64FileFileManager.base64 as string;
    expect(Buffer.from(base64, 'base64').toString('utf-8')).toBe(sourceContent);
  });

  it('a get-base64 request without the required permission is rejected', async () => {
    // Same JWT infra, DIFFERENT account: holds upload but NOT get.
    const uploadOnlyAccount = {
      id: 'e2e-storage-account-upload-only',
      dPermissions: { all: [uploadPermission] },
      dTenants: [] as string[],
    };
    const moduleRef = await Test.createTestingModule({
      imports: [StorageAccountGraphQLTestModule],
    })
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
        validate: () => Promise.resolve(uploadOnlyAccount),
      })
      .compile();
    const scopedApp = moduleRef.createNestApplication();
    await scopedApp.listen(0, '127.0.0.1');

    try {
      const token = new JwtService({ secret: TEST_JWT_SECRET }).sign({
        sub: uploadOnlyAccount.id,
      });

      const res = await request(scopedApp.getHttpServer())
        .post('/graphql')
        .set('Authorization', `Bearer ${token}`)
        .set('Content-Type', 'application/json')
        .send({
          query: `query { storageAccountGetBase64FileFileManager(file: {
            filename: "irrelevant.txt", relativePathSegments: ["e2e-storage-account"]
          }) { base64 } }`,
        })
        .expect(200);

      expect(res.body.errors).toBeDefined();
      expect(res.body.errors[0].message).toContain('Forbidden');
      expect(res.body.errors[0].extensions.code).toBe('FORBIDDEN');
    } finally {
      await scopedApp.close();
    }
  });
});
