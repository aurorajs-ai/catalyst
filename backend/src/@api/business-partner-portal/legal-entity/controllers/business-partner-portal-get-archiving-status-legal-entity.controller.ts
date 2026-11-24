/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/legal-entity.module.yaml
 */
import { BusinessPartnerPortalGetArchivingStatusLegalEntityHandler } from '@app/business-partner-portal/legal-entity/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Controller, Get, HttpCode } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { BusinessPartnerPortalArchivingStatusDto } from '../dto/business-partner-portal-archiving-status.dto.js';

@ApiTags('[business-partner-portal] legal-entity')
@Controller('business-partner-portal/legal-entity/get-archiving-status')
@Auth('businessPartnerPortal.legalEntity.get')
export class BusinessPartnerPortalGetArchivingStatusLegalEntityController {
  constructor(
    private readonly handler: BusinessPartnerPortalGetArchivingStatusLegalEntityHandler,
  ) {}

  @Get()
  @HttpCode(200)
  @ApiOperation({ summary: 'get-archiving-status legal-entity' })
  @ApiOkResponse({
    description: 'The operation has been successfully executed.',
    type: BusinessPartnerPortalArchivingStatusDto,
  })
  async main() {
    return await this.handler.main();
  }
}
