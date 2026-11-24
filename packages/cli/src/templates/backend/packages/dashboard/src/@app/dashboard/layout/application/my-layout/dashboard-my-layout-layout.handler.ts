/**
 * @aurora-catalyst-generated
 * @source blueprint/dashboard/layout.module.yaml
 *
 * MANUALLY MAINTAINED — hand-written body implementing the my-layout business logic.
 * Re-apply after regen: currentAccount injection, account-scoped query, relations.items load.
 *
 * Design: accountId is resolved exclusively from the JWT principal (@CurrentAccount())
 * passed in as a plain string. No cross-BC read into iam (HR-BRIDGES-002 not triggered).
 */
import { DashboardLayout } from '@api/graphql.js';
import { DashboardFindLayoutService } from '@app/dashboard/layout/application/find/dashboard-find-layout.service.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class DashboardMyLayoutLayoutHandler {
  constructor(private readonly findLayoutService: DashboardFindLayoutService) {}

  async main(accountId: string, handlerMeta?: HandlerMeta): Promise<DashboardLayout | null> {
    // Aurora Query DSL (F3 Drizzle port): leaf comparisons + relations block.
    const layout = await this.findLayoutService.main(
      {
        where: {
          accountId: { eq: accountId },
          // Defense in depth (@rule BR-DASHBOARD-LAYOUT-001 — account XOR role):
          // only the per-user layout (roleId null) belongs to a principal. Aligns
          // this read with the save-my-layout resolution and prepares for the future
          // role-template story, where roleId-owned layouts must NOT leak into a user's read.
          roleId: { isNull: true },
        },
        relations: { items: true },
      } satisfies QueryStatement,
      undefined,
      handlerMeta,
    );

    return layout ?? null;
  }
}
