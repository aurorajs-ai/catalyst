/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/company.aurora.yaml
 */
import { GapFinderCreateCompanyInput } from '@api/graphql';
import { GapFinderDrizzleCompanyRepository } from '@app/gap-finder/company';
import { HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class GapFinderCreateCompaniesService {
  constructor(private readonly repository: GapFinderDrizzleCompanyRepository) {}

  async main(payload: GapFinderCreateCompanyInput[], handlerMeta?: HandlerMeta): Promise<void> {
    await this.repository.insert(payload, {
      insertOptions: handlerMeta?.repositoryOptions,
    });
  }
}
