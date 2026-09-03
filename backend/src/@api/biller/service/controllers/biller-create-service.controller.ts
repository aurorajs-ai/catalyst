/**
 * @aurora-catalyst-generated
 * @source cliter/biller/service.aurora.yaml
 */
import { BillerCreateServiceDto, BillerServiceDto } from '@api/biller/service';
import { BillerCreateServiceHandler } from '@app/biller/service';
import { Auth } from '@aurora/decorators';
import { Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[biller] service')
@Controller('biller/service/create')
@Auth('biller.service.create')
export class BillerCreateServiceController {
  constructor(private readonly handler: BillerCreateServiceHandler) {}

  @Post()
  @ApiOperation({ summary: 'Create service' })
  @ApiCreatedResponse({
    description: 'The record has been successfully created.',
    type: BillerServiceDto,
  })
  async main(@Body() payload: BillerCreateServiceDto, @Timezone() timezone?: string) {
    return await this.handler.main(payload, {
      timezone,
    });
  }
}
