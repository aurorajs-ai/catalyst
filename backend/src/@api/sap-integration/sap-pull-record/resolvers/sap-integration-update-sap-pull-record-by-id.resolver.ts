/**
 * @aurora-catalyst-generated
 * @source blueprint/sap-integration/sap-pull-record.module.yaml
 */
import {
  SapIntegrationSapPullRecord,
  SapIntegrationUpdateSapPullRecordByIdInput,
} from '@api/graphql.js';
import { SapIntegrationUpdateSapPullRecordByIdHandler } from '@app/sap-integration/sap-pull-record/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('sapIntegration.sapPullRecord.update')
export class SapIntegrationUpdateSapPullRecordByIdResolver {
  constructor(private readonly handler: SapIntegrationUpdateSapPullRecordByIdHandler) {}

  @Mutation('sapIntegrationUpdateSapPullRecordById')
  async main(
    @Args('payload') payload: SapIntegrationUpdateSapPullRecordByIdInput,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<SapIntegrationSapPullRecord> {
    return await this.handler.main(payload, constraint, {
      timezone,
    });
  }
}
