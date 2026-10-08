import { ApiProperty } from '@nestjs/swagger';

/**
 * Body of the definition reorder. Hand-written: the scaffold reuses the update-by-id DTO. The list
 * must be exactly the current definitions of the entity, in the new order.
 */
export class AutomationReorderRulesEngineDefinitionDto {
  @ApiProperty({ type: String, description: 'Entity whose definitions are ordered.' })
  entityId: string;

  @ApiProperty({
    type: [String],
    description:
      'Every definition id of the entity, in the new order; none missing, repeated or foreign.',
  })
  definitionIds: string[];
}
