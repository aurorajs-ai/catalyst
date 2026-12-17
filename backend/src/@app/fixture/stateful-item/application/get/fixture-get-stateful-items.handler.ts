/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/stateful-item.module.yaml
 */
import { FixtureStatefulItem } from '@api/graphql.js';
import { FixtureGetStatefulItemsService } from '@app/fixture/stateful-item/application/get/fixture-get-stateful-items.service.js';
import { FixtureStatefulItemFieldSchema } from '@app/fixture/stateful-item/domain/index.js';
import { fixtureSignStatefulItemPhotoUrl } from '@app/fixture/stateful-item/shared/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import {
  IStorageAccountSignedUrl,
  STORAGE_ACCOUNT_SIGNED_URL,
} from '@bridges/storage-account/signed-url/index.js';
import { Inject, Injectable } from '@nestjs/common';

@Injectable()
export class FixtureGetStatefulItemsHandler {
  constructor(
    private readonly getService: FixtureGetStatefulItemsService,
    // #region customizations
    @Inject(STORAGE_ACCOUNT_SIGNED_URL)
    private readonly signedUrl: IStorageAccountSignedUrl,
    // #endregion
  ) {}

  @Format(FixtureStatefulItemFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<FixtureStatefulItem[]> {
    const statefulItems = await this.getService.main(queryStatement, constraint, handlerMeta);

    // #region customizations
    // The persisted `photo.url` is UNSIGNED: every read signs it, fail-closed.
    return statefulItems.map((statefulItem) =>
      fixtureSignStatefulItemPhotoUrl(statefulItem, this.signedUrl),
    );
    // #endregion
  }
}
