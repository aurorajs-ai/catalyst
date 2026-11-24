/**
 * @aurora-catalyst-generated
 * @source blueprint/iam/permission.module.yaml
 */
import { IamPermission } from '@api/graphql.js';
import { IamFindPermissionByIdService } from '@app/iam/permission/application/find/iam-find-permission-by-id.service.js';
import { IamPermissionFieldSchema } from '@app/iam/permission/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class IamFindPermissionByIdHandler {
  constructor(private readonly findByIdService: IamFindPermissionByIdService) {}

  @Format(IamPermissionFieldSchema)
  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<IamPermission> {
    const permission = await this.findByIdService.main(id, constraint, handlerMeta);

    if (!permission) {
      throw new NotFoundException(`IamPermission with id: ${id}, not found`);
    }

    return permission;
  }
}
