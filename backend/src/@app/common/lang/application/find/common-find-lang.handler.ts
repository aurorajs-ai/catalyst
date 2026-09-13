/**
 * @aurora-catalyst-generated
 * @source cliter/common/lang.aurora.yaml
 */
import { CommonLang } from '@api/graphql';
import { CommonFindLangService } from '@app/common/lang/application/find/common-find-lang.service';
import { CommonLangFieldSchema } from '@app/common/lang/domain';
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
