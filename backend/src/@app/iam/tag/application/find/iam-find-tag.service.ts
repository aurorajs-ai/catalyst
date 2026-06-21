/**
 * @aurora-catalyst-generated
 * @source cliter/iam/tag.aurora.yaml
 */
import { IamTag } from '@api/graphql';
import { IamSequelizeTagRepository } from '@app/iam/tag';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class IamFindTagService {
  constructor(private readonly repository: IamSequelizeTagRepository) {}

  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<IamTag> {
    return await this.repository.find({
      queryStatement,
      constraint,
      handlerMeta,
    });
  }
}
