/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/custom-field-parent.module.yaml
 */
import { ApiProperty } from '@nestjs/swagger';
import { FixtureCustomFieldParentCustomFieldValueInputDto } from './fixture-custom-field-parent-custom-field-value.dto.js';

export class FixtureUpdateCustomFieldParentByIdDto {
  @ApiProperty({
    type: String,
    description:
      'Unique identifier for the fixture parent record. UUID v4 format, generated automaticallyon creation.',
  })
  id: string;

  @ApiProperty({
    type: String,
    description:
      'Stable, non-translatable business identifier for the fixture record. The e2e suite assertson this field so its scenarios do not depend on which locale answered the request.',
  })
  code?: string;

  @ApiProperty({
    type: String,
    description:
      'Translatable display name. Proves the `i18nStrategy: table` companion-row path (the`common/country` module is the pilot this fixture mirrors) alongside `hasCustomFields` onthe same aggregate.',
  })
  name?: string;

  @ApiProperty({
    type: [FixtureCustomFieldParentCustomFieldValueInputDto],
    description:
      'Custom field values to upsert by definitionId — a null value deletes the persisted row, an omitted definition is left untouched',
    required: false,
  })
  customFieldValues?: FixtureCustomFieldParentCustomFieldValueInputDto[];
}
