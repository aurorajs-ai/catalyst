/**
 * @aurora-catalyst-generated
 * @source cliter/iam/role.aurora.yaml
 */
import { IamUpdateRoleByIdInput } from '@api/graphql.js';
import { IamUpdateRoleByIdDto } from '@api/iam/role/index.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class IamInheritPermissionsRoleRoleHandler {
  // TODO: inject services needed for this operation
  constructor() {}

  async main(
    payload: IamUpdateRoleByIdInput | IamUpdateRoleByIdDto,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<boolean> {
    // TODO: implement business logic
    return true;
  }
}
