/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/table-view.module.yaml
 */
import { ToolsCreateOwnTableViewInput, ToolsTableView } from '@api/graphql.js';
import { ToolsCreateOwnTableViewDto } from '@api/tools/table-view/index.js';
import { ToolsFindTableViewByIdService } from '@app/tools/table-view/application/find/tools-find-table-view-by-id.service.js';
import {
  toolsAssertTableViewName,
  toolsAssertTableViewReadPermission,
  toolsAssertTableViewShareable,
  toolsAssertTableViewState,
  type ToolsTableViewAccount,
} from '@app/tools/table-view/domain/index.js';
import { HandlerMeta, uuid } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { ToolsCreateOwnTableViewService } from './tools-create-own-table-view.service.js';

@Injectable()
export class ToolsCreateOwnTableViewHandler {
  constructor(
    private readonly createService: ToolsCreateOwnTableViewService,
    private readonly findByIdService: ToolsFindTableViewByIdService,
  ) {}

  /**
   * @rule BR-TOOLS-TABLE-VIEW-001 — the read permission of the list is derived from the tableId.
   * @rule BR-TOOLS-TABLE-VIEW-002 — sharing needs the global permission and a direct tenant of the owner.
   * @rule BR-TOOLS-TABLE-VIEW-004 — a created view is never the default one.
   */
  // No @ApplySchema: the payload is not aggregate-shaped (no id, no owner, no default flag) and
  // every field is validated here. The stored row is built field by field, so an owner, id or
  // isDefault sent by the client never reaches it.
  async main(
    payload: ToolsCreateOwnTableViewInput | ToolsCreateOwnTableViewDto,
    account: ToolsTableViewAccount,
    handlerMeta?: HandlerMeta,
  ): Promise<ToolsTableView> {
    const { tableId, name, state } = payload;
    const isShared = payload.isShared === true;

    toolsAssertTableViewReadPermission(account, tableId);
    toolsAssertTableViewName(name);
    toolsAssertTableViewState(state);

    if (isShared) toolsAssertTableViewShareable(account, payload.tenantId);

    const id = uuid();

    await this.createService.main(
      {
        id,
        tableId,
        name,
        ownerAccountId: account.id,
        isShared,
        tenantId: isShared ? payload.tenantId : null,
        isDefault: false,
        state,
      },
      handlerMeta,
    );

    return await this.findByIdService.main(id, undefined, handlerMeta);
  }
}
