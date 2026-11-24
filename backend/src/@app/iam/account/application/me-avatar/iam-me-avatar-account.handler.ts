/**
 * @aurora-catalyst-generated
 * @source blueprint/iam/account.module.yaml
 */
import { IamAccount } from '@api/graphql.js';
import { IamFindUserByIdService } from '@app/iam/user/index.js';
import { Injectable } from '@nestjs/common';

@Injectable()
export class IamMeAvatarAccountHandler {
  constructor(private readonly findUserByIdService: IamFindUserByIdService) {}

  /**
   * Returns the photo of the authenticated account's user, read from the database: the principal
   * never carries it, so the per-account principal cache stays lean. The user is selected only by
   * the principal's own `user.id`; nothing else in the request can name a row.
   */
  async main(currentAccount: IamAccount): Promise<string | null> {
    const userId = currentAccount.user?.id;
    if (!userId) return null;

    const user = await this.findUserByIdService.main(userId);

    return user?.avatar ?? null;
  }
}
