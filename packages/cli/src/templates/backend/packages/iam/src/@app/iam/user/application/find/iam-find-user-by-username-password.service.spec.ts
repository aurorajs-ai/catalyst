// Verification contract (design D6): exactly one asynchronous `bcrypt.compare` on EVERY path
// (unknown, inactive, locked, wrong, right), against a dummy hash of the stored cost whenever the
// outcome is already decided. Every attempt on an unlocked user is RESERVED atomically in the
// database BEFORE the comparison (so concurrent guesses cannot all see an unlocked account);
// success clears the counter, a failed reservation means locked.
// Lookup is the Aurora Query DSL: `where.account.username` filters the PARENT (user) by the child
// (account) via EXISTS, `relations.account: true` loads the child so `user.account.isActive` is
// readable — two separate DSL blocks by design (D3a).
import { IamDrizzleUserRepository } from '@app/iam/user/index.js';
import { ConfigService } from '@nestjs/config';
import { Test, TestingModule } from '@nestjs/testing';
import * as bcrypt from 'bcrypt';
import type { Mock } from 'vitest';
import {
  DUMMY_HASH,
  IamFindUserByUsernamePasswordService,
} from './iam-find-user-by-username-password.service.js';

// Spies that keep the real implementation: the assertions are about WHICH call was made and with
// which hash, while the verdict still comes from the real bcrypt.
vi.mock('bcrypt', async (importOriginal) => {
  const actual = await importOriginal<typeof import('bcrypt')>();
  return { ...actual, compare: vi.fn(actual.compare), compareSync: vi.fn(actual.compareSync) };
});

const KNOWN_USERNAME = 'carlos';
const KNOWN_PASSWORD = 'hunter2';
const HASHED_PASSWORD = bcrypt.hashSync(KNOWN_PASSWORD, 10);
const FUTURE = (): string => new Date(Date.now() + 60_000).toISOString();
const PAST = (): string => new Date(Date.now() - 60_000).toISOString();

const buildUser = (
  overrides: {
    password?: string | null;
    isActive?: boolean;
    failedLoginAttempts?: number;
    lockedUntil?: string | null;
  } = {},
) => ({
  id: 'u1',
  accountId: 'a1',
  password: overrides.password === undefined ? HASHED_PASSWORD : overrides.password,
  failedLoginAttempts: overrides.failedLoginAttempts ?? 0,
  lockedUntil: overrides.lockedUntil ?? null,
  account: {
    id: 'a1',
    username: KNOWN_USERNAME,
    isActive: overrides.isActive ?? true,
  },
});

describe('IamFindUserByUsernamePasswordService', () => {
  let service: IamFindUserByUsernamePasswordService;
  let repository: { find: Mock; reserveLoginAttempt: Mock; resetFailedLogins: Mock };
  const compare = bcrypt.compare as unknown as Mock;
  const compareSync = bcrypt.compareSync as unknown as Mock;

  const buildService = async (env: Record<string, string | number> = {}): Promise<void> => {
    repository = {
      find: vi.fn(),
      reserveLoginAttempt: vi.fn().mockResolvedValue(true),
      resetFailedLogins: vi.fn().mockResolvedValue(undefined),
    };
    const config = {
      get: vi.fn((key: string, fallback?: unknown) =>
        env[key] !== undefined ? env[key] : fallback,
      ),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        IamFindUserByUsernamePasswordService,
        { provide: IamDrizzleUserRepository, useValue: repository },
        { provide: ConfigService, useValue: config },
      ],
    }).compile();

    service = module.get(IamFindUserByUsernamePasswordService);
  };

  beforeEach(async () => {
    compare.mockClear();
    compareSync.mockClear();
    await buildService();
  });

  describe('verdict', () => {
    it('returns the user when username matches, account is active, and password verifies', async () => {
      const user = buildUser();
      repository.find.mockResolvedValue(user);

      const result = await service.main(KNOWN_USERNAME, KNOWN_PASSWORD);

      expect(result).toBe(user);
      expect(repository.find).toHaveBeenCalledWith({
        queryStatement: {
          where: { account: { username: { eq: KNOWN_USERNAME } } },
          relations: { account: true },
        },
      });
    });

    it('returns null when no user matches the username (user-not-found case)', async () => {
      repository.find.mockResolvedValue(null);

      await expect(service.main('does-not-exist', KNOWN_PASSWORD)).resolves.toBeNull();
    });

    it('returns null when the account is inactive', async () => {
      repository.find.mockResolvedValue(buildUser({ isActive: false }));

      await expect(service.main(KNOWN_USERNAME, KNOWN_PASSWORD)).resolves.toBeNull();
    });

    it('returns null when the password does NOT match', async () => {
      repository.find.mockResolvedValue(buildUser());

      await expect(service.main(KNOWN_USERNAME, 'wrong-password')).resolves.toBeNull();
    });

    it.each([
      ['empty', ''],
      ['null', null],
    ])('returns null when the stored password is %s (a never-set hash)', async (_label, stored) => {
      repository.find.mockResolvedValue(buildUser({ password: stored }));

      await expect(service.main(KNOWN_USERNAME, KNOWN_PASSWORD)).resolves.toBeNull();
    });
  });

  describe('timing: one asynchronous bcrypt.compare on every path', () => {
    it('the dummy hash has the cost factor of stored hashes', () => {
      expect(bcrypt.getRounds(DUMMY_HASH)).toBe(bcrypt.getRounds(HASHED_PASSWORD));
    });

    it('unknown user: compares against the dummy hash', async () => {
      repository.find.mockResolvedValue(null);

      await service.main('does-not-exist', KNOWN_PASSWORD);

      expect(compare).toHaveBeenCalledTimes(1);
      expect(compare).toHaveBeenCalledWith(KNOWN_PASSWORD, DUMMY_HASH);
    });

    it('inactive account: compares against the dummy hash, even with the right password', async () => {
      repository.find.mockResolvedValue(buildUser({ isActive: false }));

      await service.main(KNOWN_USERNAME, KNOWN_PASSWORD);

      expect(compare).toHaveBeenCalledTimes(1);
      expect(compare).toHaveBeenCalledWith(KNOWN_PASSWORD, DUMMY_HASH);
    });

    it('locked account: compares against the dummy hash, even with the right password', async () => {
      repository.find.mockResolvedValue(buildUser({ lockedUntil: FUTURE() }));

      await service.main(KNOWN_USERNAME, KNOWN_PASSWORD);

      expect(compare).toHaveBeenCalledTimes(1);
      expect(compare).toHaveBeenCalledWith(KNOWN_PASSWORD, DUMMY_HASH);
    });

    it('active unlocked account with a wrong password: compares against the stored hash', async () => {
      repository.find.mockResolvedValue(buildUser());

      await service.main(KNOWN_USERNAME, 'wrong-password');

      expect(compare).toHaveBeenCalledTimes(1);
      expect(compare).toHaveBeenCalledWith('wrong-password', HASHED_PASSWORD);
    });

    it('active unlocked account with the right password: compares against the stored hash', async () => {
      repository.find.mockResolvedValue(buildUser());

      await service.main(KNOWN_USERNAME, KNOWN_PASSWORD);

      expect(compare).toHaveBeenCalledTimes(1);
      expect(compare).toHaveBeenCalledWith(KNOWN_PASSWORD, HASHED_PASSWORD);
    });

    it.each([
      ['unknown user', null],
      ['inactive account', buildUser({ isActive: false })],
      ['locked account', buildUser({ lockedUntil: FUTURE() })],
      ['wrong password', buildUser()],
      ['right password', buildUser()],
    ])('never uses the blocking compareSync (%s)', async (label, user) => {
      repository.find.mockResolvedValue(user);

      await service.main(KNOWN_USERNAME, label === 'right password' ? KNOWN_PASSWORD : 'nope');

      expect(compareSync).not.toHaveBeenCalled();
    });

    it('does not return before the comparison settles (unknown user)', async () => {
      repository.find.mockResolvedValue(null);
      let settle: (value: boolean) => void = () => undefined;
      compare.mockImplementationOnce(() => new Promise<boolean>((resolve) => (settle = resolve)));
      let returned = false;

      const pending = service.main('does-not-exist', KNOWN_PASSWORD).then((result) => {
        returned = true;
        return result;
      });
      await new Promise((resolve) => setImmediate(resolve));

      expect(returned).toBe(false);

      settle(false);
      await expect(pending).resolves.toBeNull();
    });
  });

  describe('lockout (design D6)', () => {
    it('reserves the attempt with the env limits BEFORE comparing the password', async () => {
      await buildService({ OAUTH_LOGIN_MAX_ATTEMPTS: 3, OAUTH_LOGIN_LOCK_SECONDS: 60 });
      repository.find.mockResolvedValue(buildUser());

      await service.main(KNOWN_USERNAME, 'wrong-password');

      expect(repository.reserveLoginAttempt).toHaveBeenCalledTimes(1);
      expect(repository.reserveLoginAttempt).toHaveBeenCalledWith('u1', 3, 60);
      expect(repository.reserveLoginAttempt.mock.invocationCallOrder[0]).toBeLessThan(
        compare.mock.invocationCallOrder[0],
      );
    });

    it('uses 5 attempts and 900 seconds by default', async () => {
      repository.find.mockResolvedValue(buildUser());

      await service.main(KNOWN_USERNAME, 'wrong-password');

      expect(repository.reserveLoginAttempt).toHaveBeenCalledWith('u1', 5, 900);
    });

    it('reserves nothing for an unknown user or an inactive account', async () => {
      repository.find.mockResolvedValue(null);
      await service.main('does-not-exist', 'x');
      repository.find.mockResolvedValue(buildUser({ isActive: false }));
      await service.main(KNOWN_USERNAME, 'x');

      expect(repository.reserveLoginAttempt).not.toHaveBeenCalled();
    });

    it('reservation refused (concurrent failures locked it): null with the RIGHT password, dummy hash compared', async () => {
      // The earlier read still says "unlocked": only the atomic reservation knows better.
      repository.find.mockResolvedValue(buildUser());
      repository.reserveLoginAttempt.mockResolvedValue(false);

      await expect(service.main(KNOWN_USERNAME, KNOWN_PASSWORD)).resolves.toBeNull();

      expect(compare).toHaveBeenCalledTimes(1);
      expect(compare).toHaveBeenCalledWith(KNOWN_PASSWORD, DUMMY_HASH);
      expect(repository.resetFailedLogins).not.toHaveBeenCalled();
    });

    it('locked by the read + correct password: null, no reservation, nothing reset', async () => {
      repository.find.mockResolvedValue(
        buildUser({ lockedUntil: FUTURE(), failedLoginAttempts: 2 }),
      );

      await expect(service.main(KNOWN_USERNAME, KNOWN_PASSWORD)).resolves.toBeNull();

      expect(repository.reserveLoginAttempt).not.toHaveBeenCalled();
      expect(repository.resetFailedLogins).not.toHaveBeenCalled();
    });

    it('wrong password after a granted reservation: null and the counter is left as reserved', async () => {
      repository.find.mockResolvedValue(buildUser());

      await expect(service.main(KNOWN_USERNAME, 'wrong-password')).resolves.toBeNull();

      expect(repository.resetFailedLogins).not.toHaveBeenCalled();
    });

    it('success resets the counter the reservation incremented', async () => {
      const user = buildUser({ failedLoginAttempts: 3 });
      repository.find.mockResolvedValue(user);

      await expect(service.main(KNOWN_USERNAME, KNOWN_PASSWORD)).resolves.toBe(user);

      expect(repository.resetFailedLogins).toHaveBeenCalledWith('u1');
    });

    it('success after the lock expired resets it (the account unlocks on its own)', async () => {
      const user = buildUser({ lockedUntil: PAST() });
      repository.find.mockResolvedValue(user);

      await expect(service.main(KNOWN_USERNAME, KNOWN_PASSWORD)).resolves.toBe(user);

      expect(repository.reserveLoginAttempt).toHaveBeenCalledTimes(1);
      expect(repository.resetFailedLogins).toHaveBeenCalledWith('u1');
    });

    it('success with clean read counters still resets: the reservation incremented the row', async () => {
      repository.find.mockResolvedValue(buildUser());

      await service.main(KNOWN_USERNAME, KNOWN_PASSWORD);

      expect(repository.resetFailedLogins).toHaveBeenCalledWith('u1');
    });
  });
});
