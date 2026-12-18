/**
 * E2E — TOTP second factor at sign-in (change `add-iam-two-factor-totp`, task 7.1, T-220).
 *
 * Proves, through a fully-booted `AppModule`, a real database and the real HTTP pipeline, that a
 * correct password is no longer enough for a user with two-factor authentication:
 *
 *   - a password-only user is unchanged (204 + `hub_session` cookie)
 *   - a 2FA user gets 200 `{ step: 'totp', challenge }`, no cookie and no session row
 *   - a valid code ends in the session; a wrong one is `invalid_code`; a replayed one (same time
 *     step) is refused; five wrong ones are `two_factor_locked`, even for the correct code, until
 *     the lock expires
 *   - a recovery code works once; an expired, consumed, replaced or inactive-account challenge is
 *     `invalid_challenge`
 *   - the forced policy turns a user without 2FA into `step: 'enroll'`, which finishes through the
 *     enrollment endpoints
 *   - with the capability off none of it applies
 *   - two parallel submissions of one valid code create exactly one session
 *   - the three new endpoints refuse a foreign or missing `Origin` before consuming anything
 *
 * ENVIRONMENT. The capability switch (`IAM_TWO_FACTOR_ENABLED`) and the lockout limits are set by
 * this file before the app boots, so the developer's `.env` never decides anything here. The forced
 * policy is the `iam.twoFactor.required` key-value, written through the `TOOLS_KEY_VALUE_CONFIG`
 * port and restored to its original row state in `afterAll`. It is shared state in a shared
 * database: every test that turns it on turns it off again in `afterEach`.
 *
 * FIXTURE ISOLATION. Every account/user is created by this suite with ids generated per run and
 * deleted in `afterAll`, together with the sessions the sign-ins created.
 *
 * Runs against the shared database: it is executed by the owner, not by CI.
 */

// Hoisted above the imports: the sign-in throttle and the second-factor limits are read when
// their modules load / when the service is constructed, so a plain assignment in `beforeAll`
// would be too late. The throttle allows 5 sign-ins per minute per IP by default.
const ENV_BEFORE = vi.hoisted(() => {
  const keys = [
    'IAM_TWO_FACTOR_ENABLED',
    'IAM_TWO_FACTOR_MAX_ATTEMPTS',
    'IAM_TWO_FACTOR_LOCK_SECONDS',
    'THROTTLE_OAUTH_SIGN_IN_LIMIT',
    'APP_CORS_ORIGIN',
    'OAUTH_STRATEGY',
  ] as const;
  const before = Object.fromEntries(keys.map((key) => [key, process.env[key]]));

  process.env.IAM_TWO_FACTOR_ENABLED = 'true';
  process.env.IAM_TWO_FACTOR_MAX_ATTEMPTS = '5';
  process.env.IAM_TWO_FACTOR_LOCK_SECONDS = '900';
  process.env.THROTTLE_OAUTH_SIGN_IN_LIMIT = '1000';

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
import { inSystemContext } from '../request-context/system-context.fixture.js';

const ALLOWED_ORIGIN = 'https://hub.e2e-two-factor-sign-in.test';
const FOREIGN_ORIGIN = 'https://evil.example';
const PASSWORD = 'e2e-two-factor-password-123';
const RUN_KEY = randomUUID().slice(0, 8);
const APP_ID = randomUUID();
const CODE_CLIENT_ID = randomUUID();
const APP_CODE = `e2e-two-factor-${RUN_KEY}`;
const REDIRECT_URI = 'https://app.e2e-two-factor.test/auth/callback';
// Any well-formed S256 challenge: these tests only need /authorize to find the session and mint a code.
const PKCE_CHALLENGE = createHash('sha256').update('e2e-two-factor-verifier').digest('base64url');
const MAX_ATTEMPTS = 5;
const POLICY_KEY = 'iam.twoFactor.required';

const SIGN_IN = '/o-auth/sign-in';
const SECOND_STEP = '/o-auth/sign-in/two-factor';
const ENROLLMENT_START = '/o-auth/sign-in/two-factor/enrollment';
const ENROLLMENT_CONFIRM = '/o-auth/sign-in/two-factor/enrollment/confirmation';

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

describe('o-auth — two-factor sign-in (e2e)', () => {
  let app: INestApplication<App>;
  let db: NodePgDatabase;
  let keyValue: IToolsKeyValueConfig;
  let tmpKeysDir: string;
  let previousPublicKeyPath: string | undefined;
  let previousPrivateKeyPath: string | undefined;
  let originalPolicyRow: { value: string | null; is_active: boolean } | undefined;

  interface Principal {
    accountId: string;
    userId: string;
    username: string;
    /** Plain TOTP secret; `null` when the user has no second factor. */
    secret: string | null;
    /** Clear recovery codes; empty when the user has no second factor. */
    recoveryCodes: string[];
  }
  const principals: Principal[] = [];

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

  /** A fresh account + user with a known password; one per test so no state leaks between them. */
  const createPrincipal = async (options: { twoFactor?: boolean } = {}): Promise<Principal> => {
    const accountId = randomUUID();
    const userId = randomUUID();
    const username = `e2e-2fa-sign-in-${accountId}`;
    const secret = options.twoFactor ? iamGenerateTotpSecret() : null;
    const recoveryCodes = options.twoFactor ? iamGenerateRecoveryCodes() : [];

    await db.execute(sql`
      INSERT INTO iam_account (id, type, email, username, is_active, client_id, d_application_codes, d_permissions, d_tenants, created_at)
      VALUES (
        ${accountId}, 'USER', ${`${username}@test.local`}, ${username},
        true, ${CODE_CLIENT_ID}, ARRAY[]::varchar[], ${JSON.stringify({ all: [] })}::jsonb,
        ARRAY[]::uuid[], NOW()
      )
    `);
    await db.execute(sql`
      INSERT INTO iam_user (id, account_id, name, password, is_two_factor_authentication_enabled, two_factor_authentication_secret, two_factor_authentication_recovery_codes, created_at)
      VALUES (
        ${userId}, ${accountId}, 'E2E Two Factor', ${bcrypt.hashSync(PASSWORD, 10)},
        ${options.twoFactor === true},
        ${secret ? Crypt.encryptWithAuroraPublicKey(secret) : null},
        ${options.twoFactor ? JSON.stringify(recoveryCodes.map(iamHashRecoveryCode)) : null},
        NOW()
      )
    `);

    const principal = { accountId, userId, username, secret, recoveryCodes };
    principals.push(principal);
    return principal;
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
    }>(sql`
      SELECT is_two_factor_authentication_enabled AS enabled,
             two_factor_authentication_secret AS secret,
             two_factor_authentication_last_used_step AS last_used_step,
             two_factor_authentication_failed_attempts AS failed_attempts,
             two_factor_authentication_locked_until AS locked_until,
             two_factor_authentication_recovery_codes AS recovery_codes,
             two_factor_authentication_challenge_hash AS challenge_hash
      FROM iam_user WHERE id = ${userId}
    `);
    return rows[0];
  };

  const sessionCount = async (accountId: string): Promise<number> => {
    const { rows } = await db.execute<{ n: number }>(
      sql`SELECT count(*)::int AS n FROM o_auth_session WHERE account_id = ${accountId}`,
    );
    return rows[0].n;
  };

  const cookiesOf = (res: request.Response): string[] =>
    ([] as string[]).concat(res.headers['set-cookie'] ?? []);

  const hubSessionOf = (res: request.Response): string | undefined =>
    cookiesOf(res).find((cookie) => cookie.startsWith('hub_session='));

  const post = (
    path: string,
    body: Record<string, unknown>,
    origin: string | null = ALLOWED_ORIGIN,
  ) => {
    const req = request(app.getHttpServer()).post(path);
    if (origin) req.set('Origin', origin);
    return req.send(body);
  };

  const signIn = (principal: Principal) =>
    post(SIGN_IN, { username: principal.username, password: PASSWORD });

  /** Password step of a user that must answer a second step; returns the challenge. */
  const startChallenge = async (
    principal: Principal,
    expectedStep: 'totp' | 'enroll' = 'totp',
  ): Promise<string> => {
    const res = await signIn(principal).expect(200);
    expect(res.body.step).toBe(expectedStep);
    expect(res.body.challenge).toEqual(expect.any(String));
    return res.body.challenge as string;
  };

  const submit = (challenge: string, proof: { code: string } | { recoveryCode: string }) =>
    post(SECOND_STEP, { challenge, ...proof });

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

    // The secret is encrypted with the public key and the sign-in decrypts it with the private
    // one, so the fixtures need a consistent pair on disk.
    tmpKeysDir = mkdtempSync(join(tmpdir(), 'aurora-e2e-two-factor-sign-in-keys-'));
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
    keyValue = moduleRef.get(TOOLS_KEY_VALUE_CONFIG, { strict: false });

    // A public application (no secret) and its AUTHORIZATION_CODE client, bound by the pivot, so
    // `/o-auth/authorize` can be exercised with a real hub_session cookie.
    await db.execute(sql`
      INSERT INTO o_auth_application (id, code, name, token_endpoint_auth_method, created_at)
      VALUES (${APP_ID}, ${APP_CODE}, 'E2E Two Factor', 'NONE', NOW())
    `);
    await db.execute(sql`
      INSERT INTO o_auth_client (id, grant_type, name, is_master, is_active, redirect, created_at)
      VALUES (${CODE_CLIENT_ID}, 'AUTHORIZATION_CODE', 'E2E Two Factor Code Grant', false, true, ${REDIRECT_URI}, NOW())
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
        if (principals.length > 0) {
          const accounts = sql.join(
            principals.map((principal) => sql`${principal.accountId}`),
            sql`, `,
          );
          await deleteAllScoped([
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

  describe('the password step', () => {
    it('leaves a user without two-factor unchanged: 204 and the session cookie', async () => {
      const principal = await createPrincipal();

      const res = await signIn(principal).expect(204);

      expect(hubSessionOf(res)).toBeDefined();
      expect(await sessionCount(principal.accountId)).toBe(1);
    });

    it('answers a two-factor user with 200 { step: totp, challenge } and creates no cookie and no session', async () => {
      const principal = await createPrincipal({ twoFactor: true });

      const res = await signIn(principal).expect(200);

      expect(res.body).toEqual({ step: 'totp', challenge: expect.any(String) });
      expect(cookiesOf(res)).toHaveLength(0);
      expect(await sessionCount(principal.accountId)).toBe(0);
      // Only the digest of the challenge is stored, never the challenge itself.
      const row = await userRow(principal.userId);
      expect(row.challenge_hash).toEqual(expect.any(String));
      expect(row.challenge_hash).not.toBe(res.body.challenge);
    });

    it('with a wrong password a two-factor user gets no challenge at all', async () => {
      const principal = await createPrincipal({ twoFactor: true });

      const res = await post(SIGN_IN, {
        username: principal.username,
        password: 'not-the-password',
      }).expect(400);

      expect(res.body.error).toBe('invalid_grant');
      expect((await userRow(principal.userId)).challenge_hash).toBeNull();
    });
  });

  describe('the code step', () => {
    it('a valid code ends in the session cookie and a session row, and consumes the challenge', async () => {
      const principal = await createPrincipal({ twoFactor: true });
      const challenge = await startChallenge(principal);

      const res = await submit(challenge, { code: codeAt(principal.secret!) }).expect(204);

      expect(hubSessionOf(res)).toBeDefined();
      expect(await sessionCount(principal.accountId)).toBe(1);
      const row = await userRow(principal.userId);
      expect(row.last_used_step).not.toBeNull();
      expect(row.challenge_hash).toBeNull();
      expect(row.failed_attempts).toBe(0);

      // The same challenge cannot start a second session.
      const reused = await submit(challenge, { code: codeAt(principal.secret!, 1) }).expect(400);
      expect(reused.body.error).toBe('invalid_challenge');
      expect(cookiesOf(reused)).toHaveLength(0);
      expect(await sessionCount(principal.accountId)).toBe(1);
    });

    it('a wrong code is invalid_code with no cookie, counts an attempt and leaves the challenge usable', async () => {
      const principal = await createPrincipal({ twoFactor: true });
      const challenge = await startChallenge(principal);

      const wrong = await submit(challenge, { code: wrongCodeFor(principal.secret!) }).expect(400);

      expect(wrong.body.error).toBe('invalid_code');
      expect(cookiesOf(wrong)).toHaveLength(0);
      expect(await sessionCount(principal.accountId)).toBe(0);
      expect((await userRow(principal.userId)).failed_attempts).toBe(1);

      await submit(challenge, { code: codeAt(principal.secret!) }).expect(204);
      expect(await sessionCount(principal.accountId)).toBe(1);
      expect((await userRow(principal.userId)).failed_attempts).toBe(0);
    });

    it('a code of a time step already used is refused; a later step is accepted', async () => {
      const principal = await createPrincipal({ twoFactor: true });
      const used = codeAt(principal.secret!);
      await submit(await startChallenge(principal), { code: used }).expect(204);

      const replay = await submit(await startChallenge(principal), { code: used }).expect(400);
      expect(replay.body.error).toBe('invalid_code');
      expect(cookiesOf(replay)).toHaveLength(0);
      expect(await sessionCount(principal.accountId)).toBe(1);

      await submit(await startChallenge(principal), { code: codeAt(principal.secret!, 1) }).expect(
        204,
      );
      expect(await sessionCount(principal.accountId)).toBe(2);
    });

    it('five wrong codes lock the step, which then refuses even the correct code until it expires', async () => {
      const principal = await createPrincipal({ twoFactor: true });
      const challenge = await startChallenge(principal);
      const wrong = wrongCodeFor(principal.secret!);

      for (let attempt = 1; attempt < MAX_ATTEMPTS; attempt++) {
        const res = await submit(challenge, { code: wrong }).expect(400);
        expect(res.body.error).toBe('invalid_code');
      }
      const locking = await submit(challenge, { code: wrong }).expect(400);
      expect(locking.body.error).toBe('two_factor_locked');

      const correctButLocked = await submit(challenge, { code: codeAt(principal.secret!) }).expect(
        400,
      );
      expect(correctButLocked.body.error).toBe('two_factor_locked');
      expect(cookiesOf(correctButLocked)).toHaveLength(0);
      expect(await sessionCount(principal.accountId)).toBe(0);

      // Unlock by letting the lock lapse (the lock length is 900 s, too long to wait out).
      await db.execute(sql`
        UPDATE iam_user
        SET two_factor_authentication_locked_until = NOW() - INTERVAL '1 minute'
        WHERE id = ${principal.userId}
      `);

      await submit(challenge, { code: codeAt(principal.secret!) }).expect(204);
      expect(await sessionCount(principal.accountId)).toBe(1);
    });

    it('leaves the password lockout untouched: the password counters keep their values and the password still reaches the step once the 2FA lock lifts', async () => {
      const principal = await createPrincipal({ twoFactor: true });
      const challenge = await startChallenge(principal);
      // A non-default password counter makes "untouched" observable (a reset or an increment shows).
      await db.execute(
        sql`UPDATE iam_user SET failed_login_attempts = 2 WHERE id = ${principal.userId}`,
      );
      const passwordState = async () => {
        const { rows } = await db.execute<{ failed: number; locked: string | null }>(
          sql`SELECT failed_login_attempts AS failed, locked_until AS locked FROM iam_user WHERE id = ${principal.userId}`,
        );
        return rows[0];
      };
      const before = await passwordState();
      expect(before).toEqual({ failed: 2, locked: null });

      const wrong = wrongCodeFor(principal.secret!);
      for (let attempt = 1; attempt < MAX_ATTEMPTS; attempt++) {
        await submit(challenge, { code: wrong }).expect(400);
      }
      const locking = await submit(challenge, { code: wrong }).expect(400);
      expect(locking.body.error).toBe('two_factor_locked');
      expect((await userRow(principal.userId)).locked_until).not.toBeNull();
      expect(await passwordState()).toEqual(before);

      await db.execute(sql`
        UPDATE iam_user
        SET two_factor_authentication_locked_until = NOW() - INTERVAL '1 minute'
        WHERE id = ${principal.userId}
      `);

      // The correct password reaches the second step again, and the correct code finishes it.
      const next = await startChallenge(principal);
      await submit(next, { code: codeAt(principal.secret!) }).expect(204);
      expect(await sessionCount(principal.accountId)).toBe(1);
    });

    it('a recovery code opens the session once and is refused the second time', async () => {
      const principal = await createPrincipal({ twoFactor: true });
      const [recoveryCode] = principal.recoveryCodes;

      const first = await submit(await startChallenge(principal), { recoveryCode }).expect(204);

      expect(hubSessionOf(first)).toBeDefined();
      const afterFirst = await userRow(principal.userId);
      expect(JSON.parse(afterFirst.recovery_codes!)).toHaveLength(
        principal.recoveryCodes.length - 1,
      );
      expect(JSON.parse(afterFirst.recovery_codes!)).not.toContain(
        iamHashRecoveryCode(recoveryCode),
      );

      const second = await submit(await startChallenge(principal), { recoveryCode }).expect(400);
      expect(second.body.error).toBe('invalid_code');
      expect(cookiesOf(second)).toHaveLength(0);
      expect(await sessionCount(principal.accountId)).toBe(1);
    });

    it('a body with both proofs, with none, or with a malformed challenge creates nothing', async () => {
      const principal = await createPrincipal({ twoFactor: true });
      const challenge = await startChallenge(principal);

      const both = await post(SECOND_STEP, {
        challenge,
        code: codeAt(principal.secret!),
        recoveryCode: principal.recoveryCodes[0],
      }).expect(400);
      expect(both.body.error).toBe('invalid_request');

      const none = await post(SECOND_STEP, { challenge }).expect(400);
      expect(none.body.error).toBe('invalid_request');

      const malformed = await submit('not-a-challenge', { code: codeAt(principal.secret!) }).expect(
        400,
      );
      expect(malformed.body.error).toBe('invalid_challenge');

      expect(await sessionCount(principal.accountId)).toBe(0);
      // None of them spent an attempt of the real challenge.
      expect((await userRow(principal.userId)).failed_attempts).toBe(0);
    });
  });

  describe('the challenge', () => {
    it('an expired challenge is invalid_challenge even with the correct code', async () => {
      const principal = await createPrincipal({ twoFactor: true });
      const challenge = await startChallenge(principal);
      await db.execute(sql`
        UPDATE iam_user
        SET two_factor_authentication_challenge_expires_at = NOW() - INTERVAL '1 minute'
        WHERE id = ${principal.userId}
      `);

      const res = await submit(challenge, { code: codeAt(principal.secret!) }).expect(400);

      expect(res.body.error).toBe('invalid_challenge');
      expect(cookiesOf(res)).toHaveLength(0);
      expect(await sessionCount(principal.accountId)).toBe(0);
    });

    it('a newer sign-in replaces the previous challenge', async () => {
      const principal = await createPrincipal({ twoFactor: true });
      const first = await startChallenge(principal);
      const second = await startChallenge(principal);

      const stale = await submit(first, { code: codeAt(principal.secret!) }).expect(400);
      expect(stale.body.error).toBe('invalid_challenge');
      expect(await sessionCount(principal.accountId)).toBe(0);

      await submit(second, { code: codeAt(principal.secret!) }).expect(204);
      expect(await sessionCount(principal.accountId)).toBe(1);
    });

    it('an account deactivated between the two steps gets no session', async () => {
      const principal = await createPrincipal({ twoFactor: true });
      const challenge = await startChallenge(principal);
      await db.execute(
        sql`UPDATE iam_account SET is_active = false WHERE id = ${principal.accountId}`,
      );

      const res = await submit(challenge, { code: codeAt(principal.secret!) }).expect(400);

      expect(res.body.error).toBe('invalid_challenge');
      expect(cookiesOf(res)).toHaveLength(0);
      expect(await sessionCount(principal.accountId)).toBe(0);
    });

    it('two parallel submissions of one valid code with one challenge create exactly one session', async () => {
      const principal = await createPrincipal({ twoFactor: true });
      const challenge = await startChallenge(principal);
      const code = codeAt(principal.secret!);

      const [a, b] = await Promise.all([submit(challenge, { code }), submit(challenge, { code })]);

      expect([a.status, b.status].sort()).toEqual([204, 400]);
      const loser = a.status === 400 ? a : b;
      expect(['invalid_challenge', 'invalid_code']).toContain(loser.body.error);
      expect(cookiesOf(loser)).toHaveLength(0);
      expect(await sessionCount(principal.accountId)).toBe(1);
    });
  });

  describe('the forced policy', () => {
    it('turns a user without two-factor into step enroll, which finishes through the enrollment endpoints', async () => {
      await setPolicy(true);
      const principal = await createPrincipal();

      const signedIn = await signIn(principal).expect(200);
      expect(signedIn.body).toEqual({ step: 'enroll', challenge: expect.any(String) });
      expect(cookiesOf(signedIn)).toHaveLength(0);
      const challenge = signedIn.body.challenge as string;

      const started = await post(ENROLLMENT_START, { challenge }).expect(200);
      expect(started.body.secret).toEqual(expect.any(String));
      expect(started.body.otpauthUri).toContain(started.body.secret);
      expect(cookiesOf(started)).toHaveLength(0);
      // The secret is stored as ciphertext and the second factor stays inactive until confirmed.
      const pending = await userRow(principal.userId);
      expect(pending.enabled).toBe(false);
      expect(pending.secret).toEqual(expect.any(String));
      expect(pending.secret).not.toBe(started.body.secret);
      expect(Crypt.decryptWithAuroraPrivateKey(pending.secret!)).toBe(started.body.secret);
      expect(await sessionCount(principal.accountId)).toBe(0);

      const confirmed = await post(ENROLLMENT_CONFIRM, {
        challenge,
        code: codeAt(started.body.secret),
      }).expect(200);
      expect(hubSessionOf(confirmed)).toBeDefined();
      expect(confirmed.body.recoveryCodes).toHaveLength(10);
      const active = await userRow(principal.userId);
      expect(active.enabled).toBe(true);
      expect(active.challenge_hash).toBeNull();
      expect(JSON.parse(active.recovery_codes!)).toEqual(
        (confirmed.body.recoveryCodes as string[]).map(iamHashRecoveryCode),
      );
      expect(await sessionCount(principal.accountId)).toBe(1);

      // The challenge is spent.
      const again = await post(ENROLLMENT_CONFIRM, {
        challenge,
        code: codeAt(started.body.secret, 1),
      }).expect(400);
      expect(again.body.error).toBe('invalid_challenge');
      expect(await sessionCount(principal.accountId)).toBe(1);

      // From now on the same user answers with the TOTP step, not the enrollment.
      const next = await signIn(principal).expect(200);
      expect(next.body.step).toBe('totp');
    });

    it('a wrong first code leaves the enrollment pending and creates no session', async () => {
      await setPolicy(true);
      const principal = await createPrincipal();
      const challenge = await startChallenge(principal, 'enroll');
      const started = await post(ENROLLMENT_START, { challenge }).expect(200);

      const wrong = await post(ENROLLMENT_CONFIRM, {
        challenge,
        code: wrongCodeFor(started.body.secret),
      }).expect(400);

      expect(wrong.body.error).toBe('invalid_code');
      expect(cookiesOf(wrong)).toHaveLength(0);
      expect((await userRow(principal.userId)).enabled).toBe(false);
      expect(await sessionCount(principal.accountId)).toBe(0);

      await post(ENROLLMENT_CONFIRM, { challenge, code: codeAt(started.body.secret) }).expect(200);
      expect(await sessionCount(principal.accountId)).toBe(1);
    });

    it('confirming before starting the enrollment, or using an enroll challenge as a code step, is invalid_challenge', async () => {
      await setPolicy(true);
      const principal = await createPrincipal();
      const challenge = await startChallenge(principal, 'enroll');

      const notStarted = await post(ENROLLMENT_CONFIRM, { challenge, code: '123456' }).expect(400);
      expect(notStarted.body.error).toBe('invalid_challenge');

      const started = await post(ENROLLMENT_START, { challenge }).expect(200);
      const asCodeStep = await submit(challenge, { code: codeAt(started.body.secret) }).expect(400);
      expect(asCodeStep.body.error).toBe('invalid_challenge');

      expect(await sessionCount(principal.accountId)).toBe(0);
      expect((await userRow(principal.userId)).enabled).toBe(false);
    });

    it('a totp challenge cannot be used to start an enrollment (it would replace the secret)', async () => {
      await setPolicy(true);
      const principal = await createPrincipal({ twoFactor: true });
      const before = await userRow(principal.userId);
      const challenge = await startChallenge(principal, 'totp');

      const res = await post(ENROLLMENT_START, { challenge }).expect(400);

      expect(res.body.error).toBe('invalid_challenge');
      expect((await userRow(principal.userId)).secret).toBe(before.secret);
    });

    it('keeps a live session alive when the policy is turned on: the same cookie still gets a code from /authorize', async () => {
      const principal = await createPrincipal();
      const signedIn = await signIn(principal).expect(204);
      const cookie = hubSessionOf(signedIn)!.split(';')[0];
      await expectAuthorizeIssuesCode(cookie);

      await setPolicy(true);

      await expectAuthorizeIssuesCode(cookie);
      // A NEW sign-in of the same user is where the policy bites.
      expect((await signIn(principal).expect(200)).body.step).toBe('enroll');
    });

    it('a user who already has two-factor still gets the totp step under the policy', async () => {
      await setPolicy(true);
      const principal = await createPrincipal({ twoFactor: true });

      const res = await signIn(principal).expect(200);

      expect(res.body.step).toBe('totp');
    });
  });

  describe('the capability switch off', () => {
    it('ignores a user flagged with two-factor: plain 204 and the cookie', async () => {
      const principal = await createPrincipal({ twoFactor: true });
      process.env.IAM_TWO_FACTOR_ENABLED = 'false';

      const res = await signIn(principal).expect(204);

      expect(hubSessionOf(res)).toBeDefined();
      expect(await sessionCount(principal.accountId)).toBe(1);
      expect((await userRow(principal.userId)).challenge_hash).toBeNull();
    });

    it('ignores the forced policy: a user without two-factor signs in directly', async () => {
      await setPolicy(true);
      const principal = await createPrincipal();
      process.env.IAM_TWO_FACTOR_ENABLED = 'false';

      const res = await signIn(principal).expect(204);

      expect(hubSessionOf(res)).toBeDefined();
    });
  });

  describe('the Origin check on the new endpoints', () => {
    it('refuses a foreign or missing Origin with 403 before consuming the challenge or the code', async () => {
      const principal = await createPrincipal({ twoFactor: true });
      const challenge = await startChallenge(principal);
      const code = codeAt(principal.secret!);

      for (const origin of [FOREIGN_ORIGIN, null]) {
        const second = await post(SECOND_STEP, { challenge, code }, origin).expect(403);
        const start = await post(ENROLLMENT_START, { challenge }, origin).expect(403);
        const confirm = await post(ENROLLMENT_CONFIRM, { challenge, code }, origin).expect(403);
        for (const res of [second, start, confirm]) {
          expect(cookiesOf(res)).toHaveLength(0);
        }
      }

      // Nothing was consumed: the same challenge and code still work from the allowed Origin.
      const row = await userRow(principal.userId);
      expect(row.failed_attempts).toBe(0);
      expect(row.last_used_step).toBeNull();
      expect(await sessionCount(principal.accountId)).toBe(0);
      await submit(challenge, { code }).expect(204);
    });
  });
});
