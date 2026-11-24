/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/custom-field-child.module.yaml
 */
import { FixtureCustomFieldParentDto } from '@api/fixture/custom-field-parent/index.js';
import { WrapperType } from '@aurorajs.dev/core-back';
import { ApiProperty } from '@nestjs/swagger';

export class FixtureCustomFieldChildDto {
  @ApiProperty({
    type: String,
    description:
      'Unique identifier for the fixture child record. UUID v4 format, generated automatically oncreation.',
  })
  id: string;

  @ApiProperty({
    type: Number,
    description:
      'Auto-incrementing sequential identifier. Used for internal ordering and as a stable,human-readable reference in the e2e suite.',
  })
  rowId: number;

  @ApiProperty({
    type: String,
    description:
      'Reference to the parent fixture record. Links this child to its parent so thegrid-elements-manager embedded form (and the transactional-create e2e scenario) can provethe relation.',
    example: 'b36177dc-bc1c-563f-a7db-eb1fafa87614',
  })
  parentId: string;

  @ApiProperty({
    type: () => FixtureCustomFieldParentDto,
    description: 'FixtureCustomFieldParent [input here api field description]',
  })
  parent?: WrapperType<FixtureCustomFieldParentDto>;

  @ApiProperty({
    type: String,
    description:
      'Stable business identifier for the fixture child record. The e2e suite asserts on thisfield so its scenarios do not depend on which locale answered the request.',
  })
  code: string;

  @ApiProperty({
    type: String,
    description:
      "Plain, non-translatable display name. Proves `hasCustomFields` on an aggregate thatdeclares no i18n strategy at all, the counterpart to the parent's table-strategy `name`.",
  })
  name: string;

  @ApiProperty({
    type: String,
    description:
      'Timestamp when the record was created. Automatically set on insertion. Part of the audittrail.',
  })
  createdAt?: string;

  @ApiProperty({
    type: String,
    description:
      'Timestamp of the last update to the record. Automatically updated on modification. Part ofthe audit trail.',
  })
  updatedAt?: string;

  @ApiProperty({
    type: String,
    description:
      'Soft delete timestamp. NULL indicates an active record. When set, the record is excludedfrom normal queries but preserved for audit and recovery.',
  })
  deletedAt?: string;
}
