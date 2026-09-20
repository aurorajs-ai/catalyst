/**
 * @aurora-catalyst-generated
 * @source cliter/iam/account.aurora.yaml
 */
import { IamDrizzleAccountRepository } from '@app/iam/account/infrastructure/drizzle/iam-drizzle-account.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class IamDeleteAccountsService {
  constructor(private readonly repository: IamDrizzleAccountRepository) {}

  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    const accounts = await this.repository.get({
      queryStatement,
      constraint,
      handlerMeta,
    });

    if (accounts.length === 0) return;

    await this.repository.delete({
      queryStatement,
      constraint,
      handlerMeta,
      deleteOptions: handlerMeta?.repositoryOptions,
    });
  }
}
