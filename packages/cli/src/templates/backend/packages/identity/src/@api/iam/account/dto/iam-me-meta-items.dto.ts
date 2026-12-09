import { ApiProperty } from '@nestjs/swagger';

/**
 * Narrow REST body of the owner's meta-list writes. It declares only the key and the items: an id,
 * a `meta` or any other key the body carries is dropped, never forwarded.
 */
export class IamMeMetaItemsDto {
  @ApiProperty({
    type: String,
    example: 'tours',
    description: 'Key of the `meta` list; it must be in the owner-writable catalog.',
  })
  key: string;

  @ApiProperty({
    oneOf: [{ type: 'string' }, { type: 'object' }, { type: 'array', items: {} }],
    example: ['iam.account.list'],
    description: 'One item or a list of items; every item must pass the validator of the key.',
  })
  items: unknown;
}
