/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/tax-group.aurora.yaml
 */
import { ApiProperty } from '@nestjs/swagger';

export class BusinessPartnerPortalUpdateTaxGroupByIdDto {
  @ApiProperty({
    type: String,
    description:
      'Unique identifier for the tax group. UUID v4 format, generated automatically on creation. Used as primary key for referencing this group from the taxes of the catalog.',
  })
  id: string;

  @ApiProperty({
    type: String,
    description:
      'Unique tax group code used for identification and system integrations. Should be uppercase and alphanumeric (e.g., "IVA", "IVA_RE", "IGIC", "IPSI", "IRPF", "OTHER"). Required and unique across all tax groups because integrations reference the group by this stable key instead of by its display name.',
  })
  code?: string;

  @ApiProperty({
    type: String,
    description:
      'Human-readable name of the tax group displayed in user interfaces, such as the section titles of the tax selector of an invoice line (e.g., "VAT", "Equivalence surcharge", "Withholdings", "Other"). Required so users can tell the groups apart.',
  })
  name?: string;

  @ApiProperty({
    type: Boolean,
    description:
      'Indicates whether the tax group is currently available for use. When false, the group should not be offered for new taxes, while taxes that already reference it stay valid. Prefer deactivating over deleting so existing taxes keep their group. Required field, defaults to true.',
  })
  isActive?: boolean;
}
