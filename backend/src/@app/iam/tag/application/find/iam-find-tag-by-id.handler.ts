/**
 * @aurora-catalyst-generated
 * @source blueprint/iam/tag.module.yaml
 */
import { IamTag } from '@api/graphql.js';
import { IamFindTagByIdService } from '@app/iam/tag/application/find/iam-find-tag-by-id.service.js';
import { IamTagFieldSchema } from '@app/iam/tag/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class IamFindTagByIdHandler {
  constructor(private readonly findByIdService: IamFindTagByIdService) {}

  @Format(IamTagFieldSchema)
  async main(id: string, constraint?: QueryStatement, handlerMeta?: HandlerMeta): Promise<IamTag> {
    const tag = await this.findByIdService.main(id, constraint, handlerMeta);

    if (!tag) {
      throw new NotFoundException(`IamTag with id: ${id}, not found`);
    }

    return tag;
  }
}
