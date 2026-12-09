/**
 * @aurora-catalyst-generated
 * @source blueprint/sap-integration/sap-pull-record.module.yaml
 */
import { SapIntegrationCreateSapPullRecordInput } from '@api/graphql.js';
import { SapIntegrationCreateSapPullRecordsHandler } from '@app/sap-integration/sap-pull-record/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('sapIntegration.sapPullRecord.create')
export class SapIntegrationCreateSapPullRecordsResolver {
  constructor(private readonly handler: SapIntegrationCreateSapPullRecordsHandler) {}

  @Mutation('sapIntegrationCreateSapPullRecords')
  async main(
    @Args('payload') payload: SapIntegrationCreateSapPullRecordInput[],
    @Timezone() timezone?: string,
  ): Promise<boolean> {
    return await this.handler.main(payload, {
      timezone,
    });
  }
}
