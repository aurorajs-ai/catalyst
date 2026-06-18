/**
 * @aurora-catalyst-generated
 * @source cliter/dashboard/layout.aurora.yaml
 *
 * MANUALLY MAINTAINED — hand-written body implementing the my-layout business logic.
 * Re-apply after regen: currentAccount injection, account-scoped query, include items.
 *
 * Design: accountId is resolved exclusively from the JWT principal (@CurrentAccount())
 * passed in as a plain string. No cross-BC read into iam (HR-BRIDGES-001 not triggered).
 */
import { DashboardLayout } from '@api/graphql';
import { DashboardFindLayoutService } from '@app/dashboard/layout';
import { HandlerMeta } from '@aurorajs.dev/core-back';
import { Operator } from '@aurorajs.dev/core-common';
import { Injectable } from '@nestjs/common';

@Injectable()
export class DashboardMyLayoutLayoutHandler {
  constructor(private readonly findLayoutService: DashboardFindLayoutService) {}

  async main(accountId: string, handlerMeta?: HandlerMeta): Promise<DashboardLayout | null> {
    const layout = await this.findLayoutService.main(
      {
        where: {
          accountId: { [Operator.eq]: accountId },
          // Defense in depth: only the per-user layout (roleId null) belongs to a principal.
          // Aligns this read with the save-my-layout resolution and prepares for the future
          // role-template story, where roleId-owned layouts must NOT leak into a user's read.
          roleId: { [Operator.is]: null },
        },
        include: [{ association: 'items' }],
      },
      undefined,
      handlerMeta,
    );

    return layout ?? null;
  }
}
