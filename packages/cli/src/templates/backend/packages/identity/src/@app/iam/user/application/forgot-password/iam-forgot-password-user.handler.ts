/**
 * @aurora-catalyst-generated
 * @source blueprint/iam/user.module.yaml
 */
import { iamHashPasswordResetToken } from '@app/iam/shared/index.js';
import { IamDrizzleUserRepository } from '@app/iam/user/infrastructure/drizzle/iam-drizzle-user.repository.js';
import { BadRequestException, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { randomBytes } from 'node:crypto';
import { IamSendPasswordResetEmailService } from './iam-send-password-reset-email.service.js';

export interface IamForgotPasswordPayload {
  email: string;
}

const DEFAULT_TTL_MINUTES = 60;

@Injectable()
export class IamForgotPasswordUserHandler {
  constructor(
    private readonly repository: IamDrizzleUserRepository,
    private readonly sendPasswordResetEmailService: IamSendPasswordResetEmailService,
    private readonly configService: ConfigService,
  ) {}

  /**
   * Public endpoint: the answer and the synchronous work are identical for an existing account, an
   * inactive one and an unknown email — one token, one digest, one UPDATE — so neither the body nor
   * the timing reveals which emails exist. The email is not awaited for the same reason.
   *
   * @rule BR-IAM-USER-016 — the digest lands in `rememberToken`, written by the repository only.
   */
  async main({ email }: IamForgotPasswordPayload): Promise<boolean> {
    if (typeof email !== 'string' || email.trim() === '') {
      throw new BadRequestException({
        statusCode: 400,
        message: 'email must be a non-empty string',
      });
    }

    const ttlMinutes = Number(
      this.configService.get('IAM_PASSWORD_RESET_TOKEN_TTL_MINUTES') ?? DEFAULT_TTL_MINUTES,
    );
    const token = randomBytes(32).toString('base64url');

    const user = await this.repository.storePasswordResetToken(
      email,
      iamHashPasswordResetToken(token),
      ttlMinutes,
    );

    if (user) {
      // `send` never rejects (it logs its own failures), so the dropped promise cannot go unhandled.
      void this.sendPasswordResetEmailService.send({
        userId: user.id,
        accountId: user.accountId,
        langId: user.langId,
        email,
        token,
        ttlMinutes,
      });
    }

    return true;
  }
}
