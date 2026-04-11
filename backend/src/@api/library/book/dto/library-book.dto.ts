/**
 * @aurora-catalyst-generated
 * @source cliter/library/book.aurora.yaml
 */
import { ApiProperty } from '@nestjs/swagger';

export class LibraryBookDto {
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
