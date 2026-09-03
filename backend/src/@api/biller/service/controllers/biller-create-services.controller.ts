/**
 * @aurora-catalyst-generated
 * @source cliter/biller/service.aurora.yaml
 */
import { BillerCreateServiceDto, BillerServiceDto } from '@api/biller/service';
import { BillerCreateServicesHandler } from '@app/biller/service';
import { Auth } from '@aurora/decorators';
import { Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiBody, ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[biller] service')
@Controller('biller/services/create')
@Auth('biller.service.create')
export class BillerCreateServicesController {
  constructor(private readonly handler: BillerCreateServicesHandler) {}

  @Post()
  @ApiOperation({ summary: 'Create services in batch' })
  @ApiCreatedResponse({
    description: 'The records has been created successfully.',
    type: [BillerServiceDto],
  })
  @ApiBody({ type: [BillerCreateServiceDto] })
  async main(@Body() payload: BillerCreateServiceDto[], @Timezone() timezone?: string) {
    return await this.handler.main(payload, {
      timezone,
    });
  }
}
