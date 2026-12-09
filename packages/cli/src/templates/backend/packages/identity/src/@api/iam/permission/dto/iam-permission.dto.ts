/**
 * @aurora-catalyst-generated
 * @source blueprint/iam/permission.module.yaml
 */
import { IamBoundedContextDto } from '@api/iam/bounded-context/index.js';
import { IamRoleDto } from '@api/iam/role/index.js';
import { WrapperType } from '@aurorajs.dev/core-back';
import { ApiProperty } from '@nestjs/swagger';

export class IamPermissionDto {
  @ApiProperty({
    type: String,
    description:
      'Unique identifier for the permission. UUID v4 format, generated automatically on creation. Used as primary key for referencing this permission across the system.',
  })
  id: string;

  @ApiProperty({
    type: Number,
    description:
      'Unique sequential identifier for internal database operations. Auto-incremented integer used for ordering and optimized queries. Not exposed in the API.',
  })
  rowId: number;

  @ApiProperty({
    type: String,
    description:
      "Unique permission name used to evaluate authorization. Format follows convention: [BoundedContext].[Action][Resource] (e.g., 'Iam.CreateUser'). Used by the authorization system to check if a user can access specific resources or perform certain actions.",
  })
  name: string;

  @ApiProperty({
    type: String,
    description:
      'Foreign key reference to the bounded context this permission belongs to. Each permission is scoped to a specific bounded context, grouping all permissions related to a particular business domain. Used to organize permissions by functional areas of the application.',
    example: 'a31dd9b3-6141-54a7-a73e-be86fcc17f2b',
  })
  boundedContextId: string;

  @ApiProperty({
    type: () => IamBoundedContextDto,
    description: 'IamBoundedContext [input here api field description]',
  })
  boundedContext?: WrapperType<IamBoundedContextDto>;

  @ApiProperty({
    type: () => [IamRoleDto],
    description:
      'Many-to-many relationship with roles. Represents all roles that have been granted this permission. Used to determine which roles can perform the actions covered by this permission.',
  })
  roles?: WrapperType<IamRoleDto>[];

  @ApiProperty({
    type: String,
    description:
      'Timestamp when the permission was created. Automatically set on record creation. Part of the audit trail for tracking permission lifecycle.',
  })
  createdAt?: string;

  @ApiProperty({
    type: String,
    description:
      'Timestamp of the last modification to this permission. Automatically updated on any change. Used for tracking permission evolution and cache invalidation.',
  })
  updatedAt?: string;

  @ApiProperty({
    type: String,
    description:
      'Soft delete timestamp. NULL indicates an active permission. When set, the permission is hidden from normal queries but preserved for audit purposes. Permissions with deletedAt set cannot be assigned to new roles.',
  })
  deletedAt?: string;
}
