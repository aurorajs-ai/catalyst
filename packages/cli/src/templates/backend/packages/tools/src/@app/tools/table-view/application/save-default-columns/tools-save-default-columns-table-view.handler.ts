/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/table-view.module.yaml
 */
import { ToolsSaveDefaultColumnsInput, ToolsTableView } from '@api/graphql.js';
import { ToolsSaveDefaultColumnsDto } from '@api/tools/table-view/index.js';
import { ToolsFindTableViewByIdService } from '@app/tools/table-view/application/find/tools-find-table-view-by-id.service.js';
import {
  toolsAssertTableViewReadPermission,
  toolsAssertTableViewState,
  type ToolsTableViewAccount,
} from '@app/tools/table-view/domain/index.js';
import { HandlerMeta, uuid } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { ToolsSaveDefaultColumnsTableViewService } from './tools-save-default-columns-table-view.service.js';

@Injectable()
export class ToolsSaveDefaultColumnsTableViewHandler {
  constructor(
    private readonly saveService: ToolsSaveDefaultColumnsTableViewService,
    private readonly findByIdService: ToolsFindTableViewByIdService,
  ) {}

  /**
   * @rule BR-TOOLS-TABLE-VIEW-001 — the read permission of the list is derived from the tableId.
   * @rule BR-TOOLS-TABLE-VIEW-004 — one default view per account and tableId, columns only.
   */
  // No @ApplySchema: the payload is not aggregate-shaped, and `columns` is validated as the
  // `columns` part of a view state.
  async main(
    payload: ToolsSaveDefaultColumnsInput | ToolsSaveDefaultColumnsDto,
    account: ToolsTableViewAccount,
    handlerMeta?: HandlerMeta,
  ): Promise<ToolsTableView> {
    const { tableId, columns } = payload;

    toolsAssertTableViewReadPermission(account, tableId);
    toolsAssertTableViewState({ columns });

    // Same account and tableId, same id: concurrent saves land on one row.
    const id = uuid(`tools.tableView.default:${account.id}:${tableId}`);
    const existing = await this.findByIdService.main(id, undefined, handlerMeta);
    const { filter, sort } = existing?.state ?? {};

    await this.saveService.main(
      {
        id,
        tableId,
        name: 'default',
        ownerAccountId: account.id,
        isShared: false,
        tenantId: null,
        isDefault: true,
        // Only the columns are the default view's own; the filter and sort of an existing row stay.
        state: {
          ...(filter !== undefined && { filter }),
          ...(sort !== undefined && { sort }),
          columns,
        },
      },
      handlerMeta,
    );

    return await this.findByIdService.main(id, undefined, handlerMeta);
  }
}
