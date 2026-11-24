/**
 * @aurora-catalyst-generated
 * @source blueprint/iam/account.module.yaml
 */
import { IamGetAccountsService } from '@app/iam/account/application/get/iam-get-accounts.service.js';
import { HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class IamCheckUniqueUsernameAccountHandler {
  constructor(private readonly getService: IamGetAccountsService) {}

  async main(
    username: string,
    avoidUsernames: string[] = [],
    handlerMeta?: HandlerMeta,
  ): Promise<boolean> {
    const normalized = username.toLowerCase();
    const avoid = new Set(avoidUsernames.map((value) => value.toLowerCase()));
    // Aurora Query DSL leaf form is REQUIRED — a bare `{ username: normalized }` shorthand
    // (Sequelize-style) is rejected by QueryDslValidator's default-deny whitelist
    // (F3 Drizzle cutover).
    const matches = await this.getService.main(
      { where: { username: { eq: normalized } } },
      undefined,
      handlerMeta,
    );
    return matches.every((account) => avoid.has((account.username ?? '').toLowerCase()));
  }
}
