/**
 * @aurora-catalyst-generated
 * @source cliter/lacrem/shipment.aurora.yaml
 */
import { LacremShipmentDto } from '@api/lacrem/shipment';
import { LacremGetShipmentsHandler } from '@app/lacrem/shipment';
import { Auth } from '@aurora/decorators';
import { Timezone } from '@aurorajs.dev/core-back';
import { QueryStatement } from '@aurorajs.dev/core-common';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[lacrem] shipment')
@Controller('lacrem/shipments/get')
@Auth('lacrem.shipment.get')
export class LacremGetShipmentsController {
  constructor(private readonly handler: LacremGetShipmentsHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Get shipments according to query' })
  @ApiOkResponse({
    description: 'The records has been found successfully.',
    type: [LacremShipmentDto],
  })
  @ApiBody({ type: QueryStatement })
  @ApiQuery({ name: 'query', type: QueryStatement })
  async main(
    @Body('query') queryStatement?: QueryStatement,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ) {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
