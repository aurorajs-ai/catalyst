/**
 * @aurora-catalyst-generated
 * @source cliter/lacrem/shipment.aurora.yaml
 */
import { LacremShipment } from '@api/graphql';
import { LacremFindShipmentByIdHandler } from '@app/lacrem/shipment';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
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
