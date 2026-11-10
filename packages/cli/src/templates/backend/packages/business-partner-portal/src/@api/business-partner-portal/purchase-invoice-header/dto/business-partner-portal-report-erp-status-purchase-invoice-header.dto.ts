import { ApiProperty } from '@nestjs/swagger';

/**
 * Body of the report-erp-status operation. Hand-written: the scaffold reuses the update DTO, whose
 * fields are not the payload of this verb.
 */
export class BusinessPartnerPortalReportErpStatusPurchaseInvoiceHeaderDto {
  @ApiProperty({
    type: String,
    description: 'Identifier of the sent or archived purchase invoice the ERP reports on.',
  })
  id: string;

  @ApiProperty({
    type: String,
    description:
      'Code of the ERP accounting state, as configured in the erpStatusId state machine (POSTED, PAID or CANCELLED by default).',
    example: 'POSTED',
  })
  code: string;
}
