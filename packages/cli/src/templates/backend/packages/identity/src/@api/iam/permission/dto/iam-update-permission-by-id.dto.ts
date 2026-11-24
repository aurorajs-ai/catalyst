/**
 * @aurora-catalyst-generated
 * @source blueprint/iam/permission.module.yaml
 */
import { ApiProperty } from '@nestjs/swagger';

export class IamUpdatePermissionByIdDto {
  @ApiProperty({
    type: String,
    description:
      'Unique identifier for the permission. UUID v4 format, generated automatically on creation. Used as primary key for referencing this permission across the system.',
  })
  id: string;

  @ApiProperty({
    type: String,
    description:
      "Unique permission name used to evaluate authorization. Format follows convention: [BoundedContext].[Action][Resource] (e.g., 'Iam.CreateUser'). Used by the authorization system to check if a user can access specific resources or perform certain actions.",
  })
  name?: string;

  @ApiProperty({
    type: String,
    description:
      'Foreign key reference to the bounded context this permission belongs to. Each permission is scoped to a specific bounded context, grouping all permissions related to a particular business domain. Used to organize permissions by functional areas of the application.',
    example: 'a31dd9b3-6141-54a7-a73e-be86fcc17f2b',
  })
  boundedContextId?: string;

  @ApiProperty({
    type: [String],
    description:
      'Many-to-many relationship with roles. Represents all roles that have been granted this permission. Used to determine which roles can perform the actions covered by this permission.',
  })
  roleIds?: string[];
}
