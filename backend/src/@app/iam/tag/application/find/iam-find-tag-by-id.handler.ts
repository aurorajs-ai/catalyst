/**
 * @aurora-generated
 * @source cliter/iam/tag.aurora.yaml
 */
import { IamTag } from '@api/graphql';
import { IamFindTagByIdService } from '@app/iam/tag';
import { QueryStatement } from '@aurorajs.dev/core-common';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class IamFindTagByIdHandler {
  constructor(private readonly findByIdService: IamFindTagByIdService) {}

  async main(id: string, constraint?: QueryStatement, timezone?: string): Promise<IamTag> {
    const tag = await this.findByIdService.main(id, constraint, {
      timezone,
    });

    if (!tag) {
      throw new NotFoundException(`IamTag with id: ${id}, not found`);
    }

    return tag;
  }
}
