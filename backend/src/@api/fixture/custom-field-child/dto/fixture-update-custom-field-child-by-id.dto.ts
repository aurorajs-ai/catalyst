/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/custom-field-child.module.yaml
 */
import { ApiProperty } from '@nestjs/swagger';
import { FixtureCustomFieldChildCustomFieldValueInputDto } from './fixture-custom-field-child-custom-field-value.dto.js';

export class FixtureUpdateCustomFieldChildByIdDto {
  @ApiProperty({
    type: String,
    description:
      'Unique identifier for the fixture child record. UUID v4 format, generated automatically oncreation.',
  })
  id: string;

  @ApiProperty({
    type: String,
    description:
      'Reference to the parent fixture record. Links this child to its parent so thegrid-elements-manager embedded form (and the transactional-create e2e scenario) can provethe relation.',
    example: 'b36177dc-bc1c-563f-a7db-eb1fafa87614',
  })
  parentId?: string;

  @ApiProperty({
    type: String,
    description:
      'Stable business identifier for the fixture child record. The e2e suite asserts on thisfield so its scenarios do not depend on which locale answered the request.',
  })
  code?: string;

  @ApiProperty({
    type: String,
    description:
      "Plain, non-translatable display name. Proves `hasCustomFields` on an aggregate thatdeclares no i18n strategy at all, the counterpart to the parent's table-strategy `name`.",
  })
  name?: string;

  @ApiProperty({
    type: [FixtureCustomFieldChildCustomFieldValueInputDto],
    description:
      'Custom field values to upsert by definitionId — a null value deletes the persisted row, an omitted definition is left untouched',
    required: false,
  })
  customFieldValues?: FixtureCustomFieldChildCustomFieldValueInputDto[];
}
