/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/company.aurora.yaml
 */
import { GapFinderCompany } from '@api/graphql';
import {
  GapFinderDeleteCompanyByIdService,
  GapFinderFindCompanyByIdService,
} from '@app/gap-finder/company';
import { GapFinderCompanyFieldSchema } from '@app/gap-finder/company/domain';
import { EmitEvent, Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class GapFinderDeleteCompanyByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly deleteByIdService: GapFinderDeleteCompanyByIdService,
    private readonly findByIdService: GapFinderFindCompanyByIdService,
  ) {}

  @EmitEvent('gapFinder.company.deleted')
  @Format(GapFinderCompanyFieldSchema)
  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<GapFinderCompany> {
    const company = await this.findByIdService.main(id, constraint, handlerMeta);

    if (!company) {
      throw new NotFoundException(`GapFinderCompany with id: ${id}, not found`);
    }

    await this.deleteByIdService.main(id, constraint, handlerMeta);

    return company;
  }
}
