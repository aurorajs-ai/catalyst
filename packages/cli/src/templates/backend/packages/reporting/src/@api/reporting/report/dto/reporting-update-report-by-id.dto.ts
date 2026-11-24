/**
 * @aurora-catalyst-generated
 * @source blueprint/reporting/report.module.yaml
 */
import { ApiProperty } from '@nestjs/swagger';

export class ReportingUpdateReportByIdDto {
  @ApiProperty({
    type: String,
    description: 'Unique identifier for the report row. UUID v4.',
  })
  id: string;

  @ApiProperty({
    type: String,
    description:
      'Full description of what the report shows and how to interpret its results.Displayed in the HoverCard detail popover in the catalog.',
  })
  description?: string;

  @ApiProperty({
    type: String,
    description:
      'FK to the report_category row that classifies this report. Drives icon tint + catalog grouping.',
    example: 'c718101f-0aec-5ddb-8ed7-e82ec051bfe1',
  })
  categoryId?: string;

  @ApiProperty({
    type: String,
    description: 'Team or person responsible for maintaining this report. Informational metadata.',
  })
  owner?: string;

  @ApiProperty({
    type: String,
    description:
      'Declarative update frequency label (e.g. "daily", "weekly", "on-demand").Informational badge in the catalog; does NOT trigger a scheduler in this phase.',
  })
  updateFrequency?: string;

  @ApiProperty({
    type: String,
    description:
      "Owning account for non-system (user-created) reports.NULL for system reports (isSystem=true). Used to enforce account-scopedvisibility (visibility='account'). BR-REPORT-FAVORITE: this field is setfrom @CurrentAccount() on creation, never from client payload.",
  })
  accountId?: string;

  @ApiProperty({
    type: String,
    description:
      'Scoping tenant for this report. The catalog query filters by`tenantId IN account.dTenants`. NULL means not scoped to any specific tenant(would be visible regardless of tenant context — use with care, typically onlyfor isSystem reports that span all tenants).',
  })
  tenantId?: string;

  @ApiProperty({
    type: [String],
    description:
      'Per-account favorites: the set of IamAccount records that have favorited this report.Pivot aggregate is ReportFavorite. accountId always from JWT, never from payload.',
  })
  favoriteIds?: string[];
}
