/**
 * @aurora-catalyst-generated
 * @source blueprint/lacrem/shipment.module.yaml
 */
import { LacremShipment } from '@api/graphql.js';
import { LacremGetShipmentsHandler } from '@app/lacrem/shipment/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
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
