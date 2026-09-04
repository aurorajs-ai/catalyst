/**
 * @aurora-catalyst-generated
 * @source cliter/biller/customer.aurora.yaml
 */
import { BillerCustomerDto } from '@api/biller/customer';
import { BillerFindCustomerHandler } from '@app/biller/customer';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[biller] customer')
@Controller('biller/customer/find')
@Auth('biller.customer.get')
export class BillerFindCustomerController {
  constructor(private readonly handler: BillerFindCustomerHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Find customer according to query' })
  @ApiOkResponse({
    description: 'The record has been successfully created.',
    type: BillerCustomerDto,
  })
  @ApiBody({ type: Object })
  @ApiQuery({ name: 'query', type: Object })
  async main(
    @Body('query') queryStatement?: QueryStatement,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ) {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
