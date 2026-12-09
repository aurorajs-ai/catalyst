/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/custom-field-parent.module.yaml
 */
import { FixtureCustomFieldChildDto } from '@api/fixture/custom-field-child/index.js';
import { WrapperType } from '@aurorajs.dev/core-back';
import { ApiProperty } from '@nestjs/swagger';

export class FixtureCustomFieldParentDto {
  @ApiProperty({
    type: String,
    description:
      'Unique identifier for the fixture parent record. UUID v4 format, generated automaticallyon creation.',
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
      'Stable, non-translatable business identifier for the fixture record. The e2e suite assertson this field so its scenarios do not depend on which locale answered the request.',
  })
  code: string;

  @ApiProperty({
    type: String,
    description:
      'Translatable display name. Proves the `i18nStrategy: table` companion-row path (the`common/country` module is the pilot this fixture mirrors) alongside `hasCustomFields` onthe same aggregate.',
  })
  name?: string;

  @ApiProperty({
    type: () => [FixtureCustomFieldChildDto],
    description:
      "One-to-many navigation to FixtureCustomFieldChild, rendered with the grid-elements-managerwidget so a hasCustomFields child can be created and edited from inside the parent's owndetail screen.",
  })
  children?: WrapperType<FixtureCustomFieldChildDto>[];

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
