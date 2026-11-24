/**
 * @aurora-catalyst-generated
 * @source blueprint/dashboard/layout.module.yaml
 */
import { DashboardLayoutItemDto } from '@api/dashboard/layout-item/index.js';
import { IamAccountDto } from '@api/iam/account/index.js';
import { IamRoleDto } from '@api/iam/role/index.js';
import { WrapperType } from '@aurorajs.dev/core-back';
import { ApiProperty } from '@nestjs/swagger';

export class DashboardLayoutDto {
  @ApiProperty({
    type: String,
    description:
      'Unique identifier for the dashboard layout. UUID v4 format, generated automatically on creation.',
  })
  id: string;

  @ApiProperty({
    type: Number,
    description:
      'Auto-incrementing sequential identifier. Used for internal ordering and human-readable references. Not exposed in external APIs.',
  })
  rowId: number;

  @ApiProperty({
    type: String,
    description:
      'Reference to the IamAccount that owns this layout (per-user case). Nullable because a role-template layout has no account. Resolved exclusively from the JWT principal via @CurrentAccount() — never fetched cross-BC from iam. avoidConstraint: true keeps dashboard and iam decoupled at the database level (no physical FK).',
    example: '2416bff4-0667-5c51-bfa8-728f9a07454f',
  })
  accountId?: string;

  @ApiProperty({
    type: () => IamAccountDto,
    description: 'IamAccount [input here api field description]',
  })
  account?: WrapperType<IamAccountDto>;

  @ApiProperty({
    type: String,
    description:
      'Reference to the IamRole that owns this layout (role-template case, future). Nullable because a per-user layout has no role. avoidConstraint: true keeps dashboard and iam decoupled at the database level. The template resolution logic is deferred; only the column ships now so the model does not require a migration when templates arrive.',
    example: '64d0ec38-5edc-50e7-b407-a7754a950c48',
  })
  roleId?: string;

  @ApiProperty({
    type: () => IamRoleDto,
    description: 'IamRole [input here api field description]',
  })
  role?: WrapperType<IamRoleDto>;

  @ApiProperty({
    type: String,
    description:
      'Human-readable label for this layout (e.g., "My dashboard"). Defaults to a localized "My dashboard" in the UI if null. Allows users to name multiple layouts if multi-layout UX is added later.',
  })
  name?: string;

  @ApiProperty({
    type: () => [DashboardLayoutItemDto],
    description:
      'The placed widgets that make up this layout. Each item records the widget identifier and its gridster geometry (x, y, cols, rows, sort). The geometry maps 1:1 to the gridster itemChange/itemResize callback payload.',
  })
  items?: WrapperType<DashboardLayoutItemDto>[];

  @ApiProperty({
    type: String,
    description: 'Timestamp when this layout record was created. Automatically set on creation.',
  })
  createdAt?: string;

  @ApiProperty({
    type: String,
    description:
      'Timestamp of the last modification to this layout. Automatically updated on any field change.',
  })
  updatedAt?: string;

  @ApiProperty({
    type: String,
    description:
      'Soft-delete timestamp. NULL means the record is active. When set, the layout is excluded from normal queries but preserved for audit trail.',
  })
  deletedAt?: string;
}
