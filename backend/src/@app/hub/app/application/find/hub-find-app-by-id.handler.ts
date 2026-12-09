/**
 * @aurora-catalyst-generated
 * @source blueprint/hub/app.module.yaml
 *
 * SECURITY DIVERGENCE — do NOT remove this block on regeneration.
 * hubFindAppById is a hub/app read path, same as hubGetApps — it must uniformly
 * apply hubSanitizeEagerLoads() (shared at @app/hub/app/shared) to `constraint` so
 * a client cannot eager-load OAuthApplication through this path either
 * (F3 security review, ITEM 2).
 */
import { HubApp } from '@api/graphql.js';
import { HubFindAppByIdService } from '@app/hub/app/application/find/hub-find-app-by-id.service.js';
import { HubAppFieldSchema } from '@app/hub/app/domain/index.js';
import { hubAssertNoAccountsReference, hubSanitizeEagerLoads } from '@app/hub/app/shared/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class HubFindAppByIdHandler {
  constructor(private readonly findByIdService: HubFindAppByIdService) {}

  @Format(HubAppFieldSchema)
  async main(id: string, constraint?: QueryStatement, handlerMeta?: HandlerMeta): Promise<HubApp> {
    // Reject before sanitizing: a reference to `accounts` is an EXISTS oracle over IamAccount.
    hubAssertNoAccountsReference(constraint);

    const app = await this.findByIdService.main(id, hubSanitizeEagerLoads(constraint), handlerMeta);

    if (!app) {
      throw new NotFoundException(`HubApp with id: ${id}, not found`);
    }

    return app;
  }
}
