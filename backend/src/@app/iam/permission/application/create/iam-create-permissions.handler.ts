/**
 * @aurora-catalyst-generated
 * @source blueprint/iam/permission.module.yaml
 */
import { IamCreatePermissionInput } from '@api/graphql.js';
import { IamCreatePermissionsService } from '@app/iam/permission/application/create/iam-create-permissions.service.js';
import { IamPermissionFieldSchema } from '@app/iam/permission/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class IamCreatePermissionsHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: IamCreatePermissionsService,
  ) {}

  @EmitEvent('iam.permission.created', { returnInputPayload: true })
  @ApplySchema({ schema: IamPermissionFieldSchema, operation: 'create' })
  async main(payload: IamCreatePermissionInput[], handlerMeta?: HandlerMeta): Promise<boolean> {
    await this.createService.main(payload, handlerMeta);

    return true;
  }
}
