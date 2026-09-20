/**
 * @aurora-catalyst-generated
 * @source cliter/iam/account.aurora.yaml
 */
import { IamUpdateAccountByIdInput } from '@api/graphql.js';
import { IamUpdateAccountByIdDto } from '@api/iam/account/index.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class IamUpdateMeAccountHandler {
  // TODO: inject services needed for this operation
  constructor() {}

  async main(
    payload: IamUpdateAccountByIdInput | IamUpdateAccountByIdDto,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<boolean> {
    // TODO: implement business logic
    return true;
  }
}
