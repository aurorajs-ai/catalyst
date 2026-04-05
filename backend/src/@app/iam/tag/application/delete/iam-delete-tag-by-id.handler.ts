/**
 * @aurora-generated
 * @source cliter/iam/tag.aurora.yaml
 */
import { IamTag } from '@api/graphql';
import { IamDeleteTagByIdService, IamFindTagByIdService } from '@app/iam/tag';
import { IamTagFieldSchema } from '@app/iam/tag/domain/iam-tag.field-schema';
import { Format, HandlerMeta } from '@aurora/services/type-handlers';
import { QueryStatement } from '@aurorajs.dev/core-common';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class IamDeleteTagByIdHandler {
  constructor(
    private readonly deleteByIdService: IamDeleteTagByIdService,
    private readonly findByIdService: IamFindTagByIdService,
  ) {}

  @Format(IamTagFieldSchema)
  async main(id: string, constraint?: QueryStatement, meta?: HandlerMeta): Promise<IamTag> {
    const tag = await this.findByIdService.main(id, constraint, meta);

    if (!tag) {
      throw new NotFoundException(`IamTag with id: ${id}, not found`);
    }

    await this.deleteByIdService.main(id, constraint, meta);

    return tag;
  }
}
