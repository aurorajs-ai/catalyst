/**
 * @aurora-catalyst-generated
 * @source blueprint/reporting/report-category.module.yaml
 */
import { ReportingReportDto } from '@api/reporting/report/index.js';
import { WrapperType } from '@aurorajs.dev/core-back';
import { ApiProperty } from '@nestjs/swagger';

export class ReportingReportCategoryDto {
  @ApiProperty({
    type: String,
    description: 'Unique identifier for the report category. UUID v4.',
  })
  id: string;

  @ApiProperty({
    type: Number,
    description: 'Auto-incrementing sequential identifier for internal ordering.',
  })
  rowId: number;

  @ApiProperty({
    type: String,
    description:
      'Human-readable label for this category (e.g. "Ventas", "Finanzas", "IAM").Displayed as the group heading in the report catalog left panel.Unique constraint enforced by DB unique index (BR-REPORT-CATEGORY-002).',
  })
  name: string;

  @ApiProperty({
    type: String,
    description:
      'Hex color code assigned to this category (e.g. "#f97316"). Used to tintreport icon backgrounds (13% alpha) and to paint the catalog dot per reportcard. Format validated as #rrggbb by business rule BR-REPORT-CATEGORY-001.',
  })
  color: string;

  @ApiProperty({
    type: () => [ReportingReportDto],
    description:
      'Inverse navigation: the set of Report rows classified under this category.The FK lives on Report.categoryId — this side is navigation only (no FK onreport_category). Used for cascade awareness and admin tooling.',
  })
  reports?: WrapperType<ReportingReportDto>[];

  @ApiProperty({
    type: String,
    description: 'Timestamp when the category row was created.',
  })
  createdAt?: string;

  @ApiProperty({
    type: String,
    description: 'Timestamp of the last modification to this category.',
  })
  updatedAt?: string;

  @ApiProperty({
    type: String,
    description: 'Soft-delete timestamp. NULL = active.',
  })
  deletedAt?: string;
}
