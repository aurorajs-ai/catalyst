/**
 * @aurora-catalyst-generated
 * @source blueprint/iam/tag.module.yaml
 */
import { IamTag } from '@api/graphql.js';
import { IamDrizzleTagRepository } from '@app/iam/tag/infrastructure/drizzle/iam-drizzle-tag.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class IamFindTagByIdService {
  constructor(private readonly repository: IamDrizzleTagRepository) {}

  async main(id: string, constraint?: QueryStatement, handlerMeta?: HandlerMeta): Promise<IamTag> {
    const tag = await this.repository.findById(id, {
      constraint,
      handlerMeta,
    });

    return tag;
  }
}
