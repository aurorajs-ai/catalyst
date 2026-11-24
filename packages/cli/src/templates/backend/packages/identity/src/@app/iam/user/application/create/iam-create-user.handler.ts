/**
 * @aurora-catalyst-generated
 * @source blueprint/iam/user.module.yaml
 */
import { IamCreateUserInput, IamUser } from '@api/graphql.js';
import { IamCreateUserService } from '@app/iam/user/application/create/iam-create-user.service.js';
import { IamFindUserByIdService } from '@app/iam/user/application/find/iam-find-user-by-id.service.js';
import { IamUserFieldSchema } from '@app/iam/user/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class IamCreateUserHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: IamCreateUserService,
    private readonly findByIdService: IamFindUserByIdService,
  ) {}

  @EmitEvent('iam.user.created')
  @ApplySchema({ schema: IamUserFieldSchema, operation: 'create' })
  async main(payload: IamCreateUserInput, handlerMeta?: HandlerMeta): Promise<IamUser> {
    await this.createService.main(payload, handlerMeta);

    return await this.findByIdService.main(payload.id, {}, handlerMeta);
  }
}
