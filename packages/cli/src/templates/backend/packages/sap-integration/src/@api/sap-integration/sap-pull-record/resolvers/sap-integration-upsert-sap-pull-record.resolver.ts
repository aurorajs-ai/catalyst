/**
 * @aurora-catalyst-generated
 * @source blueprint/sap-integration/sap-pull-record.module.yaml
 */
import {
  SapIntegrationSapPullRecord,
  SapIntegrationUpdateSapPullRecordByIdInput,
} from '@api/graphql.js';
import { SapIntegrationUpsertSapPullRecordHandler } from '@app/sap-integration/sap-pull-record/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('sapIntegration.sapPullRecord.upsert')
export class SapIntegrationUpsertSapPullRecordResolver {
  constructor(private readonly handler: SapIntegrationUpsertSapPullRecordHandler) {}

  @Mutation('sapIntegrationUpsertSapPullRecord')
  async main(
    @Args('payload') payload: SapIntegrationUpdateSapPullRecordByIdInput,
    @Timezone() timezone?: string,
  ): Promise<SapIntegrationSapPullRecord> {
    return await this.handler.main(payload, {
      timezone,
    });
  }
}
