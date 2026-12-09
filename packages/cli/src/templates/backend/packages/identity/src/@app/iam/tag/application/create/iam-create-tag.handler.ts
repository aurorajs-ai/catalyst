/**
 * @aurora-catalyst-generated
 * @source blueprint/iam/tag.module.yaml
 */
import { IamCreateTagInput, IamTag } from '@api/graphql.js';
import { IamCreateTagService } from '@app/iam/tag/application/create/iam-create-tag.service.js';
import { IamFindTagByIdService } from '@app/iam/tag/application/find/iam-find-tag-by-id.service.js';
import { IamTagFieldSchema } from '@app/iam/tag/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class IamCreateTagHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: IamCreateTagService,
    private readonly findByIdService: IamFindTagByIdService,
  ) {}

  @EmitEvent('iam.tag.created')
  @ApplySchema({ schema: IamTagFieldSchema, operation: 'create' })
  async main(payload: IamCreateTagInput, handlerMeta?: HandlerMeta): Promise<IamTag> {
    await this.createService.main(payload, handlerMeta);

    return await this.findByIdService.main(payload.id, {}, handlerMeta);
  }
}
