/**
 * @aurora-catalyst-generated
 * @source blueprint/sap-integration/sap-pull-record.module.yaml
 */
import { SapIntegrationSapPullRecord } from '@api/graphql.js';
import { SapIntegrationDeleteSapPullRecordByIdHandler } from '@app/sap-integration/sap-pull-record/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('sapIntegration.sapPullRecord.delete')
export class SapIntegrationDeleteSapPullRecordByIdResolver {
  constructor(private readonly handler: SapIntegrationDeleteSapPullRecordByIdHandler) {}

  @Mutation('sapIntegrationDeleteSapPullRecordById')
  async main(
    @Args('id') id: string,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<SapIntegrationSapPullRecord> {
    return await this.handler.main(id, constraint, {
      timezone,
    });
  }
}
