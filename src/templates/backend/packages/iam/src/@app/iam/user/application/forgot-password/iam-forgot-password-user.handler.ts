/**
 * @aurora-catalyst-generated
 * @source cliter/iam/user.aurora.yaml
 */
import { IamUpdateUserByIdInput } from '@api/graphql';
import { IamUpdateUserByIdDto } from '@api/iam/user';
import { HandlerMeta } from '@aurorajs.dev/core-back';
import { QueryStatement } from '@aurorajs.dev/core-common';
import { Injectable } from '@nestjs/common';

@Injectable()
export class IamForgotPasswordUserHandler {
  constructor() {
    // TODO: inject services needed for this operation
  }

  async main(
    payload: IamUpdateUserByIdInput | IamUpdateUserByIdDto,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<boolean> {
    // TODO: implement business logic
    return true;
  }
}
