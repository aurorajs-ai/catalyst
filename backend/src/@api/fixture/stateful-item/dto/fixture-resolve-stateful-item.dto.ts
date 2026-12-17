import { ApiProperty } from '@nestjs/swagger';

/**
 * Body of the resolve operation over REST (multipart/form-data). Hand-written: the scaffold reuses
 * the update DTO, which has neither the quantity nor the file. The state is never sent, the handler
 * reads the one stored on the item.
 */
export class FixtureResolveStatefulItemDto {
  @ApiProperty({ type: String, description: 'Identifier of the fixture item to resolve.' })
  id: string;

  @ApiProperty({ type: Number, description: 'Positive whole quantity.' })
  quantity: number;

  @ApiProperty({
    type: 'string',
    format: 'binary',
    description: 'Photo of the item: JPEG, PNG or WebP, at most 10 MB.',
  })
  photo: unknown;
}
