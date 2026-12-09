/**
 * @aurora-catalyst-generated
 * @source blueprint/common/lang.module.yaml
 */
import { CommonLang } from '@api/graphql.js';
import { CommonFindLangService } from '@app/common/lang/application/find/common-find-lang.service.js';
import { CommonLangFieldSchema } from '@app/common/lang/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class CommonFindLangHandler {
  constructor(private readonly findService: CommonFindLangService) {}

  @Format(CommonLangFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<CommonLang> {
    const lang = await this.findService.main(queryStatement, constraint, handlerMeta);

    if (!lang) {
      throw new NotFoundException(`CommonLang not found`);
    }

    return lang;
  }
}
