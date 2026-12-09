/**
 * @aurora-catalyst-generated
 * @source blueprint/common/lang.module.yaml
 */
import { CommonLang } from '@api/graphql.js';
import { CommonFindLangByIdService } from '@app/common/lang/application/find/common-find-lang-by-id.service.js';
import { CommonLangFieldSchema } from '@app/common/lang/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class CommonFindLangByIdHandler {
  constructor(private readonly findByIdService: CommonFindLangByIdService) {}

  @Format(CommonLangFieldSchema)
  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<CommonLang> {
    const lang = await this.findByIdService.main(id, constraint, handlerMeta);

    if (!lang) {
      throw new NotFoundException(`CommonLang with id: ${id}, not found`);
    }

    return lang;
  }
}
