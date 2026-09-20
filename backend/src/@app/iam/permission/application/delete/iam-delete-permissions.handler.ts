/**
 * @aurora-catalyst-generated
 * @source cliter/iam/permission.aurora.yaml
 */
import { IamPermission } from '@api/graphql.js';
import { IamDeletePermissionsService } from '@app/iam/permission/application/delete/iam-delete-permissions.service.js';
import { IamGetPermissionsService } from '@app/iam/permission/application/get/iam-get-permissions.service.js';
import { IamPermissionFieldSchema } from '@app/iam/permission/domain/index.js';
import { EmitEvent, Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class IamDeletePermissionsHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly deleteService: IamDeletePermissionsService,
    private readonly getService: IamGetPermissionsService,
  ) {}

  @EmitEvent('iam.permission.deleted')
  @Format(IamPermissionFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<IamPermission[]> {
    const permissions = await this.getService.main(queryStatement, constraint, handlerMeta);

    await this.deleteService.main(queryStatement, constraint, handlerMeta);

    return permissions;
  }
}
