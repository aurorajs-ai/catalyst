import { ApiProperty } from '@nestjs/swagger';

/**
 * Body of the options operation. Hand-written: the scaffold takes a query statement. Exactly one
 * target is accepted: `fieldCode`, or `actionTypeCode` together with `parameterCode`.
 */
export class AutomationGetOptionsRulesEngineEntityDto {
  @ApiProperty({ type: String, description: 'Identifier of the rules-engine entity.' })
  entityId: string;

  @ApiProperty({
    type: String,
    required: false,
    description: 'Code of a field of the entity whose options are requested.',
  })
  fieldCode?: string;

  @ApiProperty({
    type: String,
    required: false,
    description: 'Code of an action type of the entity; goes with parameterCode.',
  })
  actionTypeCode?: string;

  @ApiProperty({
    type: String,
    required: false,
    description: 'Code of a parameter of the action type whose options are requested.',
  })
  parameterCode?: string;

  @ApiProperty({
    type: String,
    required: false,
    description: 'Text to filter the options by.',
  })
  search?: string;

  @ApiProperty({
    type: [String],
    required: false,
    description: 'Stored codes to resolve to their labels. At most 50 options are returned.',
  })
  codes?: string[];
}
