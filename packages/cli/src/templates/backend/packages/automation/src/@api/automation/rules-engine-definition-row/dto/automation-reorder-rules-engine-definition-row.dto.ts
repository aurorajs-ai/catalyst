import { ApiProperty } from '@nestjs/swagger';

/**
 * Body of the row reorder. Hand-written: the scaffold reuses the update-by-id DTO. The list must be
 * exactly the current rows of the definition, in the new order.
 */
export class AutomationReorderRulesEngineDefinitionRowDto {
  @ApiProperty({ type: String, description: 'Definition whose rows are ordered.' })
  definitionId: string;

  @ApiProperty({
    type: [String],
    description:
      'Every row id of the definition, in the new order; none missing, repeated or foreign.',
  })
  rowIds: string[];
}
