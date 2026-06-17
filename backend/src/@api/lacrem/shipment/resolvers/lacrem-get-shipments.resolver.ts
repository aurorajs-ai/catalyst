/**
 * @aurora-catalyst-generated
 * @source cliter/lacrem/shipment.aurora.yaml
 */
import { LacremShipment } from '@api/graphql';
import { LacremGetShipmentsHandler } from '@app/lacrem/shipment';
import { Auth } from '@aurora/decorators';
import { Timezone } from '@aurorajs.dev/core-back';
import { QueryStatement } from '@aurorajs.dev/core-common';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('lacrem.shipment.get')
export class LacremGetShipmentsResolver {
  constructor(private readonly handler: LacremGetShipmentsHandler) {}

  @Query('lacremGetShipments')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<LacremShipment[]> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
