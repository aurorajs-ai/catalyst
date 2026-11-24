/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/payment-method.module.yaml
 */
import { BusinessPartnerPortalPaginatePaymentMethodsHandler } from '@app/business-partner-portal/payment-method/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Pagination, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[business-partner-portal] payment-method')
@Controller('business-partner-portal/payment-methods/paginate')
@Auth('businessPartnerPortal.paymentMethod.get')
export class BusinessPartnerPortalPaginatePaymentMethodsController {
  constructor(private readonly handler: BusinessPartnerPortalPaginatePaymentMethodsHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Paginate payment-methods' })
  @ApiOkResponse({ description: 'The records has been paginated successfully.', type: Pagination })
  @ApiQuery({ name: 'queryStatement', type: Object })
  @ApiQuery({ name: 'constraint', type: Object })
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
