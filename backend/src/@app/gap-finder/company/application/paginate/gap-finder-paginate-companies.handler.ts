/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/company.aurora.yaml
 */
import { Pagination } from '@api/graphql';
import { GapFinderPaginateCompaniesService } from '@app/gap-finder/company';
import { GapFinderCompanyFieldSchema } from '@app/gap-finder/company/domain';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class GapFinderPaginateCompaniesHandler {
  constructor(private readonly paginateService: GapFinderPaginateCompaniesService) {}

  @Format(GapFinderCompanyFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<Pagination> {
    return await this.paginateService.main(queryStatement, constraint, handlerMeta);
  }
}
