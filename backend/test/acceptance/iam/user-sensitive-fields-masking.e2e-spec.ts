/**
 * E2E acceptance test — IamUser sensitive-fields masking (BR-IAM-USER-001).
 *
 * Closes follow-up 7.6 of the archived change
 * `openspec/changes/archive/2026-07-26-add-secret-property-type` and its
 * archive-memo's pending manual verification: `rememberToken` is declared `type: 'secret'`
 * (masked to `undefined` on EVERY read via `@Format`, persisted VERBATIM — no sanitize
 * transform, whitespace included); `twoFactorAuthenticationSecret` is `type: 'encrypted'` +
 * `readOnly` (masked on read, persisted as ciphertext that only the OAuth private key decrypts,
 * written by the dedicated two-factor operations, never by a generic create); `password` is
 * `type: 'password'` (bcrypt-hashed on write, masked on read) — the contrastive case that proves
 * masking and persistence are two independent concerns, not "the field is simply absent".
 *
 * Strategy: bootstrap the full `AppModule` (real DB, real Drizzle, real repositories) — same
 * precedent as `test/acceptance/hub/hub-app-provisioning.e2e-spec.ts` and
 * `test/acceptance/business-partner-portal/business-partner-portal-iam-provisioning.e2e-spec.ts`
 * — combined with the mocked-JWT-strategy + supertest-over-REST recipe from
 * `test/acceptance/iam/tag-custom-field-values-permissions.e2e-spec.ts`. The REAL
 * `IamCreateUserHandler`, `IamPaginateAccountsHandler`,
 * `IamFindAccountByIdHandler` and their REAL `@Format`/`@ApplySchema`-wired field schema run
 * behind the REAL `@Auth` guards; only the auth STRATEGY is swapped (`local-provider`, with
 * `LocalProviderAdapter`/`ACCOUNT_LOADER` overridden) so a JWT `sub` resolves to a fixture
 * account object with a controlled `dPermissions.all`, without needing a real login flow.
 *
 * A dedicated account+user row is created in `beforeAll` with sentinel values carrying interior
 * AND boundary whitespace (`'  SENTINEL-...  '`) to prove verbatim persistence (no trim/sanitize
 * on the `secret` type); both rows are deleted in `afterAll`. No seeded/production row is read or
 * relied upon.
 *
 * Deferred `import()` after `app.init()` for the handler/repository VALUE imports: the
 * `@app/iam/user` and `@app/iam/account` barrels import their own handler/repository files,
 * which import services back FROM the same barrel (codegen convention) — a static top-level
 * VALUE import here would make this spec the module-graph entry point and risk freezing
 * `undefined` into the barrel's exported arrays. See identical note in
 * `hub-app-provisioning.e2e-spec.ts`. Only TYPE-ONLY imports are used at module scope.
 *
 * Cases 2-4 read the user through `account.user{}` (`iamFindAccountById` and `iamPaginateAccounts`,
 * gated by `iam.account.get`): the `iam/user` read transports were retired.
 *
 * @see blueprint/iam/business-rules/user.md — BR-IAM-USER-001
 */

// TYPE-ONLY static imports (erased at runtime) — see file-header comment for why the VALUE
// import is deferred to a post-`app.init()` `import()`.
import type { IamCreateAccountPayload } from '@app/iam/account/index.js';
import type { IamDrizzleAccountRepository } from '@app/iam/account/infrastructure/drizzle/iam-drizzle-account.repository.js';
import type { IamCreateUserHandler } from '@app/iam/user/application/create/iam-create-user.handler.js';
import type { IamUpdateUserByIdPayload } from '@app/iam/user/application/iam-user.payload-types.js';
import type { IamDrizzleUserRepository } from '@app/iam/user/infrastructure/drizzle/iam-drizzle-user.repository.js';

import { IamAccountTypeEnum } from '@api/graphql.js';
import { ACCOUNT_LOADER } from '@aurora/modules/authentication/domain/ports/index.js';
import { LocalProviderAdapter } from '@aurora/modules/authentication/infrastructure/strategies/local-provider/local-provider.adapter.js';
import { Crypt } from '@aurorajs.dev/core-back';
import { INestApplication } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Test, TestingModule } from '@nestjs/testing';
import { generateKeyPairSync, randomUUID } from 'node:crypto';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { ExtractJwt } from 'passport-jwt';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { AppModule } from '../../../src/app.module.js';
import { inSystemContext } from '../request-context/system-context.fixture.js';

const TEST_JWT_SECRET = 'iam-user-sensitive-fields-masking-e2e-secret';

// ---------------------------------------------------------------------------
// Sentinel fixture values — interior + boundary whitespace proves verbatim
// persistence of the `secret` rememberToken (no sanitize step, unlike `password`); the
// two-factor sentinel is stored as ciphertext and must decrypt back to it byte-for-byte.
// ---------------------------------------------------------------------------
const TWO_FA_SENTINEL = '  SENTINEL-TOTP  ';
const REMEMBER_TOKEN_SENTINEL = '  SENTINEL REMEMBER TOKEN  ';
const PLAINTEXT_PASSWORD = 'Sentinel-Password-123!';
const BCRYPT_HASH_PATTERN = /^\$2[aby]?\$\d{2}\$/;

const accountNoPerms = {
  id: 'e2e-user-masking-no-perms',
  dPermissions: { all: [] as string[] },
  dTenants: [],
};
const accountWithAccountGet = {
  id: 'e2e-user-masking-with-account-get',
  dPermissions: { all: ['iam.account.get'] },
  dTenants: [],
};

describe('iam/user — sensitive fields masking (e2e, BR-IAM-USER-017)', () => {
  let app: INestApplication<App>;
  let moduleRef: TestingModule;
  let tmpKeysDir: string;
  let previousPublicKeyPath: string | undefined;

  let tokenNoPerms: string;
  let tokenWithAccountGet: string;

  let userRepository: IamDrizzleUserRepository;
  let accountRepository: IamDrizzleAccountRepository;

  const sentinelAccountId = randomUUID();
  const sentinelUserId = randomUUID();

  beforeAll(async () => {
    process.env.OAUTH_STRATEGY = 'local-provider';

    // See identical note in tag-custom-field-values-permissions.e2e-spec.ts: JwtSignerAdapter
    // reads a real RSA key from disk at DI-container compile time regardless of the overridden
    // LocalProviderAdapter below.
    tmpKeysDir = mkdtempSync(join(tmpdir(), 'aurora-e2e-keys-'));
    const { privateKey, publicKey } = generateKeyPairSync('rsa', {
      modulusLength: 2048,
      privateKeyEncoding: { type: 'pkcs1', format: 'pem' },
      publicKeyEncoding: { type: 'spki', format: 'pem' },
    });
    const privateKeyPath = join(tmpKeysDir, 'oauth-private.key');
    writeFileSync(privateKeyPath, privateKey);
    process.env.OAUTH_PRIVATE_KEY_PATH = privateKeyPath;
    // `encrypted` columns are written with the public key; keep the pair consistent.
    previousPublicKeyPath = process.env.OAUTH_PUBLIC_KEY_PATH;
    const publicKeyPath = join(tmpKeysDir, 'oauth-public.key');
    writeFileSync(publicKeyPath, publicKey);
    process.env.OAUTH_PUBLIC_KEY_PATH = publicKeyPath;

    const accountsBySub: Record<string, unknown> = {
      [accountNoPerms.id]: accountNoPerms,
      [accountWithAccountGet.id]: accountWithAccountGet,
    };

    moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(ACCOUNT_LOADER)
      .useValue({ loadById: vi.fn() })
      .overrideProvider(LocalProviderAdapter)
      .useValue({
        getPassportOptions: () => ({
          jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
          passReqToCallback: true,
          secretOrKey: TEST_JWT_SECRET,
        }),
        validate: (_req: unknown, payload: { sub: string }) =>
          Promise.resolve(accountsBySub[payload.sub]),
      })
      .compile();

    app = moduleRef.createNestApplication();
    await app.listen(0, '127.0.0.1');

    // Deferred `import()` AFTER AppModule finished loading — see file-header comment.
    const createUserHandlerModule =
      await import('@app/iam/user/application/create/iam-create-user.handler.js');
    const CreateUserHandlerClass: typeof IamCreateUserHandler =
      createUserHandlerModule.IamCreateUserHandler;
    const userRepositoryModule =
      await import('@app/iam/user/infrastructure/drizzle/iam-drizzle-user.repository.js');
    const UserRepositoryClass: typeof IamDrizzleUserRepository =
      userRepositoryModule.IamDrizzleUserRepository;
    const accountRepositoryModule =
      await import('@app/iam/account/infrastructure/drizzle/iam-drizzle-account.repository.js');
    const AccountRepositoryClass: typeof IamDrizzleAccountRepository =
      accountRepositoryModule.IamDrizzleAccountRepository;

    const createUserHandler = moduleRef.get(CreateUserHandlerClass, { strict: false });
    userRepository = moduleRef.get(UserRepositoryClass, { strict: false });
    accountRepository = moduleRef.get(AccountRepositoryClass, { strict: false });

    // Own fixture account — FK target for iam_user.account_id (real FK constraint).
    // This calls the repository directly (bypassing IamCreateAccountHandler), so it is not
    // subject to @ApplySchema's readonly rejection — but dApplicationCodes/dPermissions/
    // dTenants left the public IamCreateAccountInput type the repository is generic over
    // (design.md). IamCreateAccountPayload is the internal type this change introduces for
    // exactly this case — a server-side writer that still needs to set the three columns —
    // so the fixture types the object with it directly instead of casting through it.
    const accountFixture: IamCreateAccountPayload = {
      id: sentinelAccountId,
      type: IamAccountTypeEnum.USER,
      username: `e2e-user-masking-${sentinelAccountId.slice(0, 8)}`,
      isActive: true,
      clientId: randomUUID(),
      dApplicationCodes: [],
      dPermissions: { all: [] },
      dTenants: [],
      hasAddChildTenants: false,
    };
    await inSystemContext(() => accountRepository.create(accountFixture));

    // Real create flow (real handler → real @ApplySchema → real repository → real DB).
    await inSystemContext(() =>
      createUserHandler.main(
        {
          id: sentinelUserId,
          accountId: sentinelAccountId,
          name: 'E2E Sentinel',
          password: PLAINTEXT_PASSWORD,
          rememberToken: REMEMBER_TOKEN_SENTINEL,
        },
        { timezone: 'UTC' },
      ),
    );

    // The two-factor columns are `readOnly`: the generic create handler rejects them, so this
    // stands in for the dedicated two-factor writer — it encrypts the secret itself and writes
    // the ciphertext through the repository.
    const twoFactorState: IamUpdateUserByIdPayload = {
      id: sentinelUserId,
      isTwoFactorAuthenticationEnabled: true,
      twoFactorAuthenticationSecret: Crypt.encryptWithAuroraPublicKey(TWO_FA_SENTINEL),
    };
    await inSystemContext(() => userRepository.updateById(twoFactorState));

    const jwt = new JwtService({ secret: TEST_JWT_SECRET });
    tokenNoPerms = jwt.sign({ sub: accountNoPerms.id });
    tokenWithAccountGet = jwt.sign({ sub: accountWithAccountGet.id });
  }, 60_000);

  afterAll(async () => {
    await inSystemContext(async () => {
      await userRepository?.deleteById(sentinelUserId).catch(() => undefined);
      await accountRepository?.deleteById(sentinelAccountId).catch(() => undefined);
    });

    delete process.env.OAUTH_STRATEGY;
    delete process.env.OAUTH_PRIVATE_KEY_PATH;
    if (previousPublicKeyPath === undefined) delete process.env.OAUTH_PUBLIC_KEY_PATH;
    else process.env.OAUTH_PUBLIC_KEY_PATH = previousPublicKeyPath;
    rmSync(tmpKeysDir, { recursive: true, force: true });
    await app?.close();
  }, 30_000);

  const authHeader = (token: string) => `Bearer ${token}`;

  it('case 1 — persistence: ciphertext at rest for the TOTP secret, verbatim rememberToken, bcrypt-hashed password', async () => {
    const raw = await userRepository.findById(sentinelUserId);

    expect(raw).toBeDefined();
    // `encrypted`: never the plaintext at rest, and only the OAuth private key recovers it.
    expect(raw!.twoFactorAuthenticationSecret).toBeTruthy();
    expect(raw!.twoFactorAuthenticationSecret).not.toBe(TWO_FA_SENTINEL);
    expect(Crypt.decryptWithAuroraPrivateKey(raw!.twoFactorAuthenticationSecret!)).toBe(
      TWO_FA_SENTINEL,
    );
    expect(raw!.rememberToken).toBe(REMEMBER_TOKEN_SENTINEL);

    // Contrast: `password` is type:'password' — hashed on write, NOT verbatim.
    expect(raw!.password).not.toBe(PLAINTEXT_PASSWORD);
    expect(raw!.password).toMatch(BCRYPT_HASH_PATTERN);
  });

  // The REST and GraphQL reads of `iam/user` were retired (nothing consumed them): the IamUser
  // aggregate is read only through the `account.user` relation, so that is where masking is proved.
  const graphqlWith = (token: string | undefined, query: string, variables: object) => {
    const req = request(app.getHttpServer())
      .post('/graphql')
      // Explicit Content-Type, bypassing superagent's implicit `.type('json')` shorthand lookup.
      .set('Content-Type', 'application/json');
    if (token) req.set('Authorization', authHeader(token));
    return req.send({ query, variables });
  };

  const FIND_ACCOUNT_WITH_USER = `
    query ($id: ID, $constraint: QueryStatementInput) {
      iamFindAccountById(id: $id, constraint: $constraint) {
        id
        user {
          id
          name
          password
          rememberToken
          twoFactorAuthenticationSecret
        }
      }
    }
  `;

  it('case 2 — account.user (find-by-id) masks the 3 sensitive fields for an account with iam.account.get', async () => {
    const res = await graphqlWith(tokenWithAccountGet, FIND_ACCOUNT_WITH_USER, {
      id: sentinelAccountId,
      constraint: { relations: { user: true } },
    }).expect(200);

    expect(res.body.errors).toBeUndefined();
    const { user } = res.body.data.iamFindAccountById;
    expect(user.twoFactorAuthenticationSecret).toBeNull();
    expect(user.rememberToken).toBeNull();
    expect(user.password).toBeNull();

    // Non-sensitive fields still come through — masking is field-scoped, not record-scoped.
    expect(user.id).toBe(sentinelUserId);
    expect(user.name).toBe('E2E Sentinel');
  });

  it('case 3 — account paginate (untyped JSON rows) masks the 3 sensitive fields on the nested user', async () => {
    const res = await graphqlWith(
      tokenWithAccountGet,
      `query ($query: QueryStatementInput) { iamPaginateAccounts(query: $query) { rows } }`,
      { query: { where: { id: { eq: sentinelAccountId } }, relations: { user: true } } },
    ).expect(200);

    expect(res.body.errors).toBeUndefined();
    const rows = res.body.data.iamPaginateAccounts.rows as Array<{ user: Record<string, unknown> }>;
    expect(rows).toHaveLength(1);
    const [row] = rows;

    expect(row.user).not.toHaveProperty('twoFactorAuthenticationSecret');
    expect(row.user).not.toHaveProperty('rememberToken');
    expect(row.user).not.toHaveProperty('password');
    expect(row.user.id).toBe(sentinelUserId);
    expect(JSON.stringify(res.body)).not.toContain(TWO_FA_SENTINEL);
    expect(JSON.stringify(res.body)).not.toContain(REMEMBER_TOKEN_SENTINEL);
  });

  it('case 4 — no iam.account.get permission: rejected with 403 before reaching the sensitive data', async () => {
    const res = await graphqlWith(tokenNoPerms, FIND_ACCOUNT_WITH_USER, {
      id: sentinelAccountId,
      constraint: { relations: { user: true } },
    }).expect(200); // GraphQL transport: errors travel in the body, HTTP status stays 200

    expect(res.body.data?.iamFindAccountById).toBeFalsy();
    expect(res.body.errors?.[0]?.extensions?.originalError?.statusCode).toBe(403);
    expect(JSON.stringify(res.body)).not.toContain('twoFactorAuthenticationSecret":"');
  });

  it('rejects an unauthenticated request with 401 (no token at all)', async () => {
    const res = await graphqlWith(undefined, FIND_ACCOUNT_WITH_USER, {
      id: sentinelAccountId,
    }).expect(200);

    expect(res.body.data?.iamFindAccountById).toBeFalsy();
    expect(res.body.errors?.[0]?.extensions?.originalError?.statusCode).toBe(401);
  });
});
