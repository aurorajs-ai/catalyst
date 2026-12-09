/**
 * @aurora-catalyst-generated
 * @source blueprint/iam/bounded-context.module.yaml
 */
import { IamBoundedContext } from '@api/graphql.js';
import { IamFindBoundedContextService } from '@app/iam/bounded-context/application/find/iam-find-bounded-context.service.js';
import { IamBoundedContextFieldSchema } from '@app/iam/bounded-context/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class IamFindBoundedContextHandler {
  constructor(private readonly findService: IamFindBoundedContextService) {}

  @Format(IamBoundedContextFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<IamBoundedContext> {
    const boundedContext = await this.findService.main(queryStatement, constraint, handlerMeta);

    if (!boundedContext) {
      throw new NotFoundException(`IamBoundedContext not found`);
    }

    return boundedContext;
  }
}
