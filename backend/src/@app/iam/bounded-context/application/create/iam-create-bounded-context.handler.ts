/**
 * @aurora-catalyst-generated
 * @source blueprint/iam/bounded-context.module.yaml
 */
import { IamBoundedContext, IamCreateBoundedContextInput } from '@api/graphql.js';
import { IamCreateBoundedContextService } from '@app/iam/bounded-context/application/create/iam-create-bounded-context.service.js';
import { IamFindBoundedContextByIdService } from '@app/iam/bounded-context/application/find/iam-find-bounded-context-by-id.service.js';
import { IamBoundedContextFieldSchema } from '@app/iam/bounded-context/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class IamCreateBoundedContextHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: IamCreateBoundedContextService,
    private readonly findByIdService: IamFindBoundedContextByIdService,
  ) {}

  @EmitEvent('iam.boundedContext.created')
  @ApplySchema({ schema: IamBoundedContextFieldSchema, operation: 'create' })
  async main(
    payload: IamCreateBoundedContextInput,
    handlerMeta?: HandlerMeta,
  ): Promise<IamBoundedContext> {
    await this.createService.main(payload, handlerMeta);

    return await this.findByIdService.main(payload.id, {}, handlerMeta);
  }
}
