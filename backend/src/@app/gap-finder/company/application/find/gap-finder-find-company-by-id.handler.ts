/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/company.aurora.yaml
 */
import { GapFinderCompany } from '@api/graphql';
import { GapFinderFindCompanyByIdService } from '@app/gap-finder/company';
import { GapFinderCompanyFieldSchema } from '@app/gap-finder/company/domain';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class GapFinderFindCompanyByIdHandler {
  constructor(private readonly findByIdService: GapFinderFindCompanyByIdService) {}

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

    return company;
  }
}
