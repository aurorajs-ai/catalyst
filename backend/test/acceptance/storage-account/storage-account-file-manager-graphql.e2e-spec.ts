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
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { ExtractJwt } from 'passport-jwt';
import request from 'supertest';
import type { App } from 'supertest/types.js';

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
    app.use('/graphql', graphqlUploadExpress({ maxFileSize: 1_000_000, maxFiles: 1 }));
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
