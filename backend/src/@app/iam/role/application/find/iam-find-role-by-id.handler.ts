/**
 * @aurora-catalyst-generated
 * @source blueprint/iam/role.module.yaml
 */
import { IamRole } from '@api/graphql.js';
import { IamFindRoleByIdService } from '@app/iam/role/application/find/iam-find-role-by-id.service.js';
import { IamRoleFieldSchema } from '@app/iam/role/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class IamFindRoleByIdHandler {
  constructor(private readonly findByIdService: IamFindRoleByIdService) {}

  @Format(IamRoleFieldSchema)
  async main(id: string, constraint?: QueryStatement, handlerMeta?: HandlerMeta): Promise<IamRole> {
    const role = await this.findByIdService.main(id, constraint, handlerMeta);

    if (!role) {
      throw new NotFoundException(`IamRole with id: ${id}, not found`);
    }

    return role;
  }
}
