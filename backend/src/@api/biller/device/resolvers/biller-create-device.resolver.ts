/**
 * @aurora-catalyst-generated
 * @source cliter/biller/device.aurora.yaml
 */
import { BillerCreateDeviceInput, BillerDevice } from '@api/graphql';
import { BillerCreateDeviceHandler } from '@app/biller/device';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('biller.device.create')
export class BillerCreateDeviceResolver {
  constructor(private readonly handler: BillerCreateDeviceHandler) {}

  @Mutation('billerCreateDevice')
  async main(
    @Args('payload') payload: BillerCreateDeviceInput,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<BillerDevice> {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
