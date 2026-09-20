/**
 * @aurora-catalyst-generated
 * @source cliter/iam/permission.aurora.yaml
 */
import { IamPermission, IamUpdatePermissionsInput } from '@api/graphql.js';
import { IamGetPermissionsService } from '@app/iam/permission/application/get/iam-get-permissions.service.js';
import { IamUpdatePermissionsService } from '@app/iam/permission/application/update/iam-update-permissions.service.js';
import { IamPermissionFieldSchema } from '@app/iam/permission/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class IamUpdatePermissionsHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateService: IamUpdatePermissionsService,
    private readonly getService: IamGetPermissionsService,
  ) {}

  @EmitEvent('iam.permission.updated')
  @ApplySchema({ schema: IamPermissionFieldSchema, operation: 'update' })
  async main(
    payload: IamUpdatePermissionsInput,
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<IamPermission[]> {
    await this.updateService.main(payload, queryStatement, constraint, handlerMeta);

    return await this.getService.main(queryStatement, constraint, handlerMeta);
  }
}
