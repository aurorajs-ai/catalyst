/**
 * @aurora-catalyst-generated
 * @source blueprint/hub/app-account.module.yaml
 */
import { HubAppDto } from '@api/hub/app/index.js';
import { IamAccountDto } from '@api/iam/account/index.js';
import { WrapperType } from '@aurorajs.dev/core-back';
import { ApiProperty } from '@nestjs/swagger';

export class HubAppAccountDto {
  @ApiProperty({
    type: String,
    description:
      'Foreign-key reference to the HubApp this preference row belongs to. Composite PK together with accountId. avoidConstraint mirrors HubApp.applicationId convention for cross-BC decoupling.',
    example: '50c22f8b-a708-52a8-997f-ab3a583da759',
  })
  appId: string;

  @ApiProperty({
    type: () => HubAppDto,
    description: 'HubApp [input here api field description]',
  })
  app?: WrapperType<HubAppDto>;

  @ApiProperty({
    type: String,
    description:
      'Foreign-key reference to the IamAccount that owns this preference. Composite PK together with appId. avoidConstraint because IamAccount lives in the iam bounded context; the account is always resolved from the JWT principal, never from the wire.',
    example: '2416bff4-0667-5c51-bfa8-728f9a07454f',
  })
  accountId: string;

  @ApiProperty({
    type: () => IamAccountDto,
    description: 'IamAccount [input here api field description]',
  })
  account?: WrapperType<IamAccountDto>;

  @ApiProperty({
    type: Boolean,
    description:
      'Whether the account has marked this app as a favorite. Defaults to false on lazy upsert when the first interaction is a drag-and-drop reorder (not a star). Flipped by toggle-favorite; never deleted.',
  })
  isFavorite: boolean;

  @ApiProperty({
    type: Number,
    description:
      "Canonical desktop column position for this app in the account's launchpad grid — the ONLY horizontal position state. Favorites (isFavorite=true) live in the single-row dock: x = dock order (left-to-right), y is always 0. Non-favorites live in the 2D all-apps grid (grid-fixed, float:false / gravity — tiles pack toward the top-left, NO gaps): x is the column position. Null means the account has never placed the tile; the frontend falls back to flow placement within the group.",
  })
  x?: number;

  @ApiProperty({
    type: Number,
    description:
      "Canonical desktop row position for this app in the account's launchpad grid — the ONLY vertical position state. Favorites (isFavorite=true) always have y=0 (single-row dock). Non-favorites have a row position in the 2D all-apps grid (grid-fixed, float:false / gravity — tiles pack upward, NO gaps above a tile). Null means the account has never placed the tile; the frontend falls back to flow placement within the group.",
  })
  y?: number;
}
