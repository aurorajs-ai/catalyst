/**
 * @aurora-catalyst-generated
 * @source blueprint/common/lang.module.yaml
 */
import { Pagination } from '@api/graphql.js';
import { CommonPaginateLangsService } from '@app/common/lang/application/paginate/common-paginate-langs.service.js';
import { CommonLangFieldSchema } from '@app/common/lang/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class CommonPaginateLangsHandler {
  constructor(private readonly paginateService: CommonPaginateLangsService) {}

  @Format(CommonLangFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<Pagination> {
    return await this.paginateService.main(queryStatement, constraint, handlerMeta);
  }
}
