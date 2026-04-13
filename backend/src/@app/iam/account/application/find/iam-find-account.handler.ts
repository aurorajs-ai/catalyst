/**
 * @aurora-catalyst-generated
 * @source cliter/iam/account.aurora.yaml
 */
import { IamAccount } from '@api/graphql';
import { IamFindAccountService } from '@app/iam/account';
import { IamAccountFieldSchema } from '@app/iam/account/domain';
import { Format, HandlerMeta } from '@aurorajs.dev/core-back';
import { QueryStatement } from '@aurorajs.dev/core-common';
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
