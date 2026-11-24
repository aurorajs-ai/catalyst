/**
 * @aurora-catalyst-generated
 * @source blueprint/common/lang.module.yaml
 */
import { CommonLang } from '@api/graphql.js';
import { CommonGetLangsService } from '@app/common/lang/application/get/common-get-langs.service.js';
import { CommonLangFieldSchema } from '@app/common/lang/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class CommonGetLangsHandler {
  constructor(private readonly getService: CommonGetLangsService) {}

  @Format(CommonLangFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<CommonLang[]> {
    return await this.getService.main(queryStatement, constraint, handlerMeta);
  }
}
