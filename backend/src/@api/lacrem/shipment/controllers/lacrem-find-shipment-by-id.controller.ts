/**
 * @aurora-catalyst-generated
 * @source cliter/lacrem/shipment.aurora.yaml
 */
import { LacremShipmentDto } from '@api/lacrem/shipment';
import { LacremFindShipmentByIdHandler } from '@app/lacrem/shipment';
import { Auth } from '@aurora/decorators';
import { Timezone } from '@aurorajs.dev/core-back';
import { QueryStatement } from '@aurorajs.dev/core-common';
import { Body, Controller, HttpCode, Param, Post } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[lacrem] shipment')
@Controller('lacrem/shipment/find')
@Auth('lacrem.shipment.get')
export class LacremFindShipmentByIdController {
  constructor(private readonly handler: LacremFindShipmentByIdHandler) {}

  @Post(':id')
  @HttpCode(200)
  @ApiOperation({ summary: 'Find shipment by id' })
  @ApiOkResponse({
    description: 'The record has been successfully requested.',
    type: LacremShipmentDto,
  })
  async main(
    @Param('id') id: string,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ) {
    return await this.handler.main(id, constraint, {
      timezone,
    });
  }
}
