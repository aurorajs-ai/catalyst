/**
 * @aurora-catalyst-generated
 * @source cliter/iam/tag.aurora.yaml
 */
import { IamTag } from '@api/graphql.js';
import { IamGetTagsService } from '@app/iam/tag/application/get/iam-get-tags.service.js';
import { IamTagFieldSchema } from '@app/iam/tag/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class IamGetTagsHandler {
  constructor(private readonly getService: IamGetTagsService) {}

  @Format(IamTagFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<IamTag[]> {
    return await this.getService.main(queryStatement, constraint, handlerMeta);
  }
}
