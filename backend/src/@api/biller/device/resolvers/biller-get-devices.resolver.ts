/**
 * @aurora-catalyst-generated
 * @source cliter/biller/device.aurora.yaml
 */
import { BillerDevice } from '@api/graphql';
import { BillerGetDevicesHandler } from '@app/biller/device';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('biller.device.get')
export class BillerGetDevicesResolver {
  constructor(private readonly handler: BillerGetDevicesHandler) {}

  @Query('billerGetDevices')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<BillerDevice[]> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
