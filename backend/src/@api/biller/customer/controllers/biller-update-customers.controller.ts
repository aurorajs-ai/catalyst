/**
 * @aurora-catalyst-generated
 * @source cliter/biller/customer.aurora.yaml
 */
import { BillerCustomerDto, BillerUpdateCustomersDto } from '@api/biller/customer';
import { BillerUpdateCustomersHandler } from '@app/biller/customer';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Put } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[biller] customer')
@Controller('biller/customers/update')
@Auth('biller.customer.update')
export class BillerUpdateCustomersController {
  constructor(private readonly handler: BillerUpdateCustomersHandler) {}

  @Put()
  @ApiOperation({ summary: 'Update customers' })
  @ApiOkResponse({
    description: 'The record has been successfully updated.',
    type: BillerCustomerDto,
  })
  async main(
    @Body('payload') payload: BillerUpdateCustomersDto,
    @Body('query') queryStatement?: QueryStatement,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, queryStatement, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
