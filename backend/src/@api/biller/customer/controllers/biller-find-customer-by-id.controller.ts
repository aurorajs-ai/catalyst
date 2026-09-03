/**
 * @aurora-catalyst-generated
 * @source cliter/biller/customer.aurora.yaml
 */
import { BillerCustomerDto } from '@api/biller/customer';
import { BillerFindCustomerByIdHandler } from '@app/biller/customer';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Param, Post } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[biller] customer')
@Controller('biller/customer/find')
@Auth('biller.customer.get')
export class BillerFindCustomerByIdController {
  constructor(private readonly handler: BillerFindCustomerByIdHandler) {}

  @Post(':id')
  @HttpCode(200)
  @ApiOperation({ summary: 'Find customer by id' })
  @ApiOkResponse({
    description: 'The record has been successfully requested.',
    type: BillerCustomerDto,
  })
  async main(
    @Param('id') id: string,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ) {
    return await this.handler.main(id, constraint, {
      timezone,
    });
  }
}
