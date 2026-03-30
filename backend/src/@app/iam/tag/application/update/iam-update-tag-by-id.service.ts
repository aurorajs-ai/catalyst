/**
 * @aurora-generated
 * @source cliter/iam/tag.aurora.yaml
 */
import { IamSequelizeTagRepository } from '@app/iam/tag';
import { CQMetadata } from '@aurorajs.dev/core-back';
import { QueryStatement } from '@aurorajs.dev/core-common';
import { Injectable } from '@nestjs/common';

@Injectable()
export class IamUpdateTagByIdService {
  constructor(private readonly repository: IamSequelizeTagRepository) {}

  async main(payload: any, constraint?: QueryStatement, cQMetadata?: CQMetadata): Promise<void> {
    // update by id
    await this.repository.updateById(payload, {
      constraint,
      cQMetadata,
      updateByIdOptions: cQMetadata?.repositoryOptions,
    });
  }
}
