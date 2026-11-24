/**
 * @aurora-catalyst-generated
 * @source blueprint/iam/account.module.yaml
 */
import { IamAccount } from '@api/graphql.js';
import { IamFindAccountByIdService } from '@app/iam/account/application/find/iam-find-account-by-id.service.js';
import {
  IamFindUserByUsernamePasswordService,
  IamUpdateUserByIdHandler,
} from '@app/iam/user/index.js';
import { HandlerMeta } from '@aurorajs.dev/core-back';
import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';

export interface IamChangePasswordMePayload {
  currentPassword: string;
  newPassword: string;
}

@Injectable()
export class IamChangePasswordMeAccountHandler {
  constructor(
    private readonly findAccountByIdService: IamFindAccountByIdService,
    private readonly findUserByUsernamePasswordService: IamFindUserByUsernamePasswordService,
    private readonly updateUserByIdHandler: IamUpdateUserByIdHandler,
  ) {}

  // No @ApplySchema here, on purpose: the payload is not aggregate-shaped, and the password must
  // be hashed exactly once — by the IamUpdateUserByIdHandler that this handler forwards it to.
  /**
   * @rule BR-IAM-ACCOUNT-016 — a new password ends every session of the account, the caller's own
   * included (revoked by IamUpdateUserByIdHandler).
   * @rule BR-IAM-USER-003 — the current-password check is a login attempt: a failure counts toward
   * the lock, and a locked account is refused exactly like a wrong password.
   */
  async main(
    payload: IamChangePasswordMePayload,
    currentAccount: IamAccount,
    handlerMeta?: HandlerMeta,
  ): Promise<boolean> {
    const { currentPassword, newPassword } = payload;

    // Refused before the verifier runs: it would spend a login attempt, and an empty new password
    // would be skipped by the user update (no write, no revocation) while this call reported true.
    if (!currentPassword || !newPassword) {
      throw new BadRequestException({
        statusCode: 400,
        message: 'currentPassword and newPassword must be non-empty strings',
      });
    }

    // The username comes from the stored account, never from the request.
    const account = await this.findAccountByIdService.main(
      currentAccount.id,
      undefined,
      handlerMeta,
    );

    if (!account) {
      throw new NotFoundException(`IamAccount with id: ${currentAccount.id}, not found`);
    }

    // Same body for a wrong password and a locked account: the verifier collapses both into null.
    const user = await this.findUserByUsernamePasswordService.main(
      account.username,
      currentPassword,
    );

    if (!user) {
      throw new BadRequestException({
        statusCode: 400,
        message: 'The current password is wrong',
        translation: 'iam.error.wrongCurrentPassword',
      });
    }

    // The only path that hashes (schema decorator) and revokes the sessions of the account.
    await this.updateUserByIdHandler.main(
      { id: user.id, password: newPassword },
      undefined,
      handlerMeta,
    );

    return true;
  }
}
