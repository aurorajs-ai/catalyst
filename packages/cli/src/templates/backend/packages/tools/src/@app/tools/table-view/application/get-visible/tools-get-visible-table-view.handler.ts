/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/table-view.module.yaml
 */
import { ToolsTableView } from '@api/graphql.js';
import { ToolsGetTableViewsService } from '@app/tools/table-view/application/get/tools-get-table-views.service.js';
import {
  toolsAssertTableViewReadPermission,
  type ToolsTableViewAccount,
} from '@app/tools/table-view/domain/index.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ToolsGetVisibleTableViewHandler {
  constructor(private readonly getService: ToolsGetTableViewsService) {}

  /**
   * Views of one `tableId` the account may see: its own personal views plus the shared views of its
   * direct tenants and their ancestors. The statement is built here from the principal, never from
   * the client, and nothing filters the rows afterwards. With no tenant at all the shared branch is
   * left out (fail-closed): the account sees only its own personal views.
   *
   * @rule BR-TOOLS-TABLE-VIEW-001
   */
  async main(
    tableId: string,
    account: ToolsTableViewAccount,
    handlerMeta?: HandlerMeta,
  ): Promise<ToolsTableView[]> {
    toolsAssertTableViewReadPermission(account, tableId);

    // Direct tenants, never `dTenants`: descendants must not widen what a view is shared with.
    const sharedTenantIds = [
      ...new Set([...account.tenants.map((tenant) => tenant.id), ...account.dAncestorTenants]),
    ];

    const visibility: QueryStatement['where'][] = [
      { and: [{ isShared: { eq: false } }, { ownerAccountId: { eq: account.id } }] },
    ];

    if (sharedTenantIds.length > 0) {
      visibility.push({
        and: [{ isShared: { eq: true } }, { tenantId: { in: sharedTenantIds } }],
      });
    }

    return await this.getService.main(
      {
        where: { and: [{ tableId: { eq: tableId } }, { or: visibility }] },
        order: [
          { field: 'isDefault', dir: 'desc' },
          { field: 'name', dir: 'asc' },
        ],
      },
      undefined,
      handlerMeta,
    );
  }
}
