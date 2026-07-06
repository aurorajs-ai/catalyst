/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/company.aurora.yaml
 */
import { GapFinderCompany } from '@api/graphql';
import { GapFinderGetCompaniesService } from '@app/gap-finder/company';
import { GapFinderCompanyFieldSchema } from '@app/gap-finder/company/domain';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class GapFinderGetCompaniesHandler {
  constructor(private readonly getService: GapFinderGetCompaniesService) {}

  @Format(GapFinderCompanyFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<GapFinderCompany[]> {
    return await this.getService.main(queryStatement, constraint, handlerMeta);
  }
}
