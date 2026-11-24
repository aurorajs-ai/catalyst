/**
 * @aurora-catalyst-generated
 * @source blueprint/lacrem/shipment.module.yaml
 */
import { LacremCreateShipmentDto, LacremShipmentDto } from '@api/lacrem/shipment/index.js';
import { LacremCreateShipmentHandler } from '@app/lacrem/shipment/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[lacrem] shipment')
@Controller('lacrem/shipment/create')
@Auth('lacrem.shipment.create')
export class LacremCreateShipmentController {
  constructor(private readonly handler: LacremCreateShipmentHandler) {}

  @Post()
  @ApiOperation({ summary: 'Create shipment' })
  @ApiCreatedResponse({
    description: 'The record has been successfully created.',
    type: LacremShipmentDto,
  })
  async main(@Body() payload: LacremCreateShipmentDto, @Timezone() timezone?: string) {
    return await this.handler.main(payload, {
      timezone,
    });
  }
}
