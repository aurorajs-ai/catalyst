/**
 * @aurora-catalyst-generated
 * @source blueprint/iam/bounded-context.module.yaml
 */
import { IamBoundedContext } from '@api/graphql.js';
import { IamFindBoundedContextByIdService } from '@app/iam/bounded-context/application/find/iam-find-bounded-context-by-id.service.js';
import { IamBoundedContextFieldSchema } from '@app/iam/bounded-context/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class IamFindBoundedContextByIdHandler {
  constructor(private readonly findByIdService: IamFindBoundedContextByIdService) {}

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

    return boundedContext;
  }
}
