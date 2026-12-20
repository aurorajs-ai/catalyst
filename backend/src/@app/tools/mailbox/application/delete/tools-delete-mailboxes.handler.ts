/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/mailbox.module.yaml
 */
import { ToolsMailbox } from '@api/graphql.js';
import { ToolsDeleteMailboxesService } from '@app/tools/mailbox/application/delete/tools-delete-mailboxes.service.js';
import { ToolsGetMailboxesService } from '@app/tools/mailbox/application/get/tools-get-mailboxes.service.js';
import { ToolsMailboxFieldSchema } from '@app/tools/mailbox/domain/index.js';
import { toolsMailboxTranslateDeleteError } from '@app/tools/mailbox/shared/functions/index.js';
import { EmitEvent, Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class ToolsDeleteMailboxesHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly deleteService: ToolsDeleteMailboxesService,
    private readonly getService: ToolsGetMailboxesService,
  ) {}

  @EmitEvent('tools.mailbox.deleted')
  @Format(ToolsMailboxFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ToolsMailbox[]> {
    // The DELETE removes every row matching `where` and ignores `limit`, `offset`, `order` and
    // `aggregation`: the rows returned and emitted must be those same rows. The read keeps `where`
    // and `relations` only (`relations` loads children and never removes a parent row), and sets
    // each only when present: the Query DSL validator rejects a key holding `undefined`, and a
    // bulk delete without `where` must reach the repository's 400, not that validator's 500.
    const mailboxes = await this.getService.main(
      {
        ...(queryStatement?.where && { where: queryStatement.where }),
        ...(queryStatement?.relations && { relations: queryStatement.relations }),
      },
      {
        ...(constraint?.where && { where: constraint.where }),
        ...(constraint?.relations && { relations: constraint.relations }),
      },
      handlerMeta,
    );

    // #region customizations
    try {
      await this.deleteService.main(queryStatement, constraint, handlerMeta);
    } catch (error) {
      throw toolsMailboxTranslateDeleteError(error);
    }
    // #endregion

    return mailboxes;
  }
}
