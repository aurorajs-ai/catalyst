/**
 * @aurora-generated
 * @source cliter/iam/tag.aurora.yaml
 */
import { IamTag } from '@api/graphql';
import { IamSequelizeTagRepository } from '@app/iam/tag';
import { CQMetadata } from '@aurorajs.dev/core-back';
import { QueryStatement } from '@aurorajs.dev/core-common';
import { Injectable } from '@nestjs/common';

@Injectable()
export class IamFindTagByIdService {
  constructor(private readonly repository: IamSequelizeTagRepository) {}

  async main(id: string, constraint?: QueryStatement, cQMetadata?: CQMetadata): Promise<IamTag> {
    return await this.repository.findById(id, {
      constraint,
      cQMetadata,
    });
  }
}
