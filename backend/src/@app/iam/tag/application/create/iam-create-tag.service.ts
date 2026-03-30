/**
 * @aurora-generated
 * @source cliter/iam/tag.aurora.yaml
 */
import { IamSequelizeTagRepository } from '@app/iam/tag';
import { CQMetadata } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class IamCreateTagService {
  constructor(private readonly repository: IamSequelizeTagRepository) {}

  async main(payload: any, cQMetadata?: CQMetadata): Promise<void> {
    await this.repository.create(payload, {
      createOptions: cQMetadata?.repositoryOptions,
    });
  }
}
