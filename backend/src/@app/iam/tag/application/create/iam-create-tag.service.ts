/**
 * @aurora-catalyst-generated
 * @source blueprint/iam/tag.module.yaml
 */
import { IamCreateTagInput } from '@api/graphql.js';
import { IamDrizzleTagRepository } from '@app/iam/tag/infrastructure/drizzle/iam-drizzle-tag.repository.js';
import { HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class IamCreateTagService {
  constructor(private readonly repository: IamDrizzleTagRepository) {}

  async main(payload: IamCreateTagInput, handlerMeta?: HandlerMeta): Promise<void> {
    await this.repository.create(payload, {
      createOptions: handlerMeta?.repositoryOptions,
    });
  }
}
