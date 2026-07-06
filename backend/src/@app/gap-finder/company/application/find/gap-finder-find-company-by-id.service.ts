/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/company.aurora.yaml
 */
import { GapFinderCompany } from '@api/graphql';
import { GapFinderDrizzleCompanyRepository } from '@app/gap-finder/company';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class GapFinderFindCompanyByIdService {
  constructor(private readonly repository: GapFinderDrizzleCompanyRepository) {}

  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<GapFinderCompany> {
    return await this.repository.findById(id, {
      constraint,
      handlerMeta,
    });
  }
}
