/**
 * @aurora-catalyst-generated
 * @source cliter/common/lang.aurora.yaml
 */
import { Pagination } from '@api/graphql';
import { CommonPaginateLangsService } from '@app/common/lang/application/paginate/common-paginate-langs.service';
import { CommonLangFieldSchema } from '@app/common/lang/domain';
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
