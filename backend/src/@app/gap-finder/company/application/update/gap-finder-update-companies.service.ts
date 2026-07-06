/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/company.aurora.yaml
 */
import { GapFinderUpdateCompaniesInput } from '@api/graphql';
import { GapFinderDrizzleCompanyRepository } from '@app/gap-finder/company';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class GapFinderUpdateCompaniesService {
  constructor(private readonly repository: GapFinderDrizzleCompanyRepository) {}

  async main(
    payload: GapFinderUpdateCompaniesInput,
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    await this.repository.update(payload, {
      queryStatement,
      constraint,
      handlerMeta,
      updateOptions: handlerMeta?.repositoryOptions,
    });
  }
}
