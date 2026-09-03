/**
 * @aurora-catalyst-generated
 * @source cliter/biller/transit.aurora.yaml
 */
import { BillerCreateTransitDto, BillerTransitDto } from '@api/biller/transit';
import { BillerCreateTransitHandler } from '@app/biller/transit';
import { Auth } from '@aurora/decorators';
import { Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[biller] transit')
@Controller('biller/transit/create')
@Auth('biller.transit.create')
export class BillerCreateTransitController {
  constructor(private readonly handler: BillerCreateTransitHandler) {}

  @Post()
  @ApiOperation({ summary: 'Create transit' })
  @ApiCreatedResponse({
    description: 'The record has been successfully created.',
    type: BillerTransitDto,
  })
  async main(@Body() payload: BillerCreateTransitDto, @Timezone() timezone?: string) {
    return await this.handler.main(payload, {
      timezone,
    });
  }
}
