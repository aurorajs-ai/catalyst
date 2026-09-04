/**
 * @aurora-catalyst-generated
 * @source cliter/biller/transit.aurora.yaml
 */
import { BillerCreateTransitDto, BillerTransitDto } from '@api/biller/transit';
import { BillerCreateTransitsHandler } from '@app/biller/transit';
import { Auth } from '@aurora/decorators';
import { Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiBody, ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[biller] transit')
@Controller('biller/transits/create')
@Auth('biller.transit.create')
export class BillerCreateTransitsController {
  constructor(private readonly handler: BillerCreateTransitsHandler) {}

  @Post()
  @ApiOperation({ summary: 'Create transits in batch' })
  @ApiCreatedResponse({
    description: 'The records has been created successfully.',
    type: [BillerTransitDto],
  })
  @ApiBody({ type: [BillerCreateTransitDto] })
  async main(@Body() payload: BillerCreateTransitDto[], @Timezone() timezone?: string) {
    return await this.handler.main(payload, {
      timezone,
    });
  }
}
