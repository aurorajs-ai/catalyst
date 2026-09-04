/**
 * @aurora-catalyst-generated
 * @source cliter/biller/customer.aurora.yaml
 */
import { BillerCustomerDto, BillerUpdateCustomerByIdDto } from '@api/biller/customer';
import { BillerUpdateCustomerByIdHandler } from '@app/biller/customer';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Put } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[biller] customer')
@Controller('biller/customer/update')
@Auth('biller.customer.update')
export class BillerUpdateCustomerByIdController {
  constructor(private readonly handler: BillerUpdateCustomerByIdHandler) {}

  @Put()
  @ApiOperation({ summary: 'Update customer by id' })
  @ApiOkResponse({
    description: 'The record has been successfully updated.',
    type: BillerCustomerDto,
  })
  async main(
    @Body() payload: BillerUpdateCustomerByIdDto,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
