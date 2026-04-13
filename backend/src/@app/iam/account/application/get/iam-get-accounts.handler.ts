/**
 * @aurora-catalyst-generated
 * @source cliter/iam/account.aurora.yaml
 */
import { IamAccount } from '@api/graphql';
import { IamGetAccountsService } from '@app/iam/account';
import { IamAccountFieldSchema } from '@app/iam/account/domain';
import { Format, HandlerMeta } from '@aurorajs.dev/core-back';
import { QueryStatement } from '@aurorajs.dev/core-common';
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
