/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/stateful-item.module.yaml
 */
import { FixtureStatefulItem } from '@api/graphql.js';
import { FixtureFindStatefulItemService } from '@app/fixture/stateful-item/application/find/fixture-find-stateful-item.service.js';
import { FixtureStatefulItemFieldSchema } from '@app/fixture/stateful-item/domain/index.js';
import { fixtureSignStatefulItemPhotoUrl } from '@app/fixture/stateful-item/shared/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import {
  IStorageAccountSignedUrl,
  STORAGE_ACCOUNT_SIGNED_URL,
} from '@bridges/storage-account/signed-url/index.js';
import { Inject, Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class FixtureFindStatefulItemHandler {
  constructor(
    private readonly findService: FixtureFindStatefulItemService,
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
  ): Promise<FixtureStatefulItem> {
    const statefulItem = await this.findService.main(queryStatement, constraint, handlerMeta);

    if (!statefulItem) {
      throw new NotFoundException(`FixtureStatefulItem not found`);
    }

    // #region customizations
    // The persisted `photo.url` is UNSIGNED: every read signs it, fail-closed.
    return fixtureSignStatefulItemPhotoUrl(statefulItem, this.signedUrl);
    // #endregion
  }
}
