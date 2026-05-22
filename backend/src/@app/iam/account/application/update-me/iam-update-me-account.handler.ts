/**
 * @aurora-catalyst-generated
 * @source cliter/iam/account.aurora.yaml
 */
import { IamUpdateAccountByIdInput } from '@api/graphql';
import { IamUpdateAccountByIdDto } from '@api/iam/account';
import { HandlerMeta } from '@aurorajs.dev/core-back';
import { QueryStatement } from '@aurorajs.dev/core-common';
import { Injectable } from '@nestjs/common';

@Injectable()
export class IamUpdateMeAccountHandler {
  async main(
    payload: IamUpdateAccountByIdInput | IamUpdateAccountByIdDto,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<boolean> {
    return true;
  }
}
