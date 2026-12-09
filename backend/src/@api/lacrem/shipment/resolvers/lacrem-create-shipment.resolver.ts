/**
 * @aurora-catalyst-generated
 * @source blueprint/lacrem/shipment.module.yaml
 */
import { LacremCreateShipmentInput, LacremShipment } from '@api/graphql.js';
import { LacremCreateShipmentHandler } from '@app/lacrem/shipment/index.js';
import { Auth } from '@aurora/decorators/index.js';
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
