/**
 * @aurora-catalyst-generated
 * @source cliter/iam/user.aurora.yaml
 */
import { IamUpdateUsersInput, IamUser } from '@api/graphql.js';
import { IamGetUsersService } from '@app/iam/user/application/get/iam-get-users.service.js';
import { IamUpdateUsersService } from '@app/iam/user/application/update/iam-update-users.service.js';
import { IamUserFieldSchema } from '@app/iam/user/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class IamUpdateUsersHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateService: IamUpdateUsersService,
    private readonly getService: IamGetUsersService,
  ) {}

  @EmitEvent('iam.user.updated')
  @ApplySchema({ schema: IamUserFieldSchema, operation: 'update' })
  async main(
    payload: IamUpdateUsersInput,
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<IamUser[]> {
    await this.updateService.main(payload, queryStatement, constraint, handlerMeta);

    return await this.getService.main(queryStatement, constraint, handlerMeta);
  }
}
