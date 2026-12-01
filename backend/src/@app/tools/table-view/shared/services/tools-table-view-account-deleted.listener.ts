import { ToolsDrizzleTableViewRepository } from '@app/tools/table-view/infrastructure/drizzle/tools-drizzle-table-view.repository.js';
import { Injectable } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';

// Typed locally: importing the `iam` event contract from `@app/iam` is a cross-BC import (HR-BRIDGES-004).
interface IamAccountDeletedDomainEvent {
  payload: { id: string };
  meta: Record<string, unknown>;
}

/**
 * Cleans the views of a deleted account: its personal and default views are deleted, its shared
 * views stay with no owner (and stay visible to their tenant, editable only by `iam.sudo`). A
 * foreign key could not do both, since one action per FK cannot cascade some rows and null others.
 *
 * Fire-and-forget and outside the delete transaction: if this fails after the account is gone, the
 * personal views stay orphaned and invisible (their owner can no longer sign in) and the event
 * loader logs the failure, so there is no `try/catch` here.
 *
 * @rule BR-TOOLS-TABLE-VIEW-005
 */
@Injectable()
export class ToolsTableViewAccountDeletedListener {
  constructor(private readonly repository: ToolsDrizzleTableViewRepository) {}

  @OnEvent('iam.account.deleted')
  async main(event: IamAccountDeletedDomainEvent): Promise<void> {
    const { id } = event.payload;

    await this.repository.delete({
      queryStatement: {
        where: { and: [{ ownerAccountId: { eq: id } }, { isShared: { eq: false } }] },
      },
    });

    await this.repository.update(
      { ownerAccountId: null },
      {
        queryStatement: {
          where: { and: [{ ownerAccountId: { eq: id } }, { isShared: { eq: true } }] },
        },
      },
    );
  }
}
