/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/payment-mode.aurora.yaml
 */
import { BusinessPartnerPortalPaymentModeDto } from '@api/business-partner-portal/payment-mode/index.js';
import { BusinessPartnerPortalGetPaymentModesHandler } from '@app/business-partner-portal/payment-mode/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[business-partner-portal] payment-mode')
@Controller('business-partner-portal/payment-modes/get')
@Auth('businessPartnerPortal.paymentMode.get')
export class BusinessPartnerPortalGetPaymentModesController {
  constructor(private readonly handler: BusinessPartnerPortalGetPaymentModesHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Get payment-modes according to query' })
  @ApiOkResponse({
    description: 'The records has been found successfully.',
    type: [BusinessPartnerPortalPaymentModeDto],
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
