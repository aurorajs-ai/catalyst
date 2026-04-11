/**
 * @aurora-catalyst-generated
 * @source cliter/library/book.aurora.yaml
 */
import { ApiProperty } from '@nestjs/swagger';

export class LibraryUpdateBookByIdDto {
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
}
