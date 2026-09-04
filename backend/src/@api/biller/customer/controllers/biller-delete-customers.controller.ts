/**
 * @aurora-catalyst-generated
 * @source cliter/biller/customer.aurora.yaml
 */
import { BillerCustomerDto } from '@api/biller/customer';
import { BillerDeleteCustomersHandler } from '@app/biller/customer';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Delete } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[biller] customer')
@Controller('biller/customers/delete')
@Auth('biller.customer.delete')
export class BillerDeleteCustomersController {
  constructor(private readonly handler: BillerDeleteCustomersHandler) {}

  @Delete()
  @ApiOperation({ summary: 'Delete customers in batch according to query' })
  @ApiOkResponse({
    description: 'The records has been deleted successfully.',
    type: [BillerCustomerDto],
  })
  @ApiBody({ type: Object })
  @ApiQuery({ name: 'query', type: Object })
  async main(
    @Body('query') queryStatement?: QueryStatement,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
