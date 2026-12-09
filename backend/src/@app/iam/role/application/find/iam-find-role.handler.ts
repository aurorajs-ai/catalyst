/**
 * @aurora-catalyst-generated
 * @source blueprint/iam/role.module.yaml
 */
import { IamRole } from '@api/graphql.js';
import { IamFindRoleService } from '@app/iam/role/application/find/iam-find-role.service.js';
import { IamRoleFieldSchema } from '@app/iam/role/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class IamFindRoleHandler {
  constructor(private readonly findService: IamFindRoleService) {}

  @Format(IamRoleFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<IamRole> {
    const role = await this.findService.main(queryStatement, constraint, handlerMeta);

    if (!role) {
      throw new NotFoundException(`IamRole not found`);
    }

    return role;
  }
}
