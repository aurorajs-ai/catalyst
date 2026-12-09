/**
 * @aurora-catalyst-generated
 * @source blueprint/iam/user.module.yaml
 */
import { IamCreateUserInput } from '@api/graphql.js';
import { IamCreateUsersService } from '@app/iam/user/application/create/iam-create-users.service.js';
import { IamUserFieldSchema } from '@app/iam/user/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class IamCreateUsersHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: IamCreateUsersService,
  ) {}

  @EmitEvent('iam.user.created', { returnInputPayload: true })
  @ApplySchema({ schema: IamUserFieldSchema, operation: 'create' })
  async main(payload: IamCreateUserInput[], handlerMeta?: HandlerMeta): Promise<boolean> {
    await this.createService.main(payload, handlerMeta);

    return true;
  }
}
