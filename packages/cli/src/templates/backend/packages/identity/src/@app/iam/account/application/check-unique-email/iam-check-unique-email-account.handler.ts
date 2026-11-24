/**
 * @aurora-catalyst-generated
 * @source blueprint/iam/account.module.yaml
 */
import { IamGetAccountsService } from '@app/iam/account/application/get/iam-get-accounts.service.js';
import { HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class IamCheckUniqueEmailAccountHandler {
  constructor(private readonly getService: IamGetAccountsService) {}

  async main(
    email: string,
    avoidEmails: string[] = [],
    handlerMeta?: HandlerMeta,
  ): Promise<boolean> {
    const normalized = email.toLowerCase();
    const avoid = new Set(avoidEmails.map((value) => value.toLowerCase()));
    // Aurora Query DSL leaf form is REQUIRED — a bare `{ email: normalized }` shorthand
    // (Sequelize-style) is rejected by QueryDslValidator's default-deny whitelist
    // (F3 Drizzle cutover).
    const matches = await this.getService.main(
      { where: { email: { eq: normalized } } },
      undefined,
      handlerMeta,
    );
    return matches.every((account) => avoid.has((account.email ?? '').toLowerCase()));
  }
}
