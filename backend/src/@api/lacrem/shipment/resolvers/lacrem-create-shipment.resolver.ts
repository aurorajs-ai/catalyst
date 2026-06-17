/**
 * @aurora-catalyst-generated
 * @source cliter/lacrem/shipment.aurora.yaml
 */
import { LacremCreateShipmentInput, LacremShipment } from '@api/graphql';
import { LacremCreateShipmentHandler } from '@app/lacrem/shipment';
import { Auth } from '@aurora/decorators';
import { Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('lacrem.shipment.create')
export class LacremCreateShipmentResolver {
  constructor(private readonly handler: LacremCreateShipmentHandler) {}

  @Mutation('lacremCreateShipment')
  async main(
    @Args('payload') payload: LacremCreateShipmentInput,
    @Timezone() timezone?: string,
  ): Promise<LacremShipment> {
    return await this.handler.main(payload, {
      timezone,
    });
  }
}
