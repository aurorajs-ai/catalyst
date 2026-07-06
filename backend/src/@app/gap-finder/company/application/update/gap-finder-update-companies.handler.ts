/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/company.aurora.yaml
 */
import { GapFinderCompany, GapFinderUpdateCompaniesInput } from '@api/graphql';
import {
  GapFinderGetCompaniesService,
  GapFinderUpdateCompaniesService,
} from '@app/gap-finder/company';
import { GapFinderCompanyFieldSchema } from '@app/gap-finder/company/domain';
import { ApplySchema, EmitEvent, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class GapFinderUpdateCompaniesHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateService: GapFinderUpdateCompaniesService,
    private readonly getService: GapFinderGetCompaniesService,
  ) {}

  @EmitEvent('gapFinder.company.updated')
  @ApplySchema(GapFinderCompanyFieldSchema)
  async main(
    payload: GapFinderUpdateCompaniesInput,
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<GapFinderCompany[]> {
    await this.updateService.main(payload, queryStatement, constraint, handlerMeta);

    return await this.getService.main(queryStatement, constraint, handlerMeta);
  }
}
