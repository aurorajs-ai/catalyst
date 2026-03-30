/**
 * @aurora-generated
 * @source cliter/iam/tag.aurora.yaml
 */
import { IamSequelizeTagRepository } from '@app/iam/tag';
import { CQMetadata } from '@aurorajs.dev/core-back';
import { QueryStatement } from '@aurorajs.dev/core-common';
import { Injectable } from '@nestjs/common';

@Injectable()
export class IamDeleteTagByIdService {
  constructor(private readonly repository: IamSequelizeTagRepository) {}

  async main(id: string, constraint?: QueryStatement, cQMetadata?: CQMetadata): Promise<void> {
    const tag = await this.repository.findById(id, {
      constraint,
      cQMetadata,
    });

    await this.repository.deleteById(tag.id, {
      deleteOptions: cQMetadata?.repositoryOptions,
      cQMetadata,
    });
  }
}
