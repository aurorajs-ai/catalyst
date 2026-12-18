/**
 * E2E — two-factor self-service and administrator reset (change `add-iam-two-factor-totp`,
 * task 7.2, T-220).
 *
 * Proves, through a fully-booted `AppModule`, a real database and the real HTTP pipeline, that:
 *
 *   - enrollment stores the TOTP secret as ciphertext and leaves 2FA inactive; the first valid
 *     code activates it and returns the recovery codes once (only their digests are stored)
 *   - the status query reflects availability, policy, state and the remaining recovery codes
 *   - the secret is masked on every read path that remains: GraphQL account paginate (untyped
 *     rows) and find-by-id with the nested `account.user` (the user reads themselves were
 *     retired); a `where` on it is refused with 403
 *   - deactivation needs a TOTP code or a recovery code, and is refused under the forced policy
 *   - regenerating the recovery codes needs a TOTP code and invalidates the old set
 *   - the generic update input never writes the flag or the secret
 *   - the administrator reset needs `iam.account.resetTwoFactor`, clears every column, works on a
 *     managed account and with the capability off, keeps the live session, and refuses SERVICE
 *
 * ENVIRONMENT. The capability switch (`IAM_TWO_FACTOR_ENABLED`) and the lockout limits are set by
 * this file before the app boots, so the developer's `.env` never decides anything here. The forced
 * policy is the `iam.twoFactor.required` key-value, written through the `TOOLS_KEY_VALUE_CONFIG`
 * port and restored to its original row state in `afterAll`. It is shared state in a shared
 * database: every test that turns it on turns it off again in `afterEach`.
 *
 * FIXTURE ISOLATION. Every account/user/token is created by this suite with ids generated per run
 * and deleted in `afterAll`. Principals are seeded directly in the database in the state each test
 * needs (so a test needs at most two TOTP steps), except the enrollment test, which walks the real
 * enrollment -> activation -> regeneration -> deactivation path.
 *
 * Runs against the shared database: it is executed by the owner, not by CI.
 */

// Hoisted above the imports: the second-factor limits are read when the service is constructed, so
// a plain assignment in `beforeAll` would be too late.
const ENV_BEFORE = vi.hoisted(() => {
  const keys = [
    'IAM_TWO_FACTOR_ENABLED',
    'IAM_TWO_FACTOR_MAX_ATTEMPTS',
    'IAM_TWO_FACTOR_LOCK_SECONDS',
    'OAUTH_STRATEGY',
    'APP_CORS_ORIGIN',
    'THROTTLE_OAUTH_SIGN_IN_LIMIT',
    'THROTTLE_OAUTH_AUTHORIZE_LIMIT',
  ] as const;
  const before = Object.fromEntries(keys.map((key) => [key, process.env[key]]));

  process.env.IAM_TWO_FACTOR_ENABLED = 'true';
  process.env.IAM_TWO_FACTOR_MAX_ATTEMPTS = '5';
  process.env.IAM_TWO_FACTOR_LOCK_SECONDS = '900';
  process.env.THROTTLE_OAUTH_SIGN_IN_LIMIT = '1000';
  process.env.THROTTLE_OAUTH_AUTHORIZE_LIMIT = '1000';

  return before;
});

import { ToolsKeyValueTypeEnum } from '@api/graphql.js';
import {
  IAM_TOTP_PERIOD_SECONDS,
  iamBase32Decode,
  iamGenerateTotpSecret,
  iamHotp,
} from '@app/iam/shared/functions/iam-totp.function.js';
import {
  iamGenerateRecoveryCodes,
  iamHashRecoveryCode,
} from '@app/iam/shared/functions/iam-two-factor-recovery-code.function.js';
import { JWT_SIGNER, type IJwtSigner } from '@aurora/modules/authentication/domain/ports/index.js';
import { Crypt, DRIZZLE_CONNECTION } from '@aurorajs.dev/core-back';
import {
  TOOLS_KEY_VALUE_CONFIG,
  type IToolsKeyValueConfig,
} from '@bridges/tools/key-value/index.js';
import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import * as bcrypt from 'bcrypt';
import { sql, type SQL } from 'drizzle-orm';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { createHash, generateKeyPairSync, randomUUID } from 'node:crypto';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { AppModule } from '../../../src/app.module.js';
import {
  createAccessTokenFixture,
  deleteAccessTokenFixtures,
} from '../authentication/authentication-access-token.fixture.js';
import { inSystemContext } from '../request-context/system-context.fixture.js';

const POLICY_KEY = 'iam.twoFactor.required';
const PASSWORD = 'e2e-2fa-password-123';
const ALLOWED_ORIGIN = 'https://hub.e2e-two-factor-self-service.test';
const RUN_KEY = randomUUID().slice(0, 8);
const APP_ID = randomUUID();
const CODE_CLIENT_ID = randomUUID();
const APP_CODE = `e2e-2fa-self-service-${RUN_KEY}`;
const REDIRECT_URI = 'https://app.e2e-2fa-self-service.test/auth/callback';
// Any well-formed S256 challenge: these tests only need /authorize to find the session and mint a code.
const PKCE_CHALLENGE = createHash('sha256')
  .update('e2e-2fa-self-service-verifier')
  .digest('base64url');
const RESET_PERMISSION = 'iam.account.resetTwoFactor';

// --- TOTP helpers (the same RFC 6238 maths the backend uses, so the specs hold real codes) --------

const currentStep = (): number => Math.floor(Date.now() / 1000 / IAM_TOTP_PERIOD_SECONDS);

/**
 * The code of the step `offset` away from now. A step may only be used once and only a LATER one
 * than the last accepted is valid, so a test that needs two valid codes asks for offsets 0 then +1
 * (the window is -1..+1, and a 30 s boundary crossed mid-test only shifts it forward).
 */
const codeAt = (secret: string, offset = 0): string =>
  iamHotp(iamBase32Decode(secret), currentStep() + offset);

/** A well-formed code that is not valid in any step near now. */
const wrongCodeFor = (secret: string): string => {
  const valid = new Set([-3, -2, -1, 0, 1, 2, 3].map((offset) => codeAt(secret, offset)));
  for (let candidate = 123_456; ; candidate++) {
    const code = String(candidate % 1_000_000).padStart(6, '0');
    if (!valid.has(code)) return code;
  }
};

describe('iam/account — two-factor self-service and reset (e2e)', () => {
  let app: INestApplication<App>;
  let db: NodePgDatabase;
  let jwtSigner: IJwtSigner;
  let keyValue: IToolsKeyValueConfig;
  let tmpKeysDir: string;
  let previousPublicKeyPath: string | undefined;
  let previousPrivateKeyPath: string | undefined;
  let originalPolicyRow: { value: string | null; is_active: boolean } | undefined;

  interface Principal {
    accountId: string;
    userId: string;
    /** Plain TOTP secret; `null` when the user has no second factor. */
    secret: string | null;
    /** Clear recovery codes; empty when the user has no second factor. */
    recoveryCodes: string[];
    token: string;
  }
  const principals: Principal[] = [];
  const extraAccountIds: string[] = [];

  const deleteAllScoped = async (statements: SQL[]): Promise<void> => {
    const failures: string[] = [];
    for (const statement of statements) {
      try {
        await db.execute(statement);
      } catch (error) {
        failures.push(error instanceof Error ? error.message : String(error));
      }
    }
    if (failures.length > 0) {
      throw new Error(`e2e cleanup left rows behind:\n- ${failures.join('\n- ')}`);
    }
  };

  const insertAccount = async (
    id: string,
    options: { permissions?: string[]; type?: 'USER' | 'SERVICE'; managedBy?: string | null } = {},
  ): Promise<void> => {
    const dPermissions = JSON.stringify({ all: options.permissions ?? [] });
    await db.execute(sql`
      INSERT INTO iam_account (id, type, email, username, is_active, client_id, d_application_codes, d_permissions, d_tenants, managed_by, created_at)
      VALUES (
        ${id}, ${options.type ?? 'USER'}, ${`e2e-2fa-self-service-${id}@test.local`}, ${`e2e-2fa-self-service-${id}`},
        true, ${CODE_CLIENT_ID}, ARRAY[]::varchar[], ${dPermissions}::jsonb,
        ARRAY[]::uuid[], ${options.managedBy ?? null}, NOW()
      )
    `);
  };

  /**
   * A fresh account + user (and a bearer for it) in the state the test needs; one per test so no
   * state leaks between them. With `twoFactor` the user is already active with a known secret and
   * recovery codes.
   */
  const createPrincipal = async (
    options: { twoFactor?: boolean; permissions?: string[]; managedBy?: string } = {},
  ): Promise<Principal> => {
    const accountId = randomUUID();
    const userId = randomUUID();
    const secret = options.twoFactor ? iamGenerateTotpSecret() : null;
    const recoveryCodes = options.twoFactor ? iamGenerateRecoveryCodes() : [];

    await insertAccount(accountId, {
      permissions: options.permissions,
      managedBy: options.managedBy,
    });
    await db.execute(sql`
      INSERT INTO iam_user (id, account_id, name, password, is_two_factor_authentication_enabled, two_factor_authentication_secret, two_factor_authentication_recovery_codes, created_at)
      VALUES (
        ${userId}, ${accountId}, 'E2E Two Factor Self Service', ${bcrypt.hashSync(PASSWORD, 10)},
        ${options.twoFactor === true},
        ${secret ? Crypt.encryptWithAuroraPublicKey(secret) : null},
        ${options.twoFactor ? JSON.stringify(recoveryCodes.map(iamHashRecoveryCode)) : null},
        NOW()
      )
    `);
    const { token } = await createAccessTokenFixture(db, jwtSigner, {
      accountId,
      clientId: CODE_CLIENT_ID,
      clientCode: APP_CODE,
    });

    const principal = { accountId, userId, secret, recoveryCodes, token };
    principals.push(principal);
    return principal;
  };

  /** An account that only carries permissions (no user): the caller of a read or an admin action. */
  const createActor = async (permissions: string[]): Promise<string> => {
    const accountId = randomUUID();
    await insertAccount(accountId, { permissions });
    extraAccountIds.push(accountId);
    return (
      await createAccessTokenFixture(db, jwtSigner, {
        accountId,
        clientId: CODE_CLIENT_ID,
        clientCode: APP_CODE,
      })
    ).token;
  };

  const userRow = async (userId: string) => {
    const { rows } = await db.execute<{
      enabled: boolean;
      secret: string | null;
      last_used_step: string | null;
      failed_attempts: number;
      locked_until: string | null;
      recovery_codes: string | null;
      challenge_hash: string | null;
      challenge_expires_at: string | null;
    }>(sql`
      SELECT is_two_factor_authentication_enabled AS enabled,
             two_factor_authentication_secret AS secret,
             two_factor_authentication_last_used_step AS last_used_step,
             two_factor_authentication_failed_attempts AS failed_attempts,
             two_factor_authentication_locked_until AS locked_until,
             two_factor_authentication_recovery_codes AS recovery_codes,
             two_factor_authentication_challenge_hash AS challenge_hash,
             two_factor_authentication_challenge_expires_at AS challenge_expires_at
      FROM iam_user WHERE id = ${userId}
    `);
    return rows[0];
  };

  const bearer = (token: string) => `Bearer ${token}`;

  const get = (path: string, token: string) =>
    request(app.getHttpServer()).get(path).set('Authorization', bearer(token));

  const post = (path: string, token: string, body: Record<string, unknown> = {}) =>
    request(app.getHttpServer())
      .post(path)
      .set('Authorization', bearer(token))
      .set('Content-Type', 'application/json')
      .send(body);

  const graphql = (token: string, query: string, variables?: Record<string, unknown>) =>
    request(app.getHttpServer())
      .post('/graphql')
      .set('Authorization', bearer(token))
      .set('Content-Type', 'application/json')
      .send({ query, variables });

  /**
   * The second-factor flag of a user, read through the `account.user` relation: the `iam/user`
   * reads (REST and GraphQL) were retired, the relation is what remains.
   */
  const flagOf = async (readerToken: string, accountId: string): Promise<unknown> => {
    const res = await graphql(
      readerToken,
      `
        query ($id: ID, $constraint: QueryStatementInput) {
          iamFindAccountById(id: $id, constraint: $constraint) {
            user {
              isTwoFactorAuthenticationEnabled
            }
          }
        }
      `,
      { id: accountId, constraint: { relations: { user: true } } },
    ).expect(200);
    expect(res.body.errors).toBeUndefined();
    return res.body.data.iamFindAccountById.user.isTwoFactorAuthenticationEnabled;
  };

  const status = (token: string) => get('/iam/account/me-two-factor', token).expect(200);
  const enroll = (token: string) => post('/iam/account/enroll-two-factor-me', token);
  const activate = (token: string, code: string) =>
    post('/iam/account/activate-two-factor-me', token, { code });
  const disable = (token: string, proof: Record<string, unknown>) =>
    post('/iam/account/disable-two-factor-me', token, proof);
  const regenerate = (token: string, code: string) =>
    post('/iam/account/regenerate-two-factor-recovery-codes-me', token, { code });
  const reset = (token: string, id: string) => post('/iam/account/reset-two-factor', token, { id });

  /** `GET /o-auth/authorize` presenting the hub_session cookie of a sign-in. */
  const authorize = (cookie: string) =>
    request(app.getHttpServer()).get('/o-auth/authorize').set('Cookie', cookie).query({
      client_id: APP_CODE,
      redirect_uri: REDIRECT_URI,
      response_type: 'code',
      state: 'e2e-state',
      code_challenge: PKCE_CHALLENGE,
      code_challenge_method: 'S256',
    });

  /** The session still works when /authorize mints a code instead of sending the user to sign-in. */
  const expectAuthorizeIssuesCode = async (cookie: string): Promise<void> => {
    const res = await authorize(cookie).expect(302);
    const location = new URL(res.headers.location);
    expect(`${location.origin}${location.pathname}`).toBe(REDIRECT_URI);
    expect(location.searchParams.get('code')).toEqual(expect.any(String));
  };

  const signInRequest = (username: string) =>
    request(app.getHttpServer())
      .post('/o-auth/sign-in')
      .set('Origin', ALLOWED_ORIGIN)
      .send({ username, password: PASSWORD });

  const hubSessionCookie = (res: request.Response): string => {
    const cookies = ([] as string[]).concat(res.headers['set-cookie'] ?? []);
    const hubSession = cookies.find((cookie) => cookie.startsWith('hub_session='));
    if (!hubSession) throw new Error('Expected a hub_session cookie on the response');
    return hubSession.split(';')[0];
  };

  const usernameOf = (accountId: string) => `e2e-2fa-self-service-${accountId}`;

  const setPolicy = async (value: boolean): Promise<void> => {
    await inSystemContext(() =>
      keyValue.setKeyValue(POLICY_KEY, value, ToolsKeyValueTypeEnum.BOOLEAN),
    );
    // `setKeyValue` is a silent no-op when the key has no row: read it back so a missing seed
    // fails here instead of turning every policy test into a false pass.
    expect(await keyValue.getKeyValue(POLICY_KEY)).toBe(value);
  };

  /** Waits for the IAM bootstrap seeder to have created the policy row (it runs `void` at boot). */
  const readPolicyRow = async () => {
    for (let attempt = 0; attempt < 60; attempt++) {
      const { rows } = await db.execute<{ value: string | null; is_active: boolean }>(
        sql`SELECT value, is_active FROM tools_key_value WHERE key = ${POLICY_KEY}`,
      );
      if (rows[0]) return rows[0];
      await new Promise((resolve) => setTimeout(resolve, 250));
    }
    throw new Error(`The key-value '${POLICY_KEY}' was never seeded: boot the app once first`);
  };

  beforeAll(async () => {
    process.env.OAUTH_STRATEGY = 'local-provider';
    process.env.APP_CORS_ORIGIN = ALLOWED_ORIGIN;

    // The secret is encrypted with the public key and decrypted with the private one, so the
    // fixtures need a consistent pair on disk.
    tmpKeysDir = mkdtempSync(join(tmpdir(), 'aurora-e2e-two-factor-self-service-keys-'));
    const { privateKey, publicKey } = generateKeyPairSync('rsa', {
      modulusLength: 2048,
      privateKeyEncoding: { type: 'pkcs1', format: 'pem' },
      publicKeyEncoding: { type: 'spki', format: 'pem' },
    });
    const privateKeyPath = join(tmpKeysDir, 'oauth-private.key');
    const publicKeyPath = join(tmpKeysDir, 'oauth-public.key');
    writeFileSync(privateKeyPath, privateKey);
    writeFileSync(publicKeyPath, publicKey);
    previousPrivateKeyPath = process.env.OAUTH_PRIVATE_KEY_PATH;
    previousPublicKeyPath = process.env.OAUTH_PUBLIC_KEY_PATH;
    process.env.OAUTH_PRIVATE_KEY_PATH = privateKeyPath;
    process.env.OAUTH_PUBLIC_KEY_PATH = publicKeyPath;

    const moduleRef: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleRef.createNestApplication();
    await app.listen(0, '127.0.0.1');

    db = moduleRef.get(DRIZZLE_CONNECTION, { strict: false });
    jwtSigner = moduleRef.get(JWT_SIGNER, { strict: false });
    keyValue = moduleRef.get(TOOLS_KEY_VALUE_CONFIG, { strict: false });

    // A public application (no secret) and its AUTHORIZATION_CODE client, bound by the pivot, so
    // `/o-auth/authorize` can be exercised with a real hub_session cookie.
    await db.execute(sql`
      INSERT INTO o_auth_application (id, code, name, token_endpoint_auth_method, created_at)
      VALUES (${APP_ID}, ${APP_CODE}, 'E2E 2FA Self Service', 'NONE', NOW())
    `);
    await db.execute(sql`
      INSERT INTO o_auth_client (id, grant_type, name, is_master, is_active, redirect, created_at)
      VALUES (${CODE_CLIENT_ID}, 'AUTHORIZATION_CODE', 'E2E 2FA Self Service Code Grant', false, true, ${REDIRECT_URI}, NOW())
    `);
    await db.execute(sql`
      INSERT INTO o_auth_application_client (application_id, client_id)
      VALUES (${APP_ID}, ${CODE_CLIENT_ID})
    `);

    originalPolicyRow = await readPolicyRow();
    await db.execute(sql`UPDATE tools_key_value SET is_active = true WHERE key = ${POLICY_KEY}`);
    await setPolicy(false);
  }, 60_000);

  afterEach(async () => {
    process.env.IAM_TWO_FACTOR_ENABLED = 'true';
    if (app) await setPolicy(false);
  });

  afterAll(async () => {
    try {
      if (db) {
        if (originalPolicyRow) {
          await db.execute(sql`
            UPDATE tools_key_value
            SET value = ${originalPolicyRow.value}, is_active = ${originalPolicyRow.is_active}
            WHERE key = ${POLICY_KEY}
          `);
        }
        await deleteAccessTokenFixtures(db);
        const accountIds = [...principals.map((p) => p.accountId), ...extraAccountIds];
        if (accountIds.length > 0) {
          const accounts = sql.join(
            accountIds.map((id) => sql`${id}`),
            sql`, `,
          );
          await deleteAllScoped([
            sql`DELETE FROM o_auth_access_token WHERE account_id IN (${accounts})`,
            sql`DELETE FROM o_auth_session WHERE account_id IN (${accounts})`,
            sql`DELETE FROM iam_user WHERE account_id IN (${accounts})`,
            sql`DELETE FROM iam_account WHERE id IN (${accounts})`,
          ]);
        }
        await deleteAllScoped([
          sql`DELETE FROM o_auth_authorization_code WHERE client_id = ${CODE_CLIENT_ID}`,
          sql`DELETE FROM o_auth_application_client WHERE application_id = ${APP_ID}`,
          sql`DELETE FROM o_auth_client WHERE id = ${CODE_CLIENT_ID}`,
          sql`DELETE FROM o_auth_application WHERE id = ${APP_ID}`,
        ]);
      }
    } finally {
      for (const [key, value] of Object.entries(ENV_BEFORE)) {
        if (value === undefined) delete process.env[key];
        else process.env[key] = value;
      }
      if (previousPrivateKeyPath === undefined) delete process.env.OAUTH_PRIVATE_KEY_PATH;
      else process.env.OAUTH_PRIVATE_KEY_PATH = previousPrivateKeyPath;
      if (previousPublicKeyPath === undefined) delete process.env.OAUTH_PUBLIC_KEY_PATH;
      else process.env.OAUTH_PUBLIC_KEY_PATH = previousPublicKeyPath;
      rmSync(tmpKeysDir, { recursive: true, force: true });
      await app?.close();
    }
  }, 30_000);

  describe('enrollment, activation, regeneration and deactivation', () => {
    it('walks enroll -> activate -> regenerate -> disable, with the secret as ciphertext and the codes shown once', async () => {
      const owner = await createPrincipal();
      expect((await status(owner.token)).body).toEqual({
        isAvailable: true,
        isRequired: false,
        isEnabled: false,
        remainingRecoveryCodes: 0,
      });

      // Enroll: a pending secret, still inactive, stored encrypted.
      const enrolled = await enroll(owner.token).expect(201);
      const secret = enrolled.body.secret as string;
      expect(secret).toEqual(expect.any(String));
      expect(enrolled.body.otpauthUri).toEqual(expect.stringContaining(secret));
      const pending = await userRow(owner.userId);
      expect(pending.enabled).toBe(false);
      expect(pending.secret).toEqual(expect.any(String));
      expect(pending.secret).not.toBe(secret);
      expect(Crypt.decryptWithAuroraPrivateKey(pending.secret!)).toBe(secret);
      expect((await status(owner.token)).body.isEnabled).toBe(false);

      // Activate with the first code: the recovery codes come back once, stored only as digests.
      const activated = await activate(owner.token, codeAt(secret)).expect(201);
      const firstCodes = activated.body.recoveryCodes as string[];
      expect(firstCodes).toHaveLength(10);
      const active = await userRow(owner.userId);
      expect(active.enabled).toBe(true);
      expect(JSON.parse(active.recovery_codes!)).toEqual(firstCodes.map(iamHashRecoveryCode));
      for (const code of firstCodes) expect(active.recovery_codes).not.toContain(code);
      expect((await status(owner.token)).body).toMatchObject({
        isEnabled: true,
        remainingRecoveryCodes: 10,
      });

      // Regenerate needs a TOTP code (a later step than the one the activation used) and replaces the set.
      const regenerated = await regenerate(owner.token, codeAt(secret, 1)).expect(201);
      const secondCodes = regenerated.body.recoveryCodes as string[];
      expect(secondCodes).toHaveLength(10);
      expect(secondCodes.some((code) => firstCodes.includes(code))).toBe(false);
      expect(JSON.parse((await userRow(owner.userId)).recovery_codes!)).toEqual(
        secondCodes.map(iamHashRecoveryCode),
      );

      // The old set is dead, the new one works: deactivate with one of the NEW recovery codes.
      const oldCode = await disable(owner.token, { recoveryCode: firstCodes[0] }).expect(400);
      expect(oldCode.body.translation).toBe('iam.error.invalidTwoFactorCode');
      expect((await userRow(owner.userId)).enabled).toBe(true);

      const disabled = await disable(owner.token, { recoveryCode: secondCodes[0] }).expect(201);
      expect(disabled.text).toBe('true');
      const cleared = await userRow(owner.userId);
      expect(cleared).toMatchObject({
        enabled: false,
        secret: null,
        recovery_codes: null,
        last_used_step: null,
      });
      expect((await status(owner.token)).body).toMatchObject({
        isEnabled: false,
        remainingRecoveryCodes: 0,
      });
    });

    it('a wrong activation code keeps 2FA inactive and counts an attempt', async () => {
      const owner = await createPrincipal();
      const { secret } = (await enroll(owner.token).expect(201)).body as { secret: string };

      const res = await activate(owner.token, wrongCodeFor(secret)).expect(400);

      expect(res.body.translation).toBe('iam.error.invalidTwoFactorCode');
      const row = await userRow(owner.userId);
      expect(row.enabled).toBe(false);
      expect(row.recovery_codes).toBeNull();
      expect(row.failed_attempts).toBe(1);
    });

    it('activating without enrolling, and enrolling twice over an active 2FA, are refused', async () => {
      const fresh = await createPrincipal();
      const notEnrolled = await activate(fresh.token, '123456').expect(400);
      expect(notEnrolled.body.translation).toBe('iam.error.twoFactorNotEnrolled');

      const active = await createPrincipal({ twoFactor: true });
      const before = await userRow(active.userId);
      const again = await enroll(active.token).expect(409);
      expect(again.body.translation).toBe('iam.error.twoFactorAlreadyEnabled');
      expect((await userRow(active.userId)).secret).toBe(before.secret);
    });

    it('deactivates with a TOTP code and clears every second-factor column', async () => {
      const owner = await createPrincipal({ twoFactor: true });

      const res = await disable(owner.token, { code: codeAt(owner.secret!) }).expect(201);

      expect(res.text).toBe('true');
      expect(await userRow(owner.userId)).toMatchObject({
        enabled: false,
        secret: null,
        recovery_codes: null,
        last_used_step: null,
        failed_attempts: 0,
        locked_until: null,
        challenge_hash: null,
      });
    });

    it('deactivates with a recovery code', async () => {
      const owner = await createPrincipal({ twoFactor: true });

      await disable(owner.token, { recoveryCode: owner.recoveryCodes[3] }).expect(201);

      expect(await userRow(owner.userId)).toMatchObject({
        enabled: false,
        secret: null,
        recovery_codes: null,
      });
    });

    it('refuses a deactivation with a wrong proof, with both proofs or with none, and changes nothing', async () => {
      const owner = await createPrincipal({ twoFactor: true });
      const before = await userRow(owner.userId);

      const wrong = await disable(owner.token, { code: wrongCodeFor(owner.secret!) }).expect(400);
      expect(wrong.body.translation).toBe('iam.error.invalidTwoFactorCode');
      const both = await disable(owner.token, {
        code: codeAt(owner.secret!),
        recoveryCode: owner.recoveryCodes[0],
      }).expect(400);
      expect(both.body.translation).toBe('iam.error.invalidTwoFactorCode');
      await disable(owner.token, {}).expect(400);

      const after = await userRow(owner.userId);
      expect(after.enabled).toBe(true);
      expect(after.secret).toBe(before.secret);
      expect(after.recovery_codes).toBe(before.recovery_codes);
      // Only the wrong code is a guess; the malformed bodies spent no attempt.
      expect(after.failed_attempts).toBe(1);
    });

    it('refuses a deactivation under the forced policy even with a valid code', async () => {
      await setPolicy(true);
      const owner = await createPrincipal({ twoFactor: true });
      const before = await userRow(owner.userId);

      const res = await disable(owner.token, { code: codeAt(owner.secret!) }).expect(409);

      expect(res.body.translation).toBe('iam.error.twoFactorRequired');
      const after = await userRow(owner.userId);
      expect(after.enabled).toBe(true);
      expect(after.secret).toBe(before.secret);
      expect(after.last_used_step).toBeNull();
      expect((await status(owner.token)).body).toMatchObject({ isRequired: true, isEnabled: true });
    });

    it('regeneration needs a TOTP code: a recovery code or a wrong code leaves the set untouched', async () => {
      const owner = await createPrincipal({ twoFactor: true });
      const before = await userRow(owner.userId);

      const withRecovery = await regenerate(owner.token, owner.recoveryCodes[0]).expect(400);
      expect(withRecovery.body.translation).toBe('iam.error.invalidTwoFactorCode');
      await regenerate(owner.token, wrongCodeFor(owner.secret!)).expect(400);

      expect((await userRow(owner.userId)).recovery_codes).toBe(before.recovery_codes);

      const ok = await regenerate(owner.token, codeAt(owner.secret!)).expect(201);
      expect(ok.body.recoveryCodes).toHaveLength(10);
      expect((await userRow(owner.userId)).recovery_codes).not.toBe(before.recovery_codes);
    });

    it('keeps the flag readable with iam.account.get: true after activation, false after disable', async () => {
      const owner = await createPrincipal();
      const reader = await createActor(['iam.account.get']);
      expect(await flagOf(reader, owner.accountId)).toBe(false);

      const { secret } = (await enroll(owner.token).expect(201)).body as { secret: string };
      await activate(owner.token, codeAt(secret)).expect(201);
      expect(await flagOf(reader, owner.accountId)).toBe(true);

      await disable(owner.token, { code: codeAt(secret, 1) }).expect(201);
      expect(await flagOf(reader, owner.accountId)).toBe(false);
    });

    it('keeps the flag readable and false after an administrator reset', async () => {
      const target = await createPrincipal({ twoFactor: true });
      const reader = await createActor(['iam.account.get']);
      const admin = await createActor([RESET_PERMISSION]);
      expect(await flagOf(reader, target.accountId)).toBe(true);

      await reset(admin, target.accountId).expect(201);

      expect(await flagOf(reader, target.accountId)).toBe(false);
    });

    it('the status query counts the recovery codes left after one is spent', async () => {
      const owner = await createPrincipal({ twoFactor: true });
      expect((await status(owner.token)).body.remainingRecoveryCodes).toBe(10);
      // Spend one the way sign-in does: its digest leaves the stored set.
      const remaining = owner.recoveryCodes.slice(1).map(iamHashRecoveryCode);
      await db.execute(sql`
        UPDATE iam_user SET two_factor_authentication_recovery_codes = ${JSON.stringify(remaining)}
        WHERE id = ${owner.userId}
      `);

      expect((await status(owner.token)).body.remainingRecoveryCodes).toBe(9);
    });

    it('with the capability off the status says so and the operations are refused', async () => {
      const owner = await createPrincipal({ twoFactor: true });
      process.env.IAM_TWO_FACTOR_ENABLED = 'false';
      const before = await userRow(owner.userId);

      expect((await status(owner.token)).body).toMatchObject({
        isAvailable: false,
        isRequired: false,
      });
      const res = await enroll(owner.token).expect(400);
      expect(res.body.translation).toBe('iam.error.twoFactorUnavailable');
      await disable(owner.token, { code: codeAt(owner.secret!) }).expect(400);

      const after = await userRow(owner.userId);
      expect(after.enabled).toBe(true);
      expect(after.secret).toBe(before.secret);
    });

    it('is reachable over GraphQL with the same behaviour', async () => {
      const owner = await createPrincipal();

      const query = await graphql(
        owner.token,
        `
          query {
            iamMeTwoFactorAccount {
              isAvailable
              isRequired
              isEnabled
              remainingRecoveryCodes
            }
          }
        `,
      ).expect(200);
      expect(query.body.errors).toBeUndefined();
      expect(query.body.data.iamMeTwoFactorAccount).toEqual({
        isAvailable: true,
        isRequired: false,
        isEnabled: false,
        remainingRecoveryCodes: 0,
      });

      const enrolled = await graphql(
        owner.token,
        `
          mutation {
            iamEnrollTwoFactorMeAccount {
              otpauthUri
              secret
            }
          }
        `,
      ).expect(200);
      const secret = enrolled.body.data.iamEnrollTwoFactorMeAccount.secret as string;

      const activated = await graphql(
        owner.token,
        `
          mutation ($code: String!) {
            iamActivateTwoFactorMeAccount(code: $code) {
              recoveryCodes
            }
          }
        `,
        { code: codeAt(secret) },
      ).expect(200);
      expect(activated.body.errors).toBeUndefined();
      expect(activated.body.data.iamActivateTwoFactorMeAccount.recoveryCodes).toHaveLength(10);
      expect((await userRow(owner.userId)).enabled).toBe(true);
    });
  });

  describe('the secret is masked on every read path', () => {
    it('never appears in GraphQL paginate, find-by-id or the nested account.user', async () => {
      const owner = await createPrincipal({ twoFactor: true });
      const reader = await createActor(['iam.account.get']);
      const ciphertext = (await userRow(owner.userId)).secret!;
      const leaks = (body: unknown): void => {
        const text = JSON.stringify(body);
        expect(text).not.toContain(owner.secret!);
        expect(text).not.toContain(ciphertext);
        for (const code of owner.recoveryCodes) expect(text).not.toContain(code);
        for (const code of owner.recoveryCodes)
          expect(text).not.toContain(iamHashRecoveryCode(code));
      };

      const paged = await graphql(
        reader,
        `
          query ($query: QueryStatementInput) {
            iamPaginateAccounts(query: $query) {
              rows
            }
          }
        `,
        { query: { where: { id: { eq: owner.accountId } }, relations: { user: true } } },
      ).expect(200);
      expect(paged.body.errors).toBeUndefined();
      const rows = paged.body.data.iamPaginateAccounts.rows as Array<{ user?: object }>;
      expect(rows).toHaveLength(1);
      expect(rows[0].user).toBeDefined();
      expect(rows[0].user).not.toHaveProperty('twoFactorAuthenticationSecret');
      leaks(paged.body);

      const found = await graphql(
        reader,
        `
          query ($id: ID, $constraint: QueryStatementInput) {
            iamFindAccountById(id: $id, constraint: $constraint) {
              id
              user {
                id
                isTwoFactorAuthenticationEnabled
              }
            }
          }
        `,
        { id: owner.accountId, constraint: { relations: { user: true } } },
      ).expect(200);
      expect(found.body.errors).toBeUndefined();
      expect(found.body.data.iamFindAccountById.user.id).toBe(owner.userId);
      leaks(found.body);
    });

    it('refuses a where on the secret with 403, as a prefix oracle would need', async () => {
      const owner = await createPrincipal({ twoFactor: true });
      const reader = await createActor(['iam.account.get']);
      const ciphertext = (await userRow(owner.userId)).secret!;
      const QUERY = `
        query ($query: QueryStatementInput) {
          iamPaginateAccounts(query: $query) {
            total
          }
        }
      `;

      const hit = await graphql(reader, QUERY, {
        query: {
          where: {
            user: { twoFactorAuthenticationSecret: { iLike: `${ciphertext.slice(0, 12)}%` } },
          },
        },
      });
      const miss = await graphql(reader, QUERY, {
        query: {
          where: {
            user: { twoFactorAuthenticationSecret: { iLike: 'definitely-not-the-prefix-%' } },
          },
        },
      });

      expect(hit.body.errors?.[0]?.extensions?.originalError?.statusCode).toBe(403);
      expect(miss.body.errors?.[0]?.extensions?.originalError?.statusCode).toBe(403);
      expect(JSON.stringify(hit.body)).not.toContain(ciphertext);
      expect(hit.body).toEqual(miss.body);
    });
  });

  describe('the generic update input never writes the second factor', () => {
    // The REST update-by-id of `iam/user` and `iamUpdateUserById` were retired; the user is only
    // writable through the nested `user` input of `iamUpdateAccountById`.
    it('the account update has no user input field for the flag: the call fails and the flag is unchanged', async () => {
      const owner = await createPrincipal();
      const writer = await createActor(['iam.account.update']);

      const res = await graphql(
        writer,
        `
          mutation ($payload: IamUpdateAccountByIdInput!) {
            iamUpdateAccountById(payload: $payload) {
              id
            }
          }
        `,
        {
          payload: {
            id: owner.accountId,
            user: { id: owner.userId, isTwoFactorAuthenticationEnabled: true },
          },
        },
      );

      expect(res.body.errors).toBeDefined();
      expect((await userRow(owner.userId)).enabled).toBe(false);
    });

    it('the account update has no user input field for the secret: the call fails and the stored secret is unchanged', async () => {
      const owner = await createPrincipal({ twoFactor: true });
      const writer = await createActor(['iam.account.update']);
      const before = await userRow(owner.userId);

      const res = await graphql(
        writer,
        `
          mutation ($payload: IamUpdateAccountByIdInput!) {
            iamUpdateAccountById(payload: $payload) {
              id
            }
          }
        `,
        {
          payload: {
            id: owner.accountId,
            user: { id: owner.userId, twoFactorAuthenticationSecret: 'forged-secret' },
          },
        },
      );

      expect(res.body.errors).toBeDefined();
      expect((await userRow(owner.userId)).secret).toBe(before.secret);
    });
  });

  describe('administrator reset', () => {
    /** A user with every second-factor column populated, so a reset that skips one is visible. */
    const createFullyLoadedPrincipal = async (options: { managedBy?: string } = {}) => {
      const principal = await createPrincipal({ twoFactor: true, ...options });
      await db.execute(sql`
        UPDATE iam_user
        SET two_factor_authentication_last_used_step = 123456,
            two_factor_authentication_failed_attempts = 3,
            two_factor_authentication_locked_until = NOW() + INTERVAL '10 minutes',
            two_factor_authentication_challenge_hash = ${'a'.repeat(64)},
            two_factor_authentication_challenge_expires_at = NOW() + INTERVAL '10 minutes'
        WHERE id = ${principal.userId}
      `);
      return principal;
    };

    const expectFullyCleared = async (userId: string): Promise<void> => {
      expect(await userRow(userId)).toEqual({
        enabled: false,
        secret: null,
        last_used_step: null,
        failed_attempts: 0,
        locked_until: null,
        recovery_codes: null,
        challenge_hash: null,
        challenge_expires_at: null,
      });
    };

    it('is refused without iam.account.resetTwoFactor and changes nothing', async () => {
      const target = await createFullyLoadedPrincipal();
      const before = await userRow(target.userId);
      const withoutPermission = await createActor(['iam.account.update', 'iam.account.get']);

      const res = await reset(withoutPermission, target.accountId);

      expect(res.status).toBe(403);
      expect(res.body.statusCode).toBe(403);
      expect(await userRow(target.userId)).toEqual(before);
    });

    it('with the permission clears every second-factor column', async () => {
      const target = await createFullyLoadedPrincipal();
      const admin = await createActor([RESET_PERMISSION]);

      const res = await reset(admin, target.accountId).expect(201);

      expect(res.text).toBe('true');
      await expectFullyCleared(target.userId);
      // The password and the account are untouched.
      const { rows } = await db.execute<{ is_active: boolean }>(
        sql`SELECT is_active FROM iam_account WHERE id = ${target.accountId}`,
      );
      expect(rows[0].is_active).toBe(true);
    });

    it('works on a managed account (the managedBy reservation is for updates, not for this)', async () => {
      const target = await createFullyLoadedPrincipal({ managedBy: 'business-partner-portal' });
      const admin = await createActor([RESET_PERMISSION]);

      await reset(admin, target.accountId).expect(201);

      await expectFullyCleared(target.userId);
      const { rows } = await db.execute<{ managed_by: string | null }>(
        sql`SELECT managed_by FROM iam_account WHERE id = ${target.accountId}`,
      );
      expect(rows[0].managed_by).toBe('business-partner-portal');
    });

    it('works while the capability is off, so stored state can always be cleared', async () => {
      const target = await createFullyLoadedPrincipal();
      const admin = await createActor([RESET_PERMISSION]);
      process.env.IAM_TWO_FACTOR_ENABLED = 'false';

      await reset(admin, target.accountId).expect(201);

      await expectFullyCleared(target.userId);
    });

    it('keeps the live session of the target: its bearer still works after the reset', async () => {
      const target = await createFullyLoadedPrincipal();
      const admin = await createActor([RESET_PERMISSION]);
      await get('/iam/account/me', target.token).expect(200);

      await reset(admin, target.accountId).expect(201);

      await get('/iam/account/me', target.token).expect(200);
      expect((await status(target.token)).body.isEnabled).toBe(false);
    });

    it('keeps the live hub session of the target: its cookie still gets a code from /authorize after the reset', async () => {
      const target = await createPrincipal({ twoFactor: true });
      const admin = await createActor([RESET_PERMISSION]);
      // The target signs in through the real second step: password, then a TOTP code.
      const first = await signInRequest(usernameOf(target.accountId)).expect(200);
      const { challenge } = first.body as { challenge: string };
      const second = await request(app.getHttpServer())
        .post('/o-auth/sign-in/two-factor')
        .set('Origin', ALLOWED_ORIGIN)
        .send({ challenge, code: codeAt(target.secret!) })
        .expect(204);
      const cookie = hubSessionCookie(second);
      await expectAuthorizeIssuesCode(cookie);

      await reset(admin, target.accountId).expect(201);

      await expectAuthorizeIssuesCode(cookie);
    });

    it('is available over GraphQL', async () => {
      const target = await createFullyLoadedPrincipal();
      const admin = await createActor([RESET_PERMISSION]);

      const res = await graphql(
        admin,
        `
          mutation ($id: ID!) {
            iamResetTwoFactorAccount(id: $id)
          }
        `,
        { id: target.accountId },
      ).expect(200);

      expect(res.body.errors).toBeUndefined();
      expect(res.body.data.iamResetTwoFactorAccount).toBe(true);
      await expectFullyCleared(target.userId);
    });

    it('refuses a SERVICE account and an unknown id', async () => {
      const admin = await createActor([RESET_PERMISSION]);
      const serviceAccountId = randomUUID();
      await insertAccount(serviceAccountId, { type: 'SERVICE' });
      extraAccountIds.push(serviceAccountId);

      const service = await reset(admin, serviceAccountId).expect(400);
      expect(service.body.message).toEqual(expect.stringContaining('SERVICE'));

      await reset(admin, randomUUID()).expect(404);
    });
  });
});
