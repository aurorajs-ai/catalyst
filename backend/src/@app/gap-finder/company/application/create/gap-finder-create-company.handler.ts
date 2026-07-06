/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/company.aurora.yaml
 */
import { GapFinderCompany, GapFinderCreateCompanyInput } from '@api/graphql';
import {
  GapFinderCreateCompanyService,
  GapFinderFindCompanyByIdService,
} from '@app/gap-finder/company';
import { GapFinderCompanyFieldSchema } from '@app/gap-finder/company/domain';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class GapFinderCreateCompanyHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: GapFinderCreateCompanyService,
    private readonly findByIdService: GapFinderFindCompanyByIdService,
  ) {}

  @EmitEvent('gapFinder.company.created')
  @ApplySchema(GapFinderCompanyFieldSchema)
  async main(
    payload: GapFinderCreateCompanyInput,
    handlerMeta?: HandlerMeta,
  ): Promise<GapFinderCompany> {
    await this.createService.main(payload, handlerMeta);

    return await this.findByIdService.main(payload.id, {}, handlerMeta);
  }
}
