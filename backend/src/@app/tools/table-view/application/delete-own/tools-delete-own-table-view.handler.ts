/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/table-view.module.yaml
 */
import { ToolsFindTableViewByIdService } from '@app/tools/table-view/application/find/tools-find-table-view-by-id.service.js';
import {
  toolsAssertTableViewReadPermission,
  toolsTableViewNotFound,
  toolsTableViewOwnershipConstraint,
  type ToolsTableViewAccount,
} from '@app/tools/table-view/domain/index.js';
import { HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { ToolsDeleteOwnTableViewService } from './tools-delete-own-table-view.service.js';

@Injectable()
export class ToolsDeleteOwnTableViewHandler {
  constructor(
    private readonly deleteService: ToolsDeleteOwnTableViewService,
    private readonly findByIdService: ToolsFindTableViewByIdService,
  ) {}

  /**
   * @rule BR-TOOLS-TABLE-VIEW-001 — the read permission is checked against the stored tableId.
   * @rule BR-TOOLS-TABLE-VIEW-003 — only the owner deletes; iam.sudo also deletes shared views of others.
   */
  // The primitive id is the whole payload, so there is nothing for @ApplySchema to validate.
  async main(
    id: string,
    account: ToolsTableViewAccount,
    handlerMeta?: HandlerMeta,
  ): Promise<boolean> {
    const constraint = toolsTableViewOwnershipConstraint(account);
    const existing = await this.findByIdService.main(id, constraint, handlerMeta);

    // Not found covers a missing id and a view outside the caller's reach alike.
    if (!existing) throw toolsTableViewNotFound(id);

    toolsAssertTableViewReadPermission(account, existing.tableId);

    await this.deleteService.main(id, constraint, handlerMeta);

    return true;
  }
}
