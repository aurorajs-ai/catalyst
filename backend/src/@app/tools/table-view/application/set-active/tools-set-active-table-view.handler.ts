/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/table-view.module.yaml
 */
import { ToolsSetActiveTableViewInput, ToolsTableView } from '@api/graphql.js';
import { ToolsSetActiveTableViewDto } from '@api/tools/table-view/index.js';
import { ToolsFindTableViewByIdService } from '@app/tools/table-view/application/find/tools-find-table-view-by-id.service.js';
import {
  toolsAssertTableViewReadPermission,
  type ToolsTableViewAccount,
} from '@app/tools/table-view/domain/index.js';
import { HandlerMeta, uuid } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { ToolsSetActiveTableViewService } from './tools-set-active-table-view.service.js';

@Injectable()
export class ToolsSetActiveTableViewHandler {
  constructor(
    private readonly setActiveService: ToolsSetActiveTableViewService,
    private readonly findByIdService: ToolsFindTableViewByIdService,
  ) {}

  /**
   * @rule BR-TOOLS-TABLE-VIEW-001 — the read permission of the list is derived from the tableId.
   */
  // No @ApplySchema: the payload is not aggregate-shaped. `viewId` is not checked against the
  // visible views: the pointer lives in the caller's own row and the client resolves a stale one.
  async main(
    payload: ToolsSetActiveTableViewInput | ToolsSetActiveTableViewDto,
    account: ToolsTableViewAccount,
    handlerMeta?: HandlerMeta,
  ): Promise<ToolsTableView> {
    const { tableId, viewId } = payload;

    toolsAssertTableViewReadPermission(account, tableId);

    // Deterministic id: concurrent first writes converge on the account's one default row.
    const id = uuid(`tools.tableView.default:${account.id}:${tableId}`);

    await this.setActiveService.main(
      {
        id,
        tableId,
        name: 'default',
        ownerAccountId: account.id,
        isShared: false,
        tenantId: null,
        isDefault: true,
        // Insert value only: the default row holds just the pointer, so a conflict updates nothing else.
        state: {},
        activeViewId: viewId ?? null,
      },
      {
        ...handlerMeta,
        repositoryOptions: {
          ...handlerMeta?.repositoryOptions,
          conflictUpdateFields: ['activeViewId', 'updatedAt'],
        },
      },
    );

    return await this.findByIdService.main(id, undefined, handlerMeta);
  }
}
