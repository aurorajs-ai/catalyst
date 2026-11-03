import { Auth } from '@aurora/decorators/index.js';
// Sub-barrel import, not the '@aurora/modules' root barrel (HR-MODGRAPH-001): `domain/ports` is
// contracts-only.
import type { AuthenticatedAccount } from '@aurora/modules/authentication/domain/ports/index.js';
import { CurrentAccount } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { Args, Query, Resolver } from '@nestjs/graphql';
import { ManualSearchHandler, type ManualSearchResult } from '../application/index.js';

/** GraphQL transport of the manual search (`manualSearch`). Any authenticated account may call it. */
@Injectable()
@Resolver()
@Auth()
export class ManualSearchResolver {
  constructor(private readonly handler: ManualSearchHandler) {}

  @Query('manualSearch')
  manualSearch(
    @CurrentAccount() currentAccount: AuthenticatedAccount,
    @Args('lang') lang: string,
    @Args('query') query: string,
    @Args('isFailureLogged') isFailureLogged: boolean | null,
    @Args('route') route: string | null,
  ): Promise<ManualSearchResult[]> {
    return this.handler.main({
      lang,
      query,
      permissions: currentAccount.dPermissions.all,
      isFailureLogged: isFailureLogged ?? true,
      route: route ?? undefined,
    });
  }
}
