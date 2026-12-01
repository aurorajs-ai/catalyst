/**
 * @aurora-catalyst-generated
 * @source blueprint/reporting/report.module.yaml
 */
import { IamAccountDto } from '@api/iam/account/index.js';
import { ReportingReportCategoryDto } from '@api/reporting/report-category/index.js';
import { WrapperType } from '@aurorajs.dev/core-back';
import { ApiProperty } from '@nestjs/swagger';

export class ReportingReportDto {
  @ApiProperty({
    type: String,
    description: 'Unique identifier for the report row. UUID v4.',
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
      'Key that matches a registered ReportCube (e.g. "reporting.pilot").The engine looks up the cube by this key at execution time. Must matcha cube registered via provideReport() in the module\'s DI container.',
  })
  definitionKey: string;

  @ApiProperty({
    type: String,
    description: 'Human-readable display name for the report (shown in the catalog card).',
  })
  name: string;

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
  categoryId: string;

  @ApiProperty({
    type: () => ReportingReportCategoryDto,
    description: 'ReportingReportCategory [input here api field description]',
  })
  category?: WrapperType<ReportingReportCategoryDto>;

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
    type: Object,
    description:
      "The cube instance (ReportSelection jsonb): which dimensions, measures, defaultfilters and default sort to apply. Validated against the cube's whitelist atexecution time (BR-REPORT / selection-whitelist). Stored as JSONB.",
  })
  selection: any;

  @ApiProperty({
    type: Boolean,
    description:
      'When true, this is a seeded system report visible to all accounts with thereporting-read permission, regardless of accountId. When false, visibilityis controlled by the `visibility` field.',
  })
  isSystem: boolean;

  @ApiProperty({
    type: String,
    description:
      'Owning account of a user-created report. readOnly: never accepted from theclient payload. No code path sets it today: system reports (isSystem=true) andthe generic admin create both leave it NULL. Read by the visibility rulereportingIsReportVisible (owner match for non-system reports).',
  })
  accountId?: string;

  @ApiProperty({
    type: String,
    description:
      "Controls who can see this report in the catalog: 'public' - visible to any account with reporting permission (subject to tenant scope). 'account' - visible only to the owning accountId.System reports (isSystem=true) ignore this field and are always visible.Written only by the system-report loader; no visibility rule reads it today.",
  })
  visibility: string;

  @ApiProperty({
    type: String,
    description:
      'Scoping tenant for this report. The catalog query filters by`tenantId IN account.dTenants`. NULL means not scoped to any specific tenant(would be visible regardless of tenant context — use with care, typically onlyfor isSystem reports that span all tenants).',
  })
  tenantId?: string;

  @ApiProperty({
    type: String,
    description:
      'Cached timestamp of the most recent successful execution. Updated asynchronouslyafter each successful executeReport call (fire-and-forget). Used for the catalogbadge. MUST NOT block the response. Written only by the execution-cache handler.',
  })
  lastRunAt?: string;

  @ApiProperty({
    type: Number,
    description:
      'Cached count of rows returned by the most recent successful execution. Updatedasynchronously alongside lastRunAt. Used for the catalog badge.MUST NOT block the response. Written only by the execution-cache handler.',
  })
  lastRowCount?: number;

  @ApiProperty({
    type: String,
    description: 'Timestamp when the report row was created.',
  })
  createdAt?: string;

  @ApiProperty({
    type: String,
    description: 'Timestamp of the last modification.',
  })
  updatedAt?: string;

  @ApiProperty({
    type: String,
    description: 'Soft-delete timestamp. NULL = active.',
  })
  deletedAt?: string;

  @ApiProperty({
    type: () => [IamAccountDto],
    description:
      'Per-account favorites: the set of IamAccount records that have favorited this report.Pivot aggregate is ReportFavorite. accountId always from JWT, never from payload.',
  })
  favorites?: WrapperType<IamAccountDto>[];
}
