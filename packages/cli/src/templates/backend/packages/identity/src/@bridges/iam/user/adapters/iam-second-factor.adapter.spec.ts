import { IamTwoFactorService } from '@app/iam/user/index.js';
import type { Mock } from 'vitest';
import { IamSecondFactorAdapter } from './iam-second-factor.adapter.js';

const USER_ID = '3f2b8c1e-5d4a-4f6b-9a7c-1e2d3c4b5a69';
const CHALLENGE = `${USER_ID}.${'v'.repeat(43)}`;
const VERIFIER = 'v'.repeat(43);

type Summary = { userId: string; isEnabled: boolean; accountType: string };

describe('IamSecondFactorAdapter', () => {
  let service: {
    isAvailable: Mock;
    isPolicyRequired: Mock;
    findSummaryByAccountId: Mock;
    issueChallenge: Mock;
    signIn: Mock;
    startEnrollmentWithChallenge: Mock;
    confirmEnrollment: Mock;
  };
  let adapter: IamSecondFactorAdapter;

  const summary = (over: Partial<Summary> = {}): Summary => ({
    userId: USER_ID,
    isEnabled: false,
    accountType: 'USER',
    ...over,
  });

  beforeEach(() => {
    service = {
      isAvailable: vi.fn().mockReturnValue(true),
      isPolicyRequired: vi.fn().mockResolvedValue(false),
      findSummaryByAccountId: vi.fn().mockResolvedValue(summary()),
      issueChallenge: vi.fn().mockResolvedValue(CHALLENGE),
      signIn: vi.fn(),
      startEnrollmentWithChallenge: vi.fn(),
      confirmEnrollment: vi.fn(),
    };
    adapter = new IamSecondFactorAdapter(service as unknown as IamTwoFactorService);
  });

  describe('begin', () => {
    it('answers none and reads nothing while the capability is off, even for a user with 2FA', async () => {
      service.isAvailable.mockReturnValue(false);
      service.findSummaryByAccountId.mockResolvedValue(summary({ isEnabled: true }));
      service.isPolicyRequired.mockResolvedValue(true);

      await expect(adapter.begin('acc-1')).resolves.toEqual({ step: 'none' });
      expect(service.issueChallenge).not.toHaveBeenCalled();
    });

    it('answers totp with a challenge for a user whose 2FA is active', async () => {
      service.findSummaryByAccountId.mockResolvedValue(summary({ isEnabled: true }));

      await expect(adapter.begin('acc-1')).resolves.toEqual({ step: 'totp', challenge: CHALLENGE });
      expect(service.findSummaryByAccountId).toHaveBeenCalledWith('acc-1');
      expect(service.issueChallenge).toHaveBeenCalledWith(USER_ID);
    });

    it('asks for no policy lookup when 2FA is active: the answer does not depend on it', async () => {
      service.findSummaryByAccountId.mockResolvedValue(summary({ isEnabled: true }));

      await adapter.begin('acc-1');

      expect(service.isPolicyRequired).not.toHaveBeenCalled();
    });

    it('answers enroll with a challenge for a USER without 2FA under the forced policy', async () => {
      service.isPolicyRequired.mockResolvedValue(true);

      await expect(adapter.begin('acc-1')).resolves.toEqual({
        step: 'enroll',
        challenge: CHALLENGE,
      });
    });

    it('answers none for a user without 2FA when the policy is off', async () => {
      await expect(adapter.begin('acc-1')).resolves.toEqual({ step: 'none' });
      expect(service.issueChallenge).not.toHaveBeenCalled();
    });

    it('answers none for a non-USER account under the forced policy', async () => {
      service.isPolicyRequired.mockResolvedValue(true);
      service.findSummaryByAccountId.mockResolvedValue(summary({ accountType: 'SERVICE' }));

      await expect(adapter.begin('acc-1')).resolves.toEqual({ step: 'none' });
    });

    it('answers none for an account without user', async () => {
      service.findSummaryByAccountId.mockResolvedValue(null);

      await expect(adapter.begin('acc-1')).resolves.toEqual({ step: 'none' });
    });
  });

  describe('verify', () => {
    it('hands the user id and the verifier of the challenge, with the proof, to the service', async () => {
      service.signIn.mockResolvedValue({ outcome: 'accepted', accountId: 'acc-1' });

      await adapter.verify(CHALLENGE, { code: '123456' });

      expect(service.signIn).toHaveBeenCalledWith(USER_ID, VERIFIER, { code: '123456' });
    });

    it('answers accepted with the account id to sign in', async () => {
      service.signIn.mockResolvedValue({ outcome: 'accepted', accountId: 'acc-1' });

      await expect(adapter.verify(CHALLENGE, { recoveryCode: 'AAAA' })).resolves.toEqual({
        status: 'accepted',
        accountId: 'acc-1',
      });
    });

    it.each([
      ['invalid-code', 'invalid-code'],
      ['locked', 'locked'],
      ['invalid-challenge', 'invalid-challenge'],
      ['not-enrolled', 'invalid-challenge'],
    ])('maps the service outcome %s to %s', async (outcome, status) => {
      service.signIn.mockResolvedValue({ outcome });

      await expect(adapter.verify(CHALLENGE, { code: '000000' })).resolves.toEqual({ status });
    });

    it('answers invalid-challenge for a malformed challenge without calling the service', async () => {
      await expect(adapter.verify('not-a-challenge', { code: '123456' })).resolves.toEqual({
        status: 'invalid-challenge',
      });
      expect(service.signIn).not.toHaveBeenCalled();
    });
  });

  describe('startEnrollment', () => {
    it('returns the URI and the secret of a started enrollment', async () => {
      service.startEnrollmentWithChallenge.mockResolvedValue({
        status: 'started',
        otpauthUri: 'otpauth://x',
        secret: 'S',
      });

      await expect(adapter.startEnrollment(CHALLENGE)).resolves.toEqual({
        status: 'started',
        otpauthUri: 'otpauth://x',
        secret: 'S',
      });
      expect(service.startEnrollmentWithChallenge).toHaveBeenCalledWith(USER_ID, VERIFIER);
    });

    it('refuses a challenge the service rejects (a totp challenge cannot enrol)', async () => {
      service.startEnrollmentWithChallenge.mockResolvedValue({ status: 'invalid-challenge' });

      await expect(adapter.startEnrollment(CHALLENGE)).resolves.toEqual({
        status: 'invalid-challenge',
      });
    });

    it('refuses a malformed challenge without calling the service', async () => {
      await expect(adapter.startEnrollment('nope')).resolves.toEqual({
        status: 'invalid-challenge',
      });
      expect(service.startEnrollmentWithChallenge).not.toHaveBeenCalled();
    });
  });

  describe('confirmEnrollment', () => {
    it('returns the account and the ten recovery codes once', async () => {
      const recoveryCodes = Array.from({ length: 10 }, (_, i) => `CODE-${i}`);
      service.confirmEnrollment.mockResolvedValue({
        outcome: 'accepted',
        accountId: 'acc-1',
        recoveryCodes,
      });

      await expect(adapter.confirmEnrollment(CHALLENGE, '123456')).resolves.toEqual({
        status: 'accepted',
        accountId: 'acc-1',
        recoveryCodes,
      });
      expect(service.confirmEnrollment).toHaveBeenCalledWith(USER_ID, VERIFIER, '123456');
    });

    it.each([
      ['invalid-code', 'invalid-code'],
      ['locked', 'locked'],
      ['invalid-challenge', 'invalid-challenge'],
      ['not-enrolled', 'invalid-challenge'],
    ])('maps the service outcome %s to %s, with no recovery codes', async (outcome, status) => {
      service.confirmEnrollment.mockResolvedValue({ outcome });

      await expect(adapter.confirmEnrollment(CHALLENGE, '000000')).resolves.toEqual({ status });
    });

    it('refuses a malformed challenge without calling the service', async () => {
      await expect(adapter.confirmEnrollment('nope', '123456')).resolves.toEqual({
        status: 'invalid-challenge',
      });
      expect(service.confirmEnrollment).not.toHaveBeenCalled();
    });
  });
});
