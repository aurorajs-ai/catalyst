/**
 * @aurora-catalyst-generated
 * @source blueprint/sap-integration/sap-pull-record.module.yaml
 */
import {
  SapIntegrationCreateSapPullRecordInput,
  SapIntegrationSapPullRecord,
} from '@api/graphql.js';
import { SapIntegrationCreateSapPullRecordHandler } from '@app/sap-integration/sap-pull-record/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('sapIntegration.sapPullRecord.create')
export class SapIntegrationCreateSapPullRecordResolver {
  constructor(private readonly handler: SapIntegrationCreateSapPullRecordHandler) {}

  @Mutation('sapIntegrationCreateSapPullRecord')
  async main(
    @Args('payload') payload: SapIntegrationCreateSapPullRecordInput,
    @Timezone() timezone?: string,
  ): Promise<SapIntegrationSapPullRecord> {
    return await this.handler.main(payload, {
      timezone,
    });
  }
}
