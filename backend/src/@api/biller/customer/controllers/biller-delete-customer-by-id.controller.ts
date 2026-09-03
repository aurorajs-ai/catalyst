/**
 * @aurora-catalyst-generated
 * @source cliter/biller/customer.aurora.yaml
 */
import { BillerCustomerDto } from '@api/biller/customer';
import { BillerDeleteCustomerByIdHandler } from '@app/biller/customer';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Delete, Param } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[biller] customer')
@Controller('biller/customer/delete')
@Auth('biller.customer.delete')
export class BillerDeleteCustomerByIdController {
  constructor(private readonly handler: BillerDeleteCustomerByIdHandler) {}

  @Delete(':id')
  @ApiOperation({ summary: 'Delete customer by id' })
  @ApiOkResponse({
    description: 'The record has been deleted successfully.',
    type: BillerCustomerDto,
  })
  async main(
    @Param('id') id: string,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(id, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
