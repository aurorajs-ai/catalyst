/**
 * @aurora-catalyst-generated
 * @source cliter/common/lang.aurora.yaml
 */
import { CommonCreateLangInput } from '@api/graphql';
import { CommonDrizzleLangRepository } from '@app/common/lang/infrastructure/drizzle/common-drizzle-lang.repository';
import { HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class CommonCreateLangsService {
  constructor(private readonly repository: CommonDrizzleLangRepository) {}

  async main(payload: CommonCreateLangInput[], handlerMeta?: HandlerMeta): Promise<void> {
    await this.repository.insert(payload, {
      insertOptions: handlerMeta?.repositoryOptions,
    });
  }
}
