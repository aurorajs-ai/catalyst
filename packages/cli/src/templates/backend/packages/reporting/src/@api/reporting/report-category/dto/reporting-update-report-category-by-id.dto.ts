/**
 * @aurora-catalyst-generated
 * @source blueprint/reporting/report-category.module.yaml
 */
import { ApiProperty } from '@nestjs/swagger';

export class ReportingUpdateReportCategoryByIdDto {
  @ApiProperty({
    type: String,
    description: 'Unique identifier for the report category. UUID v4.',
  })
  id: string;

  @ApiProperty({
    type: String,
    description:
      'Human-readable label for this category (e.g. "Ventas", "Finanzas", "IAM").Displayed as the group heading in the report catalog left panel.Unique constraint enforced by DB unique index (BR-REPORT-CATEGORY-002).',
  })
  name?: string;

  @ApiProperty({
    type: String,
    description:
      'Hex color code assigned to this category (e.g. "#f97316"). Used to tintreport icon backgrounds (13% alpha) and to paint the catalog dot per reportcard. Format validated as #rrggbb by business rule BR-REPORT-CATEGORY-001.',
  })
  color?: string;
}
