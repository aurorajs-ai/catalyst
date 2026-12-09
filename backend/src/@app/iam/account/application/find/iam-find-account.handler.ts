/**
 * @aurora-catalyst-generated
 * @source blueprint/iam/account.module.yaml
 */
import { IamAccount } from '@api/graphql.js';
import { IamFindAccountService } from '@app/iam/account/application/find/iam-find-account.service.js';
import { IamAccountFieldSchema } from '@app/iam/account/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class IamFindAccountHandler {
  constructor(private readonly findService: IamFindAccountService) {}

  @Format(IamAccountFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<IamAccount> {
    const account = await this.findService.main(queryStatement, constraint, handlerMeta);

    if (!account) {
      throw new NotFoundException(`IamAccount not found`);
    }

    return account;
  }
}
