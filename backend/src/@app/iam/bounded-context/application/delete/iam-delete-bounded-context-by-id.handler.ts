/**
 * @aurora-catalyst-generated
 * @source cliter/iam/bounded-context.aurora.yaml
 */
import { IamBoundedContext } from '@api/graphql';
import {
  IamDeleteBoundedContextByIdService,
  IamFindBoundedContextByIdService,
} from '@app/iam/bounded-context';
import { IamBoundedContextFieldSchema } from '@app/iam/bounded-context/domain';
import { EmitEvent, Format, HandlerMeta } from '@aurorajs.dev/core-back';
import { QueryStatement } from '@aurorajs.dev/core-common';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class IamDeleteBoundedContextByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly deleteByIdService: IamDeleteBoundedContextByIdService,
    private readonly findByIdService: IamFindBoundedContextByIdService,
  ) {}

  @EmitEvent('iam.boundedContext.deleted')
  @Format(IamBoundedContextFieldSchema)
  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<IamBoundedContext> {
    const boundedContext = await this.findByIdService.main(id, constraint, handlerMeta);

    if (!boundedContext) {
      throw new NotFoundException(`IamBoundedContext with id: ${id}, not found`);
    }

    await this.deleteByIdService.main(id, constraint, handlerMeta);

    return boundedContext;
  }
}
