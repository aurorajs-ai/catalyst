/**
 * @aurora-generated
 * @source cliter/iam/tag.aurora.yaml
 */
import { IamTag } from '@api/graphql';
import { IamGetTagsService } from '@app/iam/tag';
import { IamTagFieldSchema } from '@app/iam/tag/domain/iam-tag.field-schema';
import { Format, HandlerMeta } from '@aurora/services/type-handlers';
import { QueryStatement } from '@aurorajs.dev/core-common';
import { Injectable } from '@nestjs/common';

@Injectable()
export class IamGetTagsHandler {
  constructor(private readonly getService: IamGetTagsService) {}

  @Format(IamTagFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    meta?: HandlerMeta,
  ): Promise<IamTag[]> {
    return await this.getService.main(queryStatement, constraint, meta);
  }
}
