/**
 * @aurora-generated
 * @source cliter/iam/tag.aurora.yaml
 */
import { IamTag } from '@api/graphql';
import { IamFindTagService } from '@app/iam/tag';
import { IamTagFieldSchema } from '@app/iam/tag/domain/iam-tag.field-schema';
import { Format, HandlerMeta } from '@aurora/services/type-handlers';
import { QueryStatement } from '@aurorajs.dev/core-common';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class IamFindTagHandler {
  constructor(private readonly findService: IamFindTagService) {}

  @Format(IamTagFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    meta?: HandlerMeta,
  ): Promise<IamTag> {
    const tag = await this.findService.main(queryStatement, constraint, meta);

    if (!tag) {
      throw new NotFoundException(`IamTag not found`);
    }

    return tag;
  }
}
