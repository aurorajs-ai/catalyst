/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/room.aurora.yaml
 */
import { ApiProperty } from '@nestjs/swagger';

export class ProductionPlanningUpdateRoomByIdDto {
  @ApiProperty({
    type: String,
    description: 'UUID for room',
  })
  id: string;

  @ApiProperty({
    type: String,
    description: 'Room name',
  })
  name?: string;

  @ApiProperty({
    type: String,
    description: 'UUID for production center that the room belongs to',
    example: 'ab29e897-5286-56a9-b9be-125c0c7060f1',
  })
  productionCenterId?: string;
}
