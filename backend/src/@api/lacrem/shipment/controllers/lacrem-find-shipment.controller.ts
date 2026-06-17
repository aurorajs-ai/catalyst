/**
 * @aurora-catalyst-generated
 * @source cliter/lacrem/shipment.aurora.yaml
 */
import { LacremShipmentDto } from '@api/lacrem/shipment';
import { LacremFindShipmentHandler } from '@app/lacrem/shipment';
import { Auth } from '@aurora/decorators';
import { Timezone } from '@aurorajs.dev/core-back';
import { QueryStatement } from '@aurorajs.dev/core-common';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[lacrem] shipment')
@Controller('lacrem/shipment/find')
@Auth('lacrem.shipment.get')
export class LacremFindShipmentController {
  constructor(private readonly handler: LacremFindShipmentHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Find shipment according to query' })
  @ApiOkResponse({
    description: 'The record has been successfully created.',
    type: LacremShipmentDto,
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
