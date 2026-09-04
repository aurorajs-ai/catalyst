/**
 * @aurora-catalyst-generated
 * @source cliter/biller/customer.aurora.yaml
 */
import { BillerCreateCustomerDto, BillerCustomerDto } from '@api/biller/customer';
import { BillerCreateCustomerHandler } from '@app/biller/customer';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[biller] customer')
@Controller('biller/customer/create')
@Auth('biller.customer.create')
export class BillerCreateCustomerController {
  constructor(private readonly handler: BillerCreateCustomerHandler) {}

  @Post()
  @ApiOperation({ summary: 'Create customer' })
  @ApiCreatedResponse({
    description: 'The record has been successfully created.',
    type: BillerCustomerDto,
  })
  async main(
    @Body() payload: BillerCreateCustomerDto,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
