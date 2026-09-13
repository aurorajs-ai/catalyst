/**
 * @aurora-catalyst-generated
 * @source cliter/common/lang.aurora.yaml
 */
import { CommonLang } from '@api/graphql';
import { CommonGetLangsService } from '@app/common/lang/application/get/common-get-langs.service';
import { CommonLangFieldSchema } from '@app/common/lang/domain';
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
