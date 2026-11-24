/**
 * @aurora-catalyst-generated
 * @source blueprint/sap-integration/sap-pull-record.module.yaml
 */
import {
  SapIntegrationSapPullRecord,
  SapIntegrationUpdateSapPullRecordsInput,
} from '@api/graphql.js';
import { SapIntegrationUpdateSapPullRecordsHandler } from '@app/sap-integration/sap-pull-record/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('sapIntegration.sapPullRecord.update')
export class SapIntegrationUpdateSapPullRecordsResolver {
  constructor(private readonly handler: SapIntegrationUpdateSapPullRecordsHandler) {}

  @Mutation('sapIntegrationUpdateSapPullRecords')
  async main(
    @Args('payload') payload: SapIntegrationUpdateSapPullRecordsInput,
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<SapIntegrationSapPullRecord[]> {
    return await this.handler.main(payload, queryStatement, constraint, {
      timezone,
    });
  }
}
