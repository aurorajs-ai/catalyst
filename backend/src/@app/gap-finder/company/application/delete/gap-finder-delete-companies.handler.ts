/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/company.aurora.yaml
 */
import { GapFinderCompany } from '@api/graphql';
import {
  GapFinderDeleteCompaniesService,
  GapFinderGetCompaniesService,
} from '@app/gap-finder/company';
import { GapFinderCompanyFieldSchema } from '@app/gap-finder/company/domain';
import { EmitEvent, Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class GapFinderDeleteCompaniesHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly deleteService: GapFinderDeleteCompaniesService,
    private readonly getService: GapFinderGetCompaniesService,
  ) {}

  @EmitEvent('gapFinder.company.deleted')
  @Format(GapFinderCompanyFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<GapFinderCompany[]> {
    const companies = await this.getService.main(queryStatement, constraint, handlerMeta);

    await this.deleteService.main(queryStatement, constraint, handlerMeta);

    return companies;
  }
}
