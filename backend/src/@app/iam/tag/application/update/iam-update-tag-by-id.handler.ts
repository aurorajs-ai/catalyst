/**
 * @aurora-generated
 * @source cliter/iam/tag.aurora.yaml
 */
import { IamTag, IamUpdateTagByIdInput } from '@api/graphql';
import { IamFindTagByIdService, IamUpdateTagByIdService } from '@app/iam/tag';
import { IamTagFieldSchema } from '@app/iam/tag/domain/iam-tag.field-schema';
import { ApplySchema, HandlerMeta } from '@aurora/services/type-handlers';
import { EmitEvent } from '@aurorajs.dev/core-back';
import { Obj, QueryStatement } from '@aurorajs.dev/core-common';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class IamUpdateTagByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateByIdService: IamUpdateTagByIdService,
    private readonly findByIdService: IamFindTagByIdService,
  ) {}

  @EmitEvent('iam.tag.updatedById')
  @ApplySchema(IamTagFieldSchema)
  async main(
    payload: IamUpdateTagByIdInput,
    constraint?: QueryStatement,
    meta?: HandlerMeta,
  ): Promise<IamTag> {
    const tag = await this.findByIdService.main(payload.id, constraint, meta);

    if (!tag) {
      throw new NotFoundException(`IamTag with id: ${payload.id}, not found`);
    }

    const dataToUpdate = Obj.diff(
      payload as unknown as Record<string, unknown>,
      tag as unknown as Record<string, unknown>,
    );

    await this.updateByIdService.main(
      {
        ...dataToUpdate,
        id: payload.id,
      },
      constraint,
      meta,
    );

    return await this.findByIdService.main(payload.id, constraint, meta);
  }
}
