import { ApiProperty } from '@nestjs/swagger';

/**
 * Body of the manual transition operation. Hand-written: the scaffold reuses the update DTO, which
 * has no `toStateId`. The origin state is never sent, the handler reads the one stored on the item.
 */
export class FixtureTransitionStatefulItemDto {
  @ApiProperty({ type: String, description: 'Identifier of the fixture item to move.' })
  id: string;

  @ApiProperty({ type: String, description: 'Identifier of the state the item must move to.' })
  toStateId: string;
}
