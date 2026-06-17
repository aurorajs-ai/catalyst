/**
 * @aurora-catalyst-generated
 * @source cliter/lacrem/shipment.aurora.yaml
 */
import { LacremShipment } from '@api/graphql';
import { LacremFindShipmentByIdHandler } from '@app/lacrem/shipment';
import { Auth } from '@aurora/decorators';
import { Timezone } from '@aurorajs.dev/core-back';
import { QueryStatement } from '@aurorajs.dev/core-common';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('lacrem.shipment.get')
export class LacremFindShipmentByIdResolver {
  constructor(private readonly handler: LacremFindShipmentByIdHandler) {}

  @Query('lacremFindShipmentById')
  async main(
    @Args('id') id: string,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<LacremShipment> {
    return await this.handler.main(id, constraint, {
      timezone,
    });
  }
}
