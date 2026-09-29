/**
 * @aurora-catalyst-generated
 * @source cliter/fixture/stateful-item.aurora.yaml
 */
import { ApiProperty } from '@nestjs/swagger';

export class FixtureUpdateStatefulItemByIdDto {
  @ApiProperty({
    type: String,
    description:
      'Unique identifier for the fixture item. UUID v4 format, generated automatically on creation. Recorded as the `itemId` of its state machine history rows.',
  })
  id: string;

  @ApiProperty({
    type: String,
    description:
      'Free-text label of the item, set by the client. Carries no meaning: the fixture only needs something to create and list.',
  })
  code?: string;
}
