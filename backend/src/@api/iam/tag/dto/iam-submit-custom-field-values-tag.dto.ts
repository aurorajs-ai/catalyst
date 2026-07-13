/**
 * @aurora-catalyst-generated (additionalApis scaffold)
 * @source cliter/iam/tag.aurora.yaml
 *
 * REFINED (add-custom-fields, Group 5, task 5.5) — Phase 1 of the additionalApis refinement:
 * replaces the CLI's default `IamUpdateTagByIdDto` guess with a payload shaped for this
 * operation (`catalyst-handler-composer` additional-apis-workflow.md, Phase 1 option 2).
 */
import { ApiProperty } from '@nestjs/swagger';

export class IamCustomFieldValueSubmissionDto {
  @ApiProperty({ type: String, description: 'The custom_field_definition id this value is for.' })
  definitionId!: string;

  @ApiProperty({
    description:
      'The raw value, typed per the definition (string/number/boolean/date/option id(s)). null clears an existing value.',
  })
  value: unknown;
}

export class IamSubmitCustomFieldValuesTagDto {
  @ApiProperty({ type: String, description: 'The IamTag id these values belong to.' })
  tagId!: string;

  @ApiProperty({ type: [IamCustomFieldValueSubmissionDto] })
  values!: IamCustomFieldValueSubmissionDto[];
}
