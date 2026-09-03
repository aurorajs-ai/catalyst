/**
 * @aurora-catalyst-generated
 * @source cliter/biller/device.aurora.yaml
 */
import { BillerDevice } from '@api/graphql';
import { BillerDeleteDevicesHandler } from '@app/biller/device';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('biller.device.delete')
export class BillerDeleteDevicesResolver {
  constructor(private readonly handler: BillerDeleteDevicesHandler) {}

  @Mutation('billerDeleteDevices')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<BillerDevice[]> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
