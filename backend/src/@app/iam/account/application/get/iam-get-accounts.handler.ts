/**
 * @aurora-catalyst-generated
 * @source blueprint/iam/account.module.yaml
 */
import { IamAccount } from '@api/graphql.js';
import { IamGetAccountsService } from '@app/iam/account/application/get/iam-get-accounts.service.js';
import { IamAccountFieldSchema } from '@app/iam/account/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class IamGetAccountsHandler {
  constructor(private readonly getService: IamGetAccountsService) {}

  @Format(IamAccountFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<IamAccount[]> {
    return await this.getService.main(queryStatement, constraint, handlerMeta);
  }
}
