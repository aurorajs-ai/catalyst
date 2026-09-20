/**
 * @aurora-catalyst-generated
 * @source cliter/iam/role.aurora.yaml
 */
import { IamRole, IamUpdateRolesInput } from '@api/graphql.js';
import { IamGetRolesService } from '@app/iam/role/application/get/iam-get-roles.service.js';
import { IamUpdateRolesService } from '@app/iam/role/application/update/iam-update-roles.service.js';
import { IamRoleFieldSchema } from '@app/iam/role/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class IamUpdateRolesHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateService: IamUpdateRolesService,
    private readonly getService: IamGetRolesService,
  ) {}

  @EmitEvent('iam.role.updated')
  @ApplySchema({ schema: IamRoleFieldSchema, operation: 'update' })
  async main(
    payload: IamUpdateRolesInput,
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<IamRole[]> {
    await this.updateService.main(payload, queryStatement, constraint, handlerMeta);

    return await this.getService.main(queryStatement, constraint, handlerMeta);
  }
}
