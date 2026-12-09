/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/stateful-item.module.yaml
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

  @ApiProperty({
    type: String,
    description:
      'Free value set by the client that the rules engine fixture reads as a destination code (`RECORD_DESTINATIONS` by field `CHANNEL`). Absent on some items on purpose, to prove the `EXISTS` and `NOT_EXISTS` operators. Carries no business meaning.',
  })
  channel?: string;
}
