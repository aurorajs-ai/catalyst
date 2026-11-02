import {
  iamBase32Decode,
  iamCreateTwoFactorChallenge,
  iamHashRecoveryCode,
  iamHashTwoFactorChallengeVerifier,
  iamHotp,
  iamParseTwoFactorChallenge,
  type IamTwoFactorPatch,
} from '@app/iam/shared/index.js';
import type { IamDrizzleUserRepository } from '@app/iam/user/infrastructure/drizzle/iam-drizzle-user.repository.js';
import { Crypt } from '@aurorajs.dev/core-back';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import type { ConfigService } from '@nestjs/config';
import { generateKeyPairSync } from 'node:crypto';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { Mock } from 'vitest';
import { IamTwoFactorService } from './iam-two-factor.service.js';

const USER_ID = '3f2b8c1e-5d4a-4f6b-9a7c-1e2d3c4b5a69';
const SECRET = 'GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ';
const NOW_MS = 1_111_111_109_000;
const STEP = Math.floor(NOW_MS / 1000 / 30);
const currentCode = (): string => iamHotp(iamBase32Decode(SECRET), STEP);

describe('IamTwoFactorService', () => {
  let publicKeyPath: string;
  let privateKeyPath: string;
  const previousEnv = {
    pub: process.env.OAUTH_PUBLIC_KEY_PATH,
    priv: process.env.OAUTH_PRIVATE_KEY_PATH,
  };

  beforeAll(() => {
    // A real key pair: the secret must survive a real encrypt/decrypt round trip, not a mock.
    const { publicKey, privateKey } = generateKeyPairSync('rsa', {
      modulusLength: 2048,
      publicKeyEncoding: { type: 'spki', format: 'pem' },
      privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
    });
    const dir = mkdtempSync(join(tmpdir(), 'iam-2fa-'));
    publicKeyPath = join(dir, 'public.pem');
    privateKeyPath = join(dir, 'private.pem');
    writeFileSync(publicKeyPath, publicKey);
    writeFileSync(privateKeyPath, privateKey);
  });

  afterAll(() => {
    process.env.OAUTH_PUBLIC_KEY_PATH = previousEnv.pub;
    process.env.OAUTH_PRIVATE_KEY_PATH = previousEnv.priv;
  });

  let repository: Record<string, Mock>;
  let env: Record<string, string | undefined>;
  let keyValue: { getKeyValue: Mock };
  let written: Array<IamTwoFactorPatch | null>;
  let userRow: Record<string, unknown>;
  let accountIsActive: boolean;

  const build = (): IamTwoFactorService =>
    new IamTwoFactorService(
      repository as unknown as IamDrizzleUserRepository,
      {
        get: (key: string, fallback?: unknown) => env[key] ?? fallback,
      } as unknown as ConfigService,
      keyValue as never,
    );

  beforeEach(() => {
    process.env.OAUTH_PUBLIC_KEY_PATH = publicKeyPath;
    process.env.OAUTH_PRIVATE_KEY_PATH = privateKeyPath;
    env = {};
    written = [];
    accountIsActive = true;
    userRow = {
      id: USER_ID,
      accountId: 'acc-1',
      isTwoFactorAuthenticationEnabled: false,
      twoFactorAuthenticationSecret: Crypt.encryptWithAuroraPublicKey(SECRET),
      twoFactorAuthenticationLastUsedStep: null,
      twoFactorAuthenticationFailedAttempts: 0,
      twoFactorAuthenticationLockedUntil: null,
      twoFactorAuthenticationRecoveryCodes: null,
      twoFactorAuthenticationChallengeHash: null,
      twoFactorAuthenticationChallengeExpiresAt: null,
    };
    keyValue = { getKeyValue: vi.fn().mockResolvedValue(null) };
    repository = {
      // Same contract as the real method: snapshot in, decision out, its patch "written".
      withLockedTwoFactorState: vi.fn(
        async (
          _id: string,
          decide: (s: unknown) => Promise<{ patch: IamTwoFactorPatch | null }>,
        ) => {
          const decision = await decide({
            user: userRow,
            nowMs: NOW_MS,
            accountIsActive,
            accountType: 'USER',
            accountUsername: 'ana',
          });
          written.push(decision.patch);
          return decision;
        },
      ),
      storeTwoFactorChallenge: vi.fn().mockResolvedValue(undefined),
      storePendingTwoFactorSecret: vi.fn().mockResolvedValue(true),
      resetTwoFactor: vi.fn().mockResolvedValue(undefined),
      findTwoFactorSummaryByAccountId: vi.fn(),
    };
  });

  describe('configuration', () => {
    it('defaults to 5 attempts, 900 s lock and the Aurora issuer', () => {
      const service = build();

      expect(service.limits).toEqual({ maxAttempts: 5, lockSeconds: 900 });
      expect(service.issuer).toBe('Aurora');
    });

    it('reads IAM_TWO_FACTOR_MAX_ATTEMPTS, IAM_TWO_FACTOR_LOCK_SECONDS and IAM_TWO_FACTOR_ISSUER', () => {
      env = {
        IAM_TWO_FACTOR_MAX_ATTEMPTS: '3',
        IAM_TWO_FACTOR_LOCK_SECONDS: '60',
        IAM_TWO_FACTOR_ISSUER: 'Acme',
      };

      const service = build();

      expect(service.limits).toEqual({ maxAttempts: 3, lockSeconds: 60 });
      expect(service.issuer).toBe('Acme');
    });

    it('is available only when IAM_TWO_FACTOR_ENABLED is the string true', () => {
      expect(build().isAvailable()).toBe(false);
      env.IAM_TWO_FACTOR_ENABLED = 'true';
      expect(build().isAvailable()).toBe(true);
    });
  });

  describe('isPolicyRequired', () => {
    it('reads the iam.twoFactor.required key through the key-value port', async () => {
      keyValue.getKeyValue.mockResolvedValue(true);

      await expect(build().isPolicyRequired()).resolves.toBe(true);
      expect(keyValue.getKeyValue).toHaveBeenCalledWith('iam.twoFactor.required');
    });

    it.each([null, undefined, false, 'true', 1])('counts %j as not required', async (value) => {
      keyValue.getKeyValue.mockResolvedValue(value);

      await expect(build().isPolicyRequired()).resolves.toBe(false);
    });
  });

  describe('issueChallenge', () => {
    it('stores only the digest of the verifier, for ten minutes, and returns <userId>.<verifier>', async () => {
      const challenge = await build().issueChallenge(USER_ID);

      const parsed = iamParseTwoFactorChallenge(challenge)!;
      expect(parsed.userId).toBe(USER_ID);
      expect(repository.storeTwoFactorChallenge).toHaveBeenCalledWith(
        USER_ID,
        iamHashTwoFactorChallengeVerifier(parsed.verifier),
        600,
      );
    });
  });

  describe('enroll (profile)', () => {
    it('stores the secret ENCRYPTED and returns the plaintext once, with the otpauth URI', async () => {
      env.IAM_TWO_FACTOR_ISSUER = 'Acme';

      const result = await build().enroll({ userId: USER_ID, username: 'ana' });

      expect(result).not.toBeNull();
      const stored = repository.storePendingTwoFactorSecret.mock.calls[0][1] as string;
      expect(stored).not.toBe(result!.secret);
      expect(stored).not.toContain(result!.secret);
      expect(Crypt.decryptWithAuroraPrivateKey(stored)).toBe(result!.secret);
      expect(result!.otpauthUri).toBe(
        `otpauth://totp/Acme:ana?secret=${result!.secret}&issuer=Acme&algorithm=SHA1&digits=6&period=30`,
      );
    });

    it('answers null when 2FA is already active (the conditional write matched nothing)', async () => {
      repository.storePendingTwoFactorSecret.mockResolvedValue(false);

      await expect(build().enroll({ userId: USER_ID, username: 'ana' })).resolves.toBeNull();
    });
  });

  describe('activate', () => {
    it('decrypts the stored secret, accepts its current code and returns ten fresh recovery codes once', async () => {
      const result = await build().activate(USER_ID, currentCode());

      if (result.outcome !== 'accepted') throw new Error('expected an accepted activation');
      expect(result.recoveryCodes).toHaveLength(10);
      const patch = written[0]!;
      expect(patch.isTwoFactorAuthenticationEnabled).toBe(true);
      expect(patch.twoFactorAuthenticationLastUsedStep).toBe(STEP);
      // The stored digests are exactly those of the codes handed out — and nothing in clear.
      expect(JSON.parse(patch.twoFactorAuthenticationRecoveryCodes!)).toEqual(
        result.recoveryCodes.map(iamHashRecoveryCode),
      );
      expect(JSON.stringify(patch)).not.toContain(result.recoveryCodes[0]);
    });

    it('returns no recovery codes when the code is wrong, and counts the failure', async () => {
      const result = await build().activate(USER_ID, '000000');

      expect(result).toEqual({ outcome: 'invalid-code' });
      expect(written[0]).toEqual({ twoFactorAuthenticationFailedAttempts: 1 });
    });

    it('applies the configured limits: the Nth wrong code locks', async () => {
      env.IAM_TWO_FACTOR_MAX_ATTEMPTS = '1';

      const result = await build().activate(USER_ID, '000000');

      expect(result.outcome).toBe('locked');
    });

    it('answers not-enrolled when no secret is stored', async () => {
      userRow.twoFactorAuthenticationSecret = null;

      await expect(build().activate(USER_ID, currentCode())).resolves.toEqual({
        outcome: 'not-enrolled',
      });
    });
  });

  describe('signIn', () => {
    const live = (): string => {
      const { challenge, digest } = iamCreateTwoFactorChallenge(USER_ID);
      userRow.isTwoFactorAuthenticationEnabled = true;
      userRow.twoFactorAuthenticationChallengeHash = digest;
      userRow.twoFactorAuthenticationChallengeExpiresAt = new Date(NOW_MS + 60_000).toISOString();
      return iamParseTwoFactorChallenge(challenge)!.verifier;
    };

    it('accepts the current code with the live verifier and consumes the challenge', async () => {
      const result = await build().signIn(USER_ID, live(), { code: currentCode() });

      expect(result).toEqual({ outcome: 'accepted', accountId: 'acc-1' });
      expect(written[0]).toMatchObject({
        twoFactorAuthenticationChallengeHash: null,
        twoFactorAuthenticationLastUsedStep: STEP,
      });
    });

    it('refuses another verifier as an invalid challenge without counting', async () => {
      live();

      const result = await build().signIn(USER_ID, 'not-it', { code: currentCode() });

      expect(result).toEqual({ outcome: 'invalid-challenge' }); // no accountId leaks on a refusal
      expect(written[0]).toBeNull();
    });

    // NOW_MS is 2005-03-18T01:58:29Z. The driver returns timestamptz columns as strings like these.
    it.each([
      ['a future expiry', '2005-03-18 01:59:29.5+00', 'accepted'],
      ['a past expiry', '2005-03-18 01:58:00+00', 'invalid-challenge'],
    ])(
      'reads the challenge expiry in the database string format: %s',
      async (_label, expiry, outcome) => {
        const verifier = live();
        userRow.twoFactorAuthenticationChallengeExpiresAt = expiry;

        const result = await build().signIn(USER_ID, verifier, { code: currentCode() });

        expect(result.outcome).toBe(outcome);
      },
    );

    it('answers invalid-challenge when the user row does not exist', async () => {
      repository.withLockedTwoFactorState.mockResolvedValue(null);

      await expect(build().signIn(USER_ID, 'v', { code: '123456' })).resolves.toEqual({
        outcome: 'invalid-challenge',
      });
    });
  });

  describe('startEnrollmentWithChallenge', () => {
    const liveEnrollChallenge = (): string => {
      const { challenge, digest } = iamCreateTwoFactorChallenge(USER_ID);
      userRow.twoFactorAuthenticationChallengeHash = digest;
      userRow.twoFactorAuthenticationChallengeExpiresAt = new Date(NOW_MS + 60_000).toISOString();
      return iamParseTwoFactorChallenge(challenge)!.verifier;
    };

    it('stores the encrypted pending secret and returns it with the URI for the account username', async () => {
      const result = await build().startEnrollmentWithChallenge(USER_ID, liveEnrollChallenge());

      expect(result.status).toBe('started');
      if (result.status !== 'started') return;
      const stored = written[0]!.twoFactorAuthenticationSecret!;
      expect(Crypt.decryptWithAuroraPrivateKey(stored)).toBe(result.secret);
      expect(result.otpauthUri).toContain('otpauth://totp/Aurora:ana?');
    });

    it('refuses a totp challenge (2FA already active) and writes nothing', async () => {
      const verifier = liveEnrollChallenge();
      userRow.isTwoFactorAuthenticationEnabled = true;

      const result = await build().startEnrollmentWithChallenge(USER_ID, verifier);

      expect(result).toEqual({ status: 'invalid-challenge' });
      expect(written[0]).toBeNull();
    });
  });

  describe('confirmEnrollment', () => {
    it('activates, consumes the challenge and returns the recovery codes', async () => {
      const { challenge, digest } = iamCreateTwoFactorChallenge(USER_ID);
      userRow.twoFactorAuthenticationChallengeHash = digest;
      userRow.twoFactorAuthenticationChallengeExpiresAt = new Date(NOW_MS + 60_000).toISOString();

      const result = await build().confirmEnrollment(
        USER_ID,
        iamParseTwoFactorChallenge(challenge)!.verifier,
        currentCode(),
      );

      expect(result).toMatchObject({ outcome: 'accepted', accountId: 'acc-1' });
      expect((result as { recoveryCodes: string[] }).recoveryCodes).toHaveLength(10);
      expect(written[0]).toMatchObject({
        isTwoFactorAuthenticationEnabled: true,
        twoFactorAuthenticationChallengeHash: null,
      });
    });
  });

  describe('disable and regenerate', () => {
    beforeEach(() => {
      userRow.isTwoFactorAuthenticationEnabled = true;
      userRow.twoFactorAuthenticationRecoveryCodes = JSON.stringify([
        iamHashRecoveryCode('AAAA-BBBB-CCCC-DDDD'),
      ]);
    });

    it('disable accepts a recovery code and clears the state', async () => {
      const result = await build().disable(USER_ID, { recoveryCode: 'aaaa-bbbb-cccc-dddd' });

      expect(result).toEqual({ outcome: 'accepted' });
      expect(written[0]).toMatchObject({
        isTwoFactorAuthenticationEnabled: false,
        twoFactorAuthenticationSecret: null,
        twoFactorAuthenticationRecoveryCodes: null,
      });
    });

    it('regenerate replaces the set with ten new codes when given a TOTP code', async () => {
      const result = await build().regenerate(USER_ID, currentCode());

      if (result.outcome !== 'accepted') throw new Error('expected an accepted regeneration');
      expect(result.recoveryCodes).toHaveLength(10);
      expect(JSON.parse(written[0]!.twoFactorAuthenticationRecoveryCodes!)).toEqual(
        result.recoveryCodes.map(iamHashRecoveryCode),
      );
    });

    it('regenerate refuses a recovery code as an invalid code', async () => {
      const result = await build().regenerate(USER_ID, 'AAAA-BBBB-CCCC-DDDD');

      expect(result).toEqual({ outcome: 'invalid-code' });
    });
  });

  describe('requireOwner', () => {
    const SUMMARY = {
      userId: USER_ID,
      username: 'ana',
      accountType: 'USER',
      accountIsActive: true,
      isEnabled: false,
      hasPendingSecret: false,
      remainingRecoveryCodes: 0,
    };

    it('refuses with iam.error.twoFactorUnavailable while the capability is off, before reading anything', async () => {
      const error = await build()
        .requireOwner('acc-1')
        .catch((e: unknown) => e);

      expect(error).toBeInstanceOf(BadRequestException);
      expect((error as BadRequestException).getResponse()).toMatchObject({
        translation: 'iam.error.twoFactorUnavailable',
      });
      expect(repository.findTwoFactorSummaryByAccountId).not.toHaveBeenCalled();
    });

    it('refuses an account without user (a SERVICE account) with a 400', async () => {
      env.IAM_TWO_FACTOR_ENABLED = 'true';
      repository.findTwoFactorSummaryByAccountId.mockResolvedValue(null);

      await expect(build().requireOwner('acc-1')).rejects.toBeInstanceOf(BadRequestException);
    });

    it('returns the summary of the account user', async () => {
      env.IAM_TWO_FACTOR_ENABLED = 'true';
      repository.findTwoFactorSummaryByAccountId.mockResolvedValue(SUMMARY);

      await expect(build().requireOwner('acc-1')).resolves.toEqual(SUMMARY);
      expect(repository.findTwoFactorSummaryByAccountId).toHaveBeenCalledWith('acc-1');
    });
  });

  describe('profile operations on a user that no longer exists', () => {
    it('throw NotFound instead of reporting a challenge outcome they never use', async () => {
      repository.withLockedTwoFactorState.mockResolvedValue(null);

      await expect(build().activate(USER_ID, '123456')).rejects.toBeInstanceOf(NotFoundException);
      await expect(build().disable(USER_ID, { code: '123456' })).rejects.toBeInstanceOf(
        NotFoundException,
      );
      await expect(build().regenerate(USER_ID, '123456')).rejects.toBeInstanceOf(NotFoundException);
    });
  });

  describe('reset', () => {
    it('clears the user through the repository, whatever the capability switch says', async () => {
      await build().reset(USER_ID);

      expect(repository.resetTwoFactor).toHaveBeenCalledWith(USER_ID);
    });
  });
});
