/**
 * @aurora-catalyst-generated
 * @source blueprint/iam/user.module.yaml
 */
import { iamHashPasswordResetToken } from '@app/iam/shared/index.js';
import { IamUserFieldSchema } from '@app/iam/user/domain/index.js';
import { IamDrizzleUserRepository } from '@app/iam/user/infrastructure/drizzle/iam-drizzle-user.repository.js';
import { Sanitize, unsafeAllowMaskedPropertyQuery } from '@aurorajs.dev/core-back';
import {
  IAM_ACCOUNT_SESSION_REVOKER,
  IIamAccountSessionRevoker,
} from '@bridges/iam/account-session/index.js';
import { BadRequestException, Inject, Injectable } from '@nestjs/common';

export interface IamResetPasswordPayload {
  token: string;
  password: string;
}

// The one trusted lookup of IamUser by `rememberToken` (BR-IAM-USER-016). A literal at the call
// site on purpose: the contract test audits it and the reviewed allowlist pins it.
const REMEMBER_TOKEN_LOOKUP_EXEMPTION = unsafeAllowMaskedPropertyQuery({
  aggregate: 'IamUser',
  properties: ['rememberToken'],
  reason:
    'Password reset looks the user up by the SHA-256 digest of a single-use token the caller proves it holds; the digest is never returned',
});

@Injectable()
export class IamResetPasswordUserHandler {
  constructor(
    private readonly repository: IamDrizzleUserRepository,
    @Inject(IAM_ACCOUNT_SESSION_REVOKER)
    private readonly sessionRevoker: IIamAccountSessionRevoker,
  ) {}

  /**
   * `@Sanitize` runs before `main`: it validates the password (same rules as the self-service
   * change) and bcrypt-hashes it, so a short password is refused BEFORE the token is consumed and
   * the link stays usable. It skips absent keys, hence the explicit checks below. `@ApplySchema`
   * is not used: its `@Format` half has nothing to format on a boolean.
   *
   * @rule BR-IAM-USER-016 — the token lookup is a nominated exemption of the masked-property guard.
   * @rule BR-IAM-ACCOUNT-016 — a new password ends every session of the account, revoked
   * synchronously after the write; a failed revocation fails the request, password already stored.
   */
  @Sanitize({ schema: IamUserFieldSchema, operation: 'update' })
  async main(payload: IamResetPasswordPayload): Promise<boolean> {
    const { token, password } = payload;

    if (
      typeof token !== 'string' ||
      token === '' ||
      typeof password !== 'string' ||
      password === ''
    ) {
      throw new BadRequestException({
        statusCode: 400,
        message: 'token and password must be non-empty strings',
      });
    }

    const user = await this.repository.consumePasswordResetToken(
      iamHashPasswordResetToken(token),
      password,
      REMEMBER_TOKEN_LOOKUP_EXEMPTION,
    );

    // Unknown, used, expired and superseded are indistinguishable here, and must stay so.
    if (!user) {
      throw new BadRequestException({
        statusCode: 400,
        message: 'The password reset link is invalid or has expired',
        translation: 'iam.error.invalidPasswordResetToken',
      });
    }

    await this.sessionRevoker.revokeAllForAccounts([user.accountId]);

    return true;
  }
}
