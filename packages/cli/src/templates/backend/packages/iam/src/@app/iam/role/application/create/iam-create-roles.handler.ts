/**
 * @aurora-catalyst-generated
 * @source cliter/iam/role.aurora.yaml
 */
import { IamCreateRoleInput } from '@api/graphql.js';
import { IamCreateRolesService } from '@app/iam/role/application/create/iam-create-roles.service.js';
import { IamRoleFieldSchema } from '@app/iam/role/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class IamCreateRolesHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: IamCreateRolesService,
  ) {}

  @EmitEvent('iam.role.created', { returnInputPayload: true })
  @ApplySchema({ schema: IamRoleFieldSchema, operation: 'create' })
  async main(payload: IamCreateRoleInput[], handlerMeta?: HandlerMeta): Promise<boolean> {
    await this.createService.main(payload, handlerMeta);

    return true;
  }
}
