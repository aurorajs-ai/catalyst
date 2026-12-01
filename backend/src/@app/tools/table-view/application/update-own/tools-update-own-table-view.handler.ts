/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/table-view.module.yaml
 */
import { ToolsTableView, ToolsUpdateOwnTableViewInput } from '@api/graphql.js';
import { ToolsUpdateOwnTableViewDto } from '@api/tools/table-view/index.js';
import { ToolsFindTableViewByIdService } from '@app/tools/table-view/application/find/tools-find-table-view-by-id.service.js';
import {
  toolsAssertTableViewName,
  toolsAssertTableViewReadPermission,
  toolsAssertTableViewShareable,
  toolsAssertTableViewState,
  toolsTableViewDefaultNotShareable,
  toolsTableViewForeignSharingChange,
  toolsTableViewNotFound,
  toolsTableViewOwnershipConstraint,
  type ToolsTableViewAccount,
} from '@app/tools/table-view/domain/index.js';
import { HandlerMeta, Obj } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { ToolsUpdateOwnTableViewService } from './tools-update-own-table-view.service.js';

type Sharing = Pick<ToolsTableView, 'isShared' | 'tenantId'>;

@Injectable()
export class ToolsUpdateOwnTableViewHandler {
  constructor(
    private readonly updateService: ToolsUpdateOwnTableViewService,
    private readonly findByIdService: ToolsFindTableViewByIdService,
  ) {}

  /**
   * @rule BR-TOOLS-TABLE-VIEW-001 — the read permission is checked against the stored tableId.
   * @rule BR-TOOLS-TABLE-VIEW-003 — only the owner edits; iam.sudo also edits shared views of others.
   */
  // No @ApplySchema: the payload is not aggregate-shaped, and only name, state, isShared and
  // tenantId are ever read from it, so a tableId, owner or default flag sent by the client is lost.
  async main(
    payload: ToolsUpdateOwnTableViewInput | ToolsUpdateOwnTableViewDto,
    account: ToolsTableViewAccount,
    handlerMeta?: HandlerMeta,
  ): Promise<ToolsTableView> {
    const constraint = toolsTableViewOwnershipConstraint(account);
    const existing = await this.findByIdService.main(payload.id, constraint, handlerMeta);

    // Not found covers a missing id and a view outside the caller's reach alike.
    if (!existing) throw toolsTableViewNotFound(payload.id);

    toolsAssertTableViewReadPermission(account, existing.tableId);

    if (payload.name !== undefined) toolsAssertTableViewName(payload.name);
    if (payload.state !== undefined) toolsAssertTableViewState(payload.state);

    const sharing =
      existing.ownerAccountId === account.id
        ? this.resolveOwnerSharing(payload, existing, account)
        : this.assertForeignSharingUnchanged(payload, existing);

    const target = {
      name: payload.name ?? existing.name,
      state: payload.state ?? existing.state,
      ...sharing,
    };

    // HR-PERSISTENCE-001: the jsonb `state` is one column, emitted whole when it changes.
    const delta = Obj.diffAtomic(target, {
      name: existing.name,
      state: existing.state,
      isShared: existing.isShared,
      tenantId: existing.tenantId,
    });

    if (Object.keys(delta).length > 0) {
      await this.updateService.main({ ...delta, id: existing.id }, constraint, handlerMeta);
    }

    return await this.findByIdService.main(existing.id, constraint, handlerMeta);
  }

  /**
   * The owner shares, moves or unshares its own view. Unsharing clears the tenant whatever the
   * payload says. The share permission and the direct-tenant rule apply only when the view becomes
   * shared or changes tenant: renaming an already shared view needs neither again.
   *
   * @rule BR-TOOLS-TABLE-VIEW-002
   * @rule BR-TOOLS-TABLE-VIEW-004 — the default view is never shared.
   */
  private resolveOwnerSharing(
    payload: ToolsUpdateOwnTableViewInput | ToolsUpdateOwnTableViewDto,
    existing: ToolsTableView,
    account: ToolsTableViewAccount,
  ): Sharing {
    const isShared = payload.isShared ?? existing.isShared;

    if (!isShared) return { isShared: false, tenantId: null };

    if (existing.isDefault) throw toolsTableViewDefaultNotShareable();

    const tenantId = payload.tenantId ?? existing.tenantId;

    if (!existing.isShared || tenantId !== existing.tenantId) {
      toolsAssertTableViewShareable(account, tenantId);
    }

    return { isShared: true, tenantId };
  }

  /**
   * `iam.sudo` acting on a shared view of someone else changes only name and state: it cannot pick
   * a tenant for another account's view, and an ownerless view has nobody to unshare it to.
   *
   * @rule BR-TOOLS-TABLE-VIEW-003
   */
  private assertForeignSharingUnchanged(
    payload: ToolsUpdateOwnTableViewInput | ToolsUpdateOwnTableViewDto,
    existing: ToolsTableView,
  ): Sharing {
    const changesShared = payload.isShared != null && payload.isShared !== existing.isShared;
    const changesTenant = payload.tenantId !== undefined && payload.tenantId !== existing.tenantId;

    if (changesShared || changesTenant) throw toolsTableViewForeignSharingChange();

    return { isShared: existing.isShared, tenantId: existing.tenantId };
  }
}
