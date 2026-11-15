import { ToolsGetAssistantUsagePoliciesService } from '@app/tools/assistant-usage-policy/index.js';
import { ToolsKeyValueConfigService } from '@app/tools/key-value/shared/services/index.js';
import { Injectable } from '@nestjs/common';
import { ToolsDrizzleAssistantUsageRepository } from '../../infrastructure/drizzle/tools-drizzle-assistant-usage.repository.js';
import { ToolsFindAssistantUsageService } from '../find/tools-find-assistant-usage.service.js';
import { ToolsSumAssistantUsageService } from '../sum/tools-sum-assistant-usage.service.js';

export const ASSISTANT_QUOTA_VERDICT = {
  ALLOWED: 'ALLOWED',
  DISABLED: 'DISABLED',
  GLOBAL_CAP: 'GLOBAL_CAP',
  ACCOUNT_LIMIT: 'ACCOUNT_LIMIT',
} as const;

export type AssistantQuotaVerdict =
  (typeof ASSISTANT_QUOTA_VERDICT)[keyof typeof ASSISTANT_QUOTA_VERDICT];

// Calendar month in UTC (`YYYY-MM`): a new month starts a new ledger row, so nothing is reset.
const currentPeriod = (): string => new Date().toISOString().slice(0, 7);

const KEY_IS_ENABLED = 'tools.assistant.isEnabled';
const KEY_MONTHLY_TOKEN_CAP = 'tools.assistant.monthlyTokenCap';

/**
 * Decides, before the provider is called, whether an account may spend tokens on the assistant now.
 * The check is not a reservation: calls that start below a limit all run, so the overshoot is at
 * most one call per concurrent request (accepted, design D3).
 */
@Injectable()
export class ToolsAssistantQuotaService {
  constructor(
    private readonly keyValueConfig: ToolsKeyValueConfigService,
    private readonly sumService: ToolsSumAssistantUsageService,
    private readonly findService: ToolsFindAssistantUsageService,
    private readonly policiesService: ToolsGetAssistantUsagePoliciesService,
    private readonly repository: ToolsDrizzleAssistantUsageRepository,
  ) {}

  /**
   * Order: switch, global cap, account limit. A null cap means no global cap and an account with no
   * role policy has no account limit: the configuration declares, the framework does not invent one.
   * A cap or a limit of 0 blocks from the first token.
   *
   * @rule BR-TOOLS-ASSISTANT-USAGE-001 — reaching the account limit or the global cap refuses the
   *   question before the provider is called.
   * @rule BR-TOOLS-ASSISTANT-USAGE-POLICY-001 — the effective limit is the highest among the
   *   policies of the account's roles; a role without a policy contributes none.
   */
  async check(principal: { accountId: string; roleIds: string[] }): Promise<AssistantQuotaVerdict> {
    if ((await this.keyValueConfig.getKeyValue(KEY_IS_ENABLED)) !== true) {
      return ASSISTANT_QUOTA_VERDICT.DISABLED;
    }

    const period = currentPeriod();

    const cap = await this.keyValueConfig.getKeyValue(KEY_MONTHLY_TOKEN_CAP);
    if (cap !== null && cap !== undefined && (await this.monthTotal(period)) >= Number(cap)) {
      return ASSISTANT_QUOTA_VERDICT.GLOBAL_CAP;
    }

    const limit = await this.effectiveLimit(principal.roleIds);
    if (limit !== null && (await this.accountTotal(principal.accountId, period)) >= limit) {
      return ASSISTANT_QUOTA_VERDICT.ACCOUNT_LIMIT;
    }

    return ASSISTANT_QUOTA_VERDICT.ALLOWED;
  }

  /**
   * Adds the tokens of one call to the account's row of the current month, in one atomic statement.
   *
   * @rule BR-TOOLS-ASSISTANT-USAGE-001 — every call that reached the provider is recorded, whether
   *   it answered or declined.
   */
  async record(
    account: { id: string; username: string },
    usage: { inputTokens: number; outputTokens: number },
  ): Promise<void> {
    await this.repository.increment({
      accountId: account.id,
      accountUsername: account.username,
      period: currentPeriod(),
      ...usage,
    });
  }

  private async monthTotal(period: string): Promise<number> {
    const where = { where: { period: { eq: period } } };
    const [input, output] = await Promise.all([
      this.sumService.main('inputTokens', where),
      this.sumService.main('outputTokens', where),
    ]);

    return Number(input ?? 0) + Number(output ?? 0);
  }

  private async accountTotal(accountId: string, period: string): Promise<number> {
    const row = await this.findService.main({
      where: { accountId: { eq: accountId }, period: { eq: period } },
    });

    return row ? Number(row.inputTokens) + Number(row.outputTokens) : 0;
  }

  private async effectiveLimit(roleIds: string[]): Promise<number | null> {
    if (roleIds.length === 0) return null;

    const policies = await this.policiesService.main({
      where: { roleId: { in: roleIds } },
    });

    return policies.length === 0
      ? null
      : Math.max(...policies.map((policy) => policy.monthlyTokenLimit));
  }
}
