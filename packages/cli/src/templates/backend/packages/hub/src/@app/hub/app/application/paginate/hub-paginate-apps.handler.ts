/**
 * @aurora-catalyst-generated
 * @source blueprint/hub/app.module.yaml
 *
 * SECURITY DIVERGENCE — do NOT remove this block on regeneration.
 * hubPaginateApps is a hub/app read path, same as hubGetApps — it must uniformly
 * apply hubSanitizeEagerLoads() (shared at @app/hub/app/shared) so a client
 * cannot eager-load OAuthApplication through this path either
 * (F3 security review, ITEM 2).
 */
import { Pagination } from '@api/graphql.js';
import { HubPaginateAppsService } from '@app/hub/app/application/paginate/hub-paginate-apps.service.js';
import { HubAppFieldSchema } from '@app/hub/app/domain/index.js';
import { hubAssertNoAccountsReference, hubSanitizeEagerLoads } from '@app/hub/app/shared/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class HubPaginateAppsHandler {
  constructor(private readonly paginateService: HubPaginateAppsService) {}

  @Format(HubAppFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<Pagination> {
    // Reject before sanitizing: a reference to `accounts` is an EXISTS oracle over IamAccount.
    hubAssertNoAccountsReference(queryStatement);
    hubAssertNoAccountsReference(constraint);

    return await this.paginateService.main(
      hubSanitizeEagerLoads(queryStatement),
      hubSanitizeEagerLoads(constraint),
      handlerMeta,
    );
  }
}
