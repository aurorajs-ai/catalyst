/**
 * @aurora-catalyst-generated
 * @source blueprint/common/lang.module.yaml
 */
import { CommonLang } from '@api/graphql.js';
import { CommonDrizzleLangRepository } from '@app/common/lang/infrastructure/drizzle/common-drizzle-lang.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class CommonFindLangByIdService {
  constructor(private readonly repository: CommonDrizzleLangRepository) {}

  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<CommonLang> {
    const lang = await this.repository.findById(id, {
      constraint,
      handlerMeta,
    });

    return lang;
  }
}
