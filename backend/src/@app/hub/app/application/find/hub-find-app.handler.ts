/**
 * @aurora-catalyst-generated
 * @source cliter/hub/app.aurora.yaml
 *
 * SECURITY DIVERGENCE — do NOT remove this block on regeneration.
 * hubFindApp is a hub/app read path, same as hubGetApps — it must uniformly apply
 * hubSanitizeEagerLoads() (shared at @app/hub/app/shared) so a client cannot
 * eager-load OAuthApplication through this path either (F3 security review, ITEM 2).
 */
import { HubApp } from '@api/graphql';
import { HubFindAppService } from '@app/hub/app/application/find/hub-find-app.service';
import { HubAppFieldSchema } from '@app/hub/app/domain';
import { hubAssertNoAccountsReference, hubSanitizeEagerLoads } from '@app/hub/app/shared';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class HubFindAppHandler {
  constructor(private readonly findService: HubFindAppService) {}

  @Format(HubAppFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<HubApp> {
    // Reject before sanitizing: a reference to `accounts` is an EXISTS oracle over IamAccount.
    hubAssertNoAccountsReference(queryStatement);
    hubAssertNoAccountsReference(constraint);

    const app = await this.findService.main(
      hubSanitizeEagerLoads(queryStatement),
      hubSanitizeEagerLoads(constraint),
      handlerMeta,
    );

    if (!app) {
      throw new NotFoundException(`HubApp not found`);
    }

    return app;
  }
}
