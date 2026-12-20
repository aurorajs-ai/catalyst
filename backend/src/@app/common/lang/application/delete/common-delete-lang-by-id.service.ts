/**
 * @aurora-catalyst-generated
 * @source blueprint/common/lang.module.yaml
 */
import { CommonDrizzleLangRepository } from '@app/common/lang/infrastructure/drizzle/common-drizzle-lang.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class CommonDeleteLangByIdService {
  constructor(private readonly repository: CommonDrizzleLangRepository) {}

  async main(id: string, constraint?: QueryStatement, handlerMeta?: HandlerMeta): Promise<void> {
    const lang = await this.repository.findById(id, {
      constraint,
      handlerMeta,
    });

    // The read enforces the caller's scope. The delete targets the REQUESTED key: the row read is
    // never trusted, because a client aggregation in the constraint can shape its values.
    if (!lang) throw new NotFoundException('CommonLang not found');

    await this.repository.deleteById(id, {
      deleteOptions: handlerMeta?.repositoryOptions,
      handlerMeta,
    });
  }
}
