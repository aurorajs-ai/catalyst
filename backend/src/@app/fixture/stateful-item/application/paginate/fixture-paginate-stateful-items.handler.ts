/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/stateful-item.module.yaml
 */
import { Pagination } from '@api/graphql.js';
import { FixturePaginateStatefulItemsService } from '@app/fixture/stateful-item/application/paginate/fixture-paginate-stateful-items.service.js';
import { FixtureStatefulItemFieldSchema } from '@app/fixture/stateful-item/domain/index.js';
import { fixtureSignStatefulItemPhotoUrl } from '@app/fixture/stateful-item/shared/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import {
  IStorageAccountSignedUrl,
  STORAGE_ACCOUNT_SIGNED_URL,
} from '@bridges/storage-account/signed-url/index.js';
import { Inject, Injectable } from '@nestjs/common';

@Injectable()
export class FixturePaginateStatefulItemsHandler {
  constructor(
    private readonly paginateService: FixturePaginateStatefulItemsService,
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
  ): Promise<Pagination> {
    const pagination = await this.paginateService.main(queryStatement, constraint, handlerMeta);

    // #region customizations
    // The persisted `photo.url` is UNSIGNED: every read signs it, fail-closed.
    return {
      total: pagination.total,
      count: pagination.count,
      rows: pagination.rows.map((row) => fixtureSignStatefulItemPhotoUrl(row, this.signedUrl)),
    };
    // #endregion
  }
}
