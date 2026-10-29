import { Auth } from '@aurora/decorators/index.js';
// Sub-barrel import, not the '@aurora/modules' root barrel (HR-MODGRAPH-001): `domain/ports` is
// contracts-only.
import type { AuthenticatedAccount } from '@aurora/modules/authentication/domain/ports/index.js';
import { CurrentAccount } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { Args, Query, Resolver } from '@nestjs/graphql';
import { ManualFindIndexHandler, type ManualIndexChapter } from '../application/index.js';

/** GraphQL transport of the manual index (`manualIndex`). Any authenticated account may call it. */
@Injectable()
@Resolver()
@Auth()
export class ManualFindIndexResolver {
  constructor(private readonly handler: ManualFindIndexHandler) {}

  @Query('manualIndex')
  manualIndex(
    @CurrentAccount() currentAccount: AuthenticatedAccount,
    @Args('lang') lang: string,
  ): ManualIndexChapter[] {
    return this.handler.main({ lang, permissions: currentAccount.dPermissions.all });
  }
}
