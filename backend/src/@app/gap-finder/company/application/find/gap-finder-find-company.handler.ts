/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/company.aurora.yaml
 */
import { GapFinderCompany } from '@api/graphql';
import { GapFinderFindCompanyService } from '@app/gap-finder/company';
import { GapFinderCompanyFieldSchema } from '@app/gap-finder/company/domain';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class GapFinderFindCompanyHandler {
  constructor(private readonly findService: GapFinderFindCompanyService) {}

  @Format(GapFinderCompanyFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<GapFinderCompany> {
    const company = await this.findService.main(queryStatement, constraint, handlerMeta);

    if (!company) {
      throw new NotFoundException(`GapFinderCompany not found`);
    }

    return company;
  }
}
