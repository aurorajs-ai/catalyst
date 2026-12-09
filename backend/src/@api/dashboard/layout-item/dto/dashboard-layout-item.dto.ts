/**
 * @aurora-catalyst-generated
 * @source blueprint/dashboard/layout-item.module.yaml
 */
import { DashboardLayoutDto } from '@api/dashboard/layout/index.js';
import { WrapperType } from '@aurorajs.dev/core-back';
import { ApiProperty } from '@nestjs/swagger';

export class DashboardLayoutItemDto {
  @ApiProperty({
    type: String,
    description:
      'Unique identifier for this layout item. UUID v4 format, generated automatically on creation.',
  })
  id: string;

  @ApiProperty({
    type: Number,
    description:
      'Auto-incrementing sequential identifier. Used for internal ordering and stable cursor-based pagination. Not exposed in external APIs.',
  })
  rowId: number;

  @ApiProperty({
    type: String,
    description:
      'Foreign key to the parent DashboardLayout. Same bounded context — a physical FK is correct here (avoidConstraint: false). Indexed as dashboard_layout_item_layout_id (well under the 63-char PostgreSQL limit) for efficient per-layout queries and batch-replace operations.',
    example: '29e71cc2-1ee2-5631-8f7c-fa80aade4ec0',
  })
  layoutId: string;

  @ApiProperty({
    type: () => DashboardLayoutDto,
    description: 'DashboardLayout [input here api field description]',
  })
  layout?: WrapperType<DashboardLayoutDto>;

  @ApiProperty({
    type: String,
    description:
      'Namespaced widget identifier matching DashboardWidgetDef.id (e.g. "hub.launcher"). This is a soft/code-side reference — there is no database table for widget declarations. An item whose widgetId does not resolve to a declared, permission-visible widget at render time is skipped without error. Forward-compatible with widget removal or rename.',
  })
  widgetId: string;

  @ApiProperty({
    type: Number,
    description:
      'Gridster column-origin index (zero-based). Records where the widget tile starts horizontally in the grid. Set by the gridster itemChange callback on move/resize.',
  })
  x: number;

  @ApiProperty({
    type: Number,
    description:
      'Gridster row-origin index (zero-based). Records where the widget tile starts vertically in the grid. Set by the gridster itemChange callback on move/resize.',
  })
  y: number;

  @ApiProperty({
    type: Number,
    description:
      "Width of the widget tile in grid columns. Must satisfy the widget's minCols/maxCols span constraints. Set by the gridster itemResize callback.",
  })
  cols: number;

  @ApiProperty({
    type: Number,
    description:
      "Height of the widget tile in grid rows. Must satisfy the widget's minRows/maxRows span constraints. Set by the gridster itemResize callback.",
  })
  rows: number;

  @ApiProperty({
    type: Number,
    description:
      'Optional stable ordering tiebreaker for items at the same geometry. Lower values render first. NULL means no explicit ordering has been set by the user.',
  })
  sort?: number;

  @ApiProperty({
    type: Object,
    description:
      'Opaque, widget-owned, per-instance configuration (e.g. a report widget\'s reportId, filters and column mapping). The dashboard bounded context never reads, validates or migrates its content — it stores and returns it exactly as sent. This is NOT the "foreign aggregate ids in jsonb" case the schema rule warns about: the dashboard holds no id of its own here, because it never interprets what is inside. Any id nested in the value (e.g. a reportId) is a soft reference the OWNING WIDGET resolves at render time, exactly like widgetId above; a dangling reference surfaces as that widget\'s own visible error state, never as a dashboard-side failure. NULL means the widget instance has no configuration (its default behavior, or a widget with no config contract at all).',
  })
  config?: any;

  @ApiProperty({
    type: String,
    description: 'Timestamp when this item was added to the layout. Automatically set on creation.',
  })
  createdAt?: string;

  @ApiProperty({
    type: String,
    description:
      'Timestamp of the last modification to this item. Automatically updated on any field change.',
  })
  updatedAt?: string;

  @ApiProperty({
    type: String,
    description:
      'Soft-delete timestamp. NULL means the record is active. When set, the item is excluded from normal queries but preserved for audit trail.',
  })
  deletedAt?: string;
}
