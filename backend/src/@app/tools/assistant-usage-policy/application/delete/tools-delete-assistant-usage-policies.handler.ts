/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/assistant-usage-policy.module.yaml
 */
import { ToolsAssistantUsagePolicy } from '@api/graphql.js';
import { ToolsDeleteAssistantUsagePoliciesService } from '@app/tools/assistant-usage-policy/application/delete/tools-delete-assistant-usage-policies.service.js';
import { ToolsGetAssistantUsagePoliciesService } from '@app/tools/assistant-usage-policy/application/get/tools-get-assistant-usage-policies.service.js';
import { ToolsAssistantUsagePolicyFieldSchema } from '@app/tools/assistant-usage-policy/domain/index.js';
import { EmitEvent, Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class ToolsDeleteAssistantUsagePoliciesHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly deleteService: ToolsDeleteAssistantUsagePoliciesService,
    private readonly getService: ToolsGetAssistantUsagePoliciesService,
  ) {}

  @EmitEvent('tools.assistantUsagePolicy.deleted')
  @Format(ToolsAssistantUsagePolicyFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ToolsAssistantUsagePolicy[]> {
    // The DELETE removes every row matching `where` and ignores `limit`, `offset`, `order` and
    // `aggregation`: the rows returned and emitted must be those same rows. The read keeps `where`
    // and `relations` only (`relations` loads children and never removes a parent row), and sets
    // each only when present: the Query DSL validator rejects a key holding `undefined`, and a
    // bulk delete without `where` must reach the repository's 400, not that validator's 500.
    const assistantUsagePolicies = await this.getService.main(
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

    await this.deleteService.main(queryStatement, constraint, handlerMeta);

    return assistantUsagePolicies;
  }
}
