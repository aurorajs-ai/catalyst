/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/room.aurora.yaml
 */
import { ProductionPlanningProductionCenterDto } from '@api/production-planning/production-center/index.js';
import { WrapperType } from '@aurorajs.dev/core-back';
import { ApiProperty } from '@nestjs/swagger';

export class ProductionPlanningRoomDto {
  @ApiProperty({
    type: String,
    description: 'UUID for room',
  })
  id: string;

  @ApiProperty({
    type: Number,
    description: 'rowId [input here api field description]',
  })
  rowId: number;

  @ApiProperty({
    type: String,
    description: 'Room name',
  })
  name: string;

  @ApiProperty({
    type: String,
    description: 'UUID for production center that the room belongs to',
    example: 'ab29e897-5286-56a9-b9be-125c0c7060f1',
  })
  productionCenterId: string;

  @ApiProperty({
    type: () => ProductionPlanningProductionCenterDto,
    description: 'ProductionPlanningProductionCenter [input here api field description]',
  })
  productionCenter?: WrapperType<ProductionPlanningProductionCenterDto>;

  @ApiProperty({
    type: String,
    description: 'Timestamp when the room was created',
  })
  createdAt?: string;

  @ApiProperty({
    type: String,
    description: 'Timestamp when the room was last updated',
  })
  updatedAt?: string;

  @ApiProperty({
    type: String,
    description: 'Timestamp when the room was deleted',
  })
  deletedAt?: string;
}
