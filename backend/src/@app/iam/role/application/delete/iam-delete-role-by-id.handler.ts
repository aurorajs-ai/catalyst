/**
 * @aurora-catalyst-generated
 * @source blueprint/iam/role.module.yaml
 */
import { IamRole } from '@api/graphql.js';
import { IamDeleteRoleByIdService } from '@app/iam/role/application/delete/iam-delete-role-by-id.service.js';
import { IamFindRoleByIdService } from '@app/iam/role/application/find/iam-find-role-by-id.service.js';
import { IamRoleFieldSchema } from '@app/iam/role/domain/index.js';
import { EmitEvent, Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class IamDeleteRoleByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly deleteByIdService: IamDeleteRoleByIdService,
    private readonly findByIdService: IamFindRoleByIdService,
  ) {}

  @EmitEvent('iam.role.deleted')
  @Format(IamRoleFieldSchema)
  async main(id: string, constraint?: QueryStatement, handlerMeta?: HandlerMeta): Promise<IamRole> {
    const role = await this.findByIdService.main(id, constraint, handlerMeta);

    if (!role) {
      throw new NotFoundException(`IamRole with id: ${id}, not found`);
    }

    await this.deleteByIdService.main(id, constraint, handlerMeta);

    return role;
  }
}
