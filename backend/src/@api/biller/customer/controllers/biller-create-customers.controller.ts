/**
 * @aurora-catalyst-generated
 * @source cliter/biller/customer.aurora.yaml
 */
import { BillerCreateCustomerDto, BillerCustomerDto } from '@api/biller/customer';
import { BillerCreateCustomersHandler } from '@app/biller/customer';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiBody, ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[biller] customer')
@Controller('biller/customers/create')
@Auth('biller.customer.create')
export class BillerCreateCustomersController {
  constructor(private readonly handler: BillerCreateCustomersHandler) {}

  @Post()
  @ApiOperation({ summary: 'Create customers in batch' })
  @ApiCreatedResponse({
    description: 'The records has been created successfully.',
    type: [BillerCustomerDto],
  })
  @ApiBody({ type: [BillerCreateCustomerDto] })
  async main(
    @Body() payload: BillerCreateCustomerDto[],
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
