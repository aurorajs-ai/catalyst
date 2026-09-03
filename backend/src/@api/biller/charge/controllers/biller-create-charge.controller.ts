/**
 * @aurora-catalyst-generated
 * @source cliter/biller/charge.aurora.yaml
 */
import { BillerChargeDto, BillerCreateChargeDto } from '@api/biller/charge';
import { BillerCreateChargeHandler } from '@app/biller/charge';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[biller] charge')
@Controller('biller/charge/create')
@Auth('biller.charge.create')
export class BillerCreateChargeController {
  constructor(private readonly handler: BillerCreateChargeHandler) {}

  @Post()
  @ApiOperation({ summary: 'Create charge' })
  @ApiCreatedResponse({
    description: 'The record has been successfully created.',
    type: BillerChargeDto,
  })
  async main(
    @Body() payload: BillerCreateChargeDto,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
