/**
 * @aurora-catalyst-generated
 * @source blueprint/iam/role.module.yaml
 */
import { IamRole } from '@api/graphql.js';
import { IamGetRolesService } from '@app/iam/role/application/get/iam-get-roles.service.js';
import { IamRoleFieldSchema } from '@app/iam/role/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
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
