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
 * to a deterministic HS256 secret) plus `GraphQLModule` mirrors
 * `test/acceptance/gap-finder/engine.e2e-spec.ts` / `ingestion.e2e-spec.ts`
 * (same minimal-module + real-guard-chain precedent) but for a GraphQL
 * transport instead of REST — there is no prior GraphQL e2e precedent in this
 * repo, so this suite establishes the pattern.
 *
 * ESM blocker #1 (project memory "Jest + @Auth ESM limitation"): the
 * `aurora-hub-consumer.adapter` pulls in `jwks-rsa` (ESM, untransformed by
 * ts-jest). Mocked below BEFORE any import, same as every other acceptance
 * suite that boots `AuthenticationModule`.
 *
 * ESM blocker #2 (NEW — documented here, no prior precedent): `graphql-upload`
 * (the real multipart transport `src/main.ts` wires via `graphqlUploadExpress`)
 * ships ONLY `.mjs` entry points (verified: its `package.json` `exports` map
 * has no CJS path). `src/main.ts` loads it with a dynamic `import()` wrapped in
 * `eval` specifically so ts-jest/tsc never rewrites it to a `require()` call.
 * That trick works when Node runs the COMPILED CJS output directly (`node
 * dist/main.js`), because a genuine ES dynamic `import()` from a CJS file
 * works natively in Node. It does NOT work under Jest's default (non-ESM)
 * runtime: Jest intercepts `import()` through its own VM module loader, which
 * throws `TypeError: A dynamic import callback was invoked without
 * --experimental-vm-modules` unless that Node flag is set — and it is NOT set
 * in `test/jest-e2e.json` or any npm script in this repo (confirmed: no other
 * e2e spec imports an ESM-only package). Enabling `--experimental-vm-modules`
 * globally to unblock ONE suite was rejected as out of scope for this slice —
 * it is a repo-wide Jest runtime change with unverified blast radius on every
 * other e2e spec, not a fix owned by storage-account.
 *
 * WORKAROUND (documented, not hidden): the `Upload` GraphQL scalar is replaced
 * by `TestUploadScalar` below, a synchronous, ESM-free test double. It accepts
 * a JSON-safe `{ filename, mimetype, base64 }` descriptor instead of a real
 * multipart part, and resolves to the EXACT SAME shape the real
 * `graphql-upload` `Upload` promise resolves to (`{ filename, mimetype,
 * createReadStream() }`) — the resolver
 * (`storageAccountMapResolverFileWithStream`) and every layer below it
 * (`StorageAccountUploadFileFileManagerResolver`,
 * `StorageAccountLocalFileManagerService`) run UNMODIFIED and REAL; only the
 * wire-level encoding of "how the file bytes got from the HTTP request into a
 * stream" is swapped from multipart to base64-JSON. What this suite does NOT
 * exercise: `graphqlUploadExpress`'s own multipart parsing (that is
 * `graphql-upload`'s code, not this BC's) and the real `UploadScalar` from
 * `@aurorajs.dev/core-back` (a two-line delegation to `graphql-upload`'s own
 * `GraphQLUpload.parseValue`, equally untestable here for the same ESM
 * reason). Both are pre-existing, already-wired production code exercised
 * today only by manual/real-server testing — this gap is NOT new debt
 * introduced by storage-account, and is orthogonal to the file-manager logic
 * this task is verifying.
 *
 * Superagent + the e2e harness's `mime` module mock (`test/mocks/mime.mock.ts`,
 * wired in `jest-e2e.json` `moduleNameMapper`) — `mime.getType()` always
 * returns `null`. Superagent's `.send(object)` calls `.type('json')`
 * internally ONLY when no `content-type` header is already set (see
 * `superagent/lib/request-base.js` `RequestBase.prototype.send`), so every
 * POST below sets `Content-Type: application/json` explicitly BEFORE
 * `.send(...)` to avoid ever calling the mocked `mime.getType()`.
 */

// Mock ESM-importing module BEFORE imports (jwks-rsa ESM blocker — project memory).
jest.mock(
  '@aurora/modules/authentication/infrastructure/strategies/aurora-hub/aurora-hub-consumer.adapter',
  () => ({
    AuroraHubConsumerAdapter: class AuroraHubConsumerAdapterMock {
      getPassportOptions() {
        return { jwtFromRequest: () => null, secretOrKey: 'mock' };
      }
      validate(): Promise<Record<string, never>> {
        return Promise.resolve({});
      }
    },
  }),
);

import {
  StorageAccountGetBase64FileFileManagerResolver,
  StorageAccountUploadFileFileManagerResolver,
} from '@api/storage-account/file-manager/resolvers';
import {
  StorageAccountFileManagerService,
  StorageAccountLocalFileManagerService,
} from '@app/storage-account/file-manager';
import { permissions as storageAccountPermissions } from '@app/storage-account/storage-account.seed';
import { AuthenticationModule } from '@aurora/modules/authentication/authentication.module';
import { ACCOUNT_LOADER } from '@aurora/modules/authentication/domain/ports';
import { LocalProviderAdapter } from '@aurora/modules/authentication/infrastructure/strategies/local-provider/local-provider.adapter';
import { ApolloDriver, ApolloDriverConfig } from '@nestjs/apollo';
import { CacheModule } from '@nestjs/cache-manager';
import { INestApplication, Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { CustomScalar, GraphQLModule, Scalar } from '@nestjs/graphql';
import { JwtService } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { Test } from '@nestjs/testing';
import GraphQLJSON from 'graphql-type-json';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { Readable } from 'node:stream';
import { ExtractJwt } from 'passport-jwt';
import request from 'supertest';
import { App } from 'supertest/types';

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
};

interface TestUploadValue {
  filename: string;
  mimetype: string;
  base64: string;
}

// See file-header "WORKAROUND" note — replaces the real `graphql-upload`
// `Upload` scalar (ESM-only, cannot run under this repo's Jest config) with a
// JSON-safe descriptor that resolves to the IDENTICAL shape
// (`{ filename, mimetype, createReadStream() }`) the real transport produces.
@Scalar('Upload', () => TestUploadScalar)
class TestUploadScalar implements CustomScalar<TestUploadValue, unknown> {
  description = 'e2e test double for the Upload scalar (see spec file header).';

  parseValue(value: TestUploadValue): Promise<{
    filename: string;
    mimetype: string;
    createReadStream: () => Readable;
  }> {
    return Promise.resolve({
      filename: value.filename,
      mimetype: value.mimetype,
      createReadStream: () => Readable.from(Buffer.from(value.base64, 'base64')),
    });
  }

  serialize(value: unknown): TestUploadValue {
    return value as TestUploadValue;
  }

  parseLiteral(): never {
    throw new Error('TestUploadScalar only supports variables, not inline literals.');
  }
}

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    CacheModule.register({ isGlobal: true }),
    PassportModule.register({ defaultStrategy: 'jwt' }),
    AuthenticationModule,
    GraphQLModule.forRoot<ApolloDriverConfig>({
      driver: ApolloDriver,
      context: ({ req }: { req: unknown }) => ({ req }),
      // Exact production files (not a synthesized subset) — `core.graphql` for
      // the `JSON`/`Upload`/`GraphQLString`/… scalar declarations the
      // storage-account schema depends on, mirroring how `GraphQLConfigModule`
      // assembles the real schema from every BC's `*.graphql` file.
      typePaths: [
        join(__dirname, '../../../src/@aurora/modules/graphql/core.graphql'),
        join(
          __dirname,
          '../../../src/@api/storage-account/file-manager/graphql/storage-account-file-manager.graphql',
        ),
      ],
      resolvers: { JSON: GraphQLJSON },
    }),
  ],
  providers: [
    { provide: StorageAccountFileManagerService, useClass: StorageAccountLocalFileManagerService },
    StorageAccountUploadFileFileManagerResolver,
    StorageAccountGetBase64FileFileManagerResolver,
    TestUploadScalar,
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
      .useValue({ loadById: jest.fn() })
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
    await app.init();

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

  function uploadRequest(token: string | undefined, fileId: string, base64Content: string) {
    const req = request(app.getHttpServer())
      .post('/graphql')
      .set('Content-Type', 'application/json'); // see file-header note on the `mime` mock.
    if (token) req.set('Authorization', `Bearer ${token}`);

    return req.send({
      query: uploadMutation,
      variables: {
        file: {
          id: fileId,
          file: { filename: 'hello.txt', mimetype: 'text/plain', base64: base64Content },
          relativePathSegments: ['e2e-storage-account'],
          containerName: null,
        },
      },
    });
  }

  it('storageAccountUploadFileFileManager persists the file and returns isUploaded=true + url', async () => {
    const content = 'hello e2e storage-account';
    const res = await uploadRequest(
      authorizedToken,
      'e2e-upload-file-id',
      Buffer.from(content).toString('base64'),
    ).expect(200);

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

  it('an unauthenticated upload request is rejected (no Authorization header)', async () => {
    const res = await uploadRequest(
      undefined,
      'e2e-unauth',
      Buffer.from('should never be written').toString('base64'),
    ).expect(200); // GraphQL always answers 200; the failure surfaces in `errors`.

    expect(res.body.errors).toBeDefined();
    expect(res.body.data?.storageAccountUploadFileFileManager ?? null).toBeNull();
  });

  it('storageAccountGetBase64FileFileManager returns the base64-encoded contents of the uploaded file', async () => {
    // Arrange: upload a known file via the SAME real GraphQL mutation.
    const sourceContent = 'base64 round-trip payload';
    const uploadRes = await uploadRequest(
      authorizedToken,
      'e2e-base64-source-id',
      Buffer.from(sourceContent).toString('base64'),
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
    };
    const moduleRef = await Test.createTestingModule({
      imports: [StorageAccountGraphQLTestModule],
    })
      .overrideProvider(ACCOUNT_LOADER)
      .useValue({ loadById: jest.fn() })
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
    await scopedApp.init();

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
    } finally {
      await scopedApp.close();
    }
  });
});
