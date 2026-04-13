/**
 * @aurora-catalyst-generated
 * @source cliter/iam/role.aurora.yaml
 */
import { IamRole } from '@api/graphql';
import { IamGetRolesService } from '@app/iam/role';
import { IamRoleFieldSchema } from '@app/iam/role/domain';
import { Format, HandlerMeta } from '@aurorajs.dev/core-back';
import { QueryStatement } from '@aurorajs.dev/core-common';
import { Injectable } from '@nestjs/common';

@Injectable()
export class IamGetRolesHandler {
  constructor(private readonly getService: IamGetRolesService) {}

  @Format(IamRoleFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<IamRole[]> {
    return await this.getService.main(queryStatement, constraint, handlerMeta);
  }
}
