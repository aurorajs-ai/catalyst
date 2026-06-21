/**
 * @aurora-catalyst-generated
 * @source cliter/iam/tag.aurora.yaml
 */
import { IamSequelizeTagRepository } from '@app/iam/tag';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class IamDeleteTagByIdService {
  constructor(private readonly repository: IamSequelizeTagRepository) {}

  async main(id: string, constraint?: QueryStatement, handlerMeta?: HandlerMeta): Promise<void> {
    const tag = await this.repository.findById(id, {
      constraint,
      handlerMeta,
    });

    await this.repository.deleteById(tag.id, {
      deleteOptions: handlerMeta?.repositoryOptions,
      handlerMeta,
    });
  }
}
