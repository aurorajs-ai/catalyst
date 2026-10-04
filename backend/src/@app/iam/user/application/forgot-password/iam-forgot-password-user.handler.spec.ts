import { IamDrizzleUserRepository } from '@app/iam/user/infrastructure/drizzle/iam-drizzle-user.repository.js';
import { BadRequestException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createHash, randomBytes } from 'node:crypto';
import type { Mock } from 'vitest';
import { IamForgotPasswordUserHandler } from './iam-forgot-password-user.handler.js';
import { IamSendPasswordResetEmailService } from './iam-send-password-reset-email.service.js';

vi.mock('node:crypto', async (importOriginal) => {
  const original = await importOriginal<typeof import('node:crypto')>();
  return { ...original, randomBytes: vi.fn(original.randomBytes) };
});

const ROW = { id: 'user-1', accountId: 'account-1', langId: 'lang-es' };
const sha256 = (value: string): string => createHash('sha256').update(value).digest('hex');

describe('IamForgotPasswordUserHandler', () => {
  let repository: { storePasswordResetToken: Mock };
  let emailService: { send: Mock };
  let config: { get: Mock };
  let handler: IamForgotPasswordUserHandler;

  beforeEach(() => {
    vi.mocked(randomBytes).mockClear();
    repository = { storePasswordResetToken: vi.fn().mockResolvedValue(ROW) };
    emailService = { send: vi.fn().mockResolvedValue(undefined) };
    config = { get: vi.fn() };
    handler = new IamForgotPasswordUserHandler(
      repository as unknown as IamDrizzleUserRepository,
      emailService as unknown as IamSendPasswordResetEmailService,
      config as unknown as ConfigService,
    );
  });

  describe('input check', () => {
    it.each([
      ['an empty email', { email: '' }],
      ['a blank email', { email: '   ' }],
      ['a missing email', {}],
      ['a non-string email', { email: 42 }],
    ])('refuses %s with a 400 and does no work', async (_label, payload) => {
      const error = await handler
        .main(payload as unknown as { email: string })
        .catch((e: unknown) => e);

      expect(error).toBeInstanceOf(BadRequestException);
      expect((error as BadRequestException).getStatus()).toBe(400);
      expect(randomBytes).not.toHaveBeenCalled();
      expect(repository.storePasswordResetToken).not.toHaveBeenCalled();
      expect(emailService.send).not.toHaveBeenCalled();
    });
  });

  describe('equal work and equal answer for known and unknown emails', () => {
    it.each([
      ['an existing active account', ROW],
      ['an unknown or inactive email', null],
    ])(
      'for %s: one token, one store call with its digest, and the answer is true',
      async (_l, row) => {
        repository.storePasswordResetToken.mockResolvedValue(row);

        await expect(handler.main({ email: 'ana@example.com' })).resolves.toBe(true);

        expect(randomBytes).toHaveBeenCalledTimes(1);
        expect(repository.storePasswordResetToken).toHaveBeenCalledTimes(1);
        const [email, digest, ttl] = repository.storePasswordResetToken.mock.calls[0];
        expect(email).toBe('ana@example.com');
        expect(digest).toMatch(/^[0-9a-f]{64}$/);
        expect(ttl).toBe(60);
      },
    );

    it('stores the digest of the very token it emails, never the token', async () => {
      await handler.main({ email: 'ana@example.com' });

      const [, digest] = repository.storePasswordResetToken.mock.calls[0];
      const { token } = emailService.send.mock.calls[0][0];
      expect(token).not.toBe(digest);
      expect(sha256(token)).toBe(digest);
      expect(token).toMatch(/^[A-Za-z0-9_-]{43}$/);
    });

    it('generates a different token on every request', async () => {
      await handler.main({ email: 'ana@example.com' });
      await handler.main({ email: 'ana@example.com' });

      const [first, second] = emailService.send.mock.calls.map(([input]) => input.token);
      expect(first).not.toBe(second);
    });
  });

  describe('email delivery', () => {
    it('sends only when a row came back, with that row and the request data', async () => {
      await handler.main({ email: 'ana@example.com' });

      expect(emailService.send).toHaveBeenCalledTimes(1);
      expect(emailService.send).toHaveBeenCalledWith({
        userId: 'user-1',
        accountId: 'account-1',
        langId: 'lang-es',
        email: 'ana@example.com',
        token: expect.any(String),
        ttlMinutes: 60,
      });
    });

    it('does not send when no row matched', async () => {
      repository.storePasswordResetToken.mockResolvedValue(null);

      await handler.main({ email: 'nobody@example.com' });

      expect(emailService.send).not.toHaveBeenCalled();
    });

    it('answers without waiting for the mail server', async () => {
      emailService.send.mockReturnValue(new Promise(() => undefined));

      await expect(handler.main({ email: 'ana@example.com' })).resolves.toBe(true);
    });
  });

  describe('token lifetime', () => {
    it('reads the TTL in minutes from IAM_PASSWORD_RESET_TOKEN_TTL_MINUTES', async () => {
      config.get.mockImplementation((key: string) =>
        key === 'IAM_PASSWORD_RESET_TOKEN_TTL_MINUTES' ? '15' : undefined,
      );

      await handler.main({ email: 'ana@example.com' });

      expect(repository.storePasswordResetToken.mock.calls[0][2]).toBe(15);
      expect(emailService.send.mock.calls[0][0].ttlMinutes).toBe(15);
    });
  });
});
