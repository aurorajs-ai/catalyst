/**
 * @aurora-catalyst-generated
 * @source cliter/biller/device.aurora.yaml
 */
import { BillerDevice, BillerUpdateDeviceByIdInput } from '@api/graphql';
import { BillerUpdateDeviceByIdHandler } from '@app/biller/device';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('biller.device.update')
export class BillerUpdateDeviceByIdResolver {
  constructor(private readonly handler: BillerUpdateDeviceByIdHandler) {}

  @Mutation('billerUpdateDeviceById')
  async main(
    @Args('payload') payload: BillerUpdateDeviceByIdInput,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<BillerDevice> {
    return await this.handler.main(payload, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
