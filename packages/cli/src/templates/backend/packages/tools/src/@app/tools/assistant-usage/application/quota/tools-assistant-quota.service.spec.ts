import { ToolsGetAssistantUsagePoliciesService } from '@app/tools/assistant-usage-policy/index.js';
import { ToolsKeyValueConfigService } from '@app/tools/key-value/shared/services/index.js';
import { Test } from '@nestjs/testing';
import { ToolsDrizzleAssistantUsageRepository } from '../../infrastructure/drizzle/tools-drizzle-assistant-usage.repository.js';
import { ToolsFindAssistantUsageService } from '../find/tools-find-assistant-usage.service.js';
import { ToolsSumAssistantUsageService } from '../sum/tools-sum-assistant-usage.service.js';
import {
  ASSISTANT_QUOTA_VERDICT,
  ToolsAssistantQuotaService,
} from './tools-assistant-quota.service.js';

const ACCOUNT_ID = 'f47ac10b-58cc-4372-a567-0e02b2c3d479';
const ACCOUNT_USERNAME = 'maria.lopez';
const ROLE_A = '11111111-1111-4111-8111-111111111111';
const ROLE_B = '22222222-2222-4222-8222-222222222222';

describe('ToolsAssistantQuotaService', () => {
  let service: ToolsAssistantQuotaService;
  let keyValues: Record<string, unknown>;
  let monthTotals: { input: number; output: number };
  let accountRow: { inputTokens: number; outputTokens: number } | null;
  let policies: Array<{ roleId: string; monthlyTokenLimit: number }>;

  const sumService = { main: vi.fn() };
  const findService = { main: vi.fn() };
  const policiesService = { main: vi.fn() };
  const repository = { increment: vi.fn() };

  const check = (roleIds: string[] = [ROLE_A]) => service.check({ accountId: ACCOUNT_ID, roleIds });

  beforeEach(async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-10-30T10:00:00Z'));

    keyValues = {
      'tools.assistant.isEnabled': true,
      'tools.assistant.monthlyTokenCap': null,
    };
    monthTotals = { input: 0, output: 0 };
    accountRow = null;
    policies = [];

    sumService.main.mockImplementation(async (column: string) =>
      column === 'inputTokens' ? monthTotals.input : monthTotals.output,
    );
    findService.main.mockImplementation(async () => accountRow);
    policiesService.main.mockImplementation(async () => policies);

    const keyValueConfig = {
      getKeyValue: vi.fn(async (key: string) => keyValues[key] ?? null),
    };

    const moduleRef = await Test.createTestingModule({
      providers: [
        ToolsAssistantQuotaService,
        { provide: ToolsKeyValueConfigService, useValue: keyValueConfig },
        { provide: ToolsSumAssistantUsageService, useValue: sumService },
        { provide: ToolsFindAssistantUsageService, useValue: findService },
        { provide: ToolsGetAssistantUsagePoliciesService, useValue: policiesService },
        { provide: ToolsDrizzleAssistantUsageRepository, useValue: repository },
      ],
    }).compile();

    service = moduleRef.get(ToolsAssistantQuotaService);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  describe('switch', () => {
    it.each([
      ['null', null],
      ['false', false],
    ])('is DISABLED when the switch is %s, without reading consumption', async (_label, value) => {
      keyValues['tools.assistant.isEnabled'] = value;

      await expect(check()).resolves.toBe(ASSISTANT_QUOTA_VERDICT.DISABLED);
      expect(sumService.main).not.toHaveBeenCalled();
      expect(findService.main).not.toHaveBeenCalled();
    });
  });

  describe('global cap', () => {
    it('does not check the global total when the cap is null', async () => {
      monthTotals = { input: 9_000_000, output: 9_000_000 };

      await expect(check()).resolves.toBe(ASSISTANT_QUOTA_VERDICT.ALLOWED);
      expect(sumService.main).not.toHaveBeenCalled();
    });

    it('is GLOBAL_CAP when input plus output of the month reaches the cap', async () => {
      keyValues['tools.assistant.monthlyTokenCap'] = 1000;
      monthTotals = { input: 600, output: 400 };

      await expect(check()).resolves.toBe(ASSISTANT_QUOTA_VERDICT.GLOBAL_CAP);
    });

    it('is ALLOWED while the total is below the cap', async () => {
      keyValues['tools.assistant.monthlyTokenCap'] = 1000;
      monthTotals = { input: 600, output: 399 };

      await expect(check()).resolves.toBe(ASSISTANT_QUOTA_VERDICT.ALLOWED);
    });

    it('a cap of 0 blocks from the first token', async () => {
      keyValues['tools.assistant.monthlyTokenCap'] = 0;

      await expect(check()).resolves.toBe(ASSISTANT_QUOTA_VERDICT.GLOBAL_CAP);
    });

    it('wins over the account limit when both are reached', async () => {
      keyValues['tools.assistant.monthlyTokenCap'] = 100;
      monthTotals = { input: 100, output: 0 };
      policies = [{ roleId: ROLE_A, monthlyTokenLimit: 10 }];
      accountRow = { inputTokens: 50, outputTokens: 0 };

      await expect(check()).resolves.toBe(ASSISTANT_QUOTA_VERDICT.GLOBAL_CAP);
    });

    it('sums the current UTC month only', async () => {
      keyValues['tools.assistant.monthlyTokenCap'] = 1000;
      vi.setSystemTime(new Date('2026-10-31T23:59:59Z'));

      await check();

      for (const call of sumService.main.mock.calls) {
        expect(call[1]).toEqual({ where: { period: { eq: '2026-10' } } });
      }
      expect(sumService.main).toHaveBeenCalledTimes(2);
    });
  });

  describe('account limit', () => {
    it('does no per-account check when no role has a policy', async () => {
      accountRow = { inputTokens: 9_000_000, outputTokens: 0 };

      await expect(check()).resolves.toBe(ASSISTANT_QUOTA_VERDICT.ALLOWED);
      expect(findService.main).not.toHaveBeenCalled();
    });

    it('does not read policies for an account without roles', async () => {
      await expect(check([])).resolves.toBe(ASSISTANT_QUOTA_VERDICT.ALLOWED);
      expect(policiesService.main).not.toHaveBeenCalled();
    });

    it('reads the policies of the principal roles', async () => {
      await check([ROLE_A, ROLE_B]);

      expect(policiesService.main).toHaveBeenCalledWith({
        where: { roleId: { in: [ROLE_A, ROLE_B] } },
      });
    });

    it('uses the MAXIMUM limit among the policies of the roles', async () => {
      policies = [
        { roleId: ROLE_A, monthlyTokenLimit: 50_000 },
        { roleId: ROLE_B, monthlyTokenLimit: 200_000 },
      ];
      accountRow = { inputTokens: 100_000, outputTokens: 50_000 };

      await expect(check([ROLE_A, ROLE_B])).resolves.toBe(ASSISTANT_QUOTA_VERDICT.ALLOWED);
    });

    it('is ACCOUNT_LIMIT when the account reaches the effective limit', async () => {
      policies = [
        { roleId: ROLE_A, monthlyTokenLimit: 50_000 },
        { roleId: ROLE_B, monthlyTokenLimit: 200_000 },
      ];
      accountRow = { inputTokens: 150_000, outputTokens: 50_000 };

      await expect(check([ROLE_A, ROLE_B])).resolves.toBe(ASSISTANT_QUOTA_VERDICT.ACCOUNT_LIMIT);
    });

    it('is ALLOWED for an account with a policy and no consumption row this month', async () => {
      policies = [{ roleId: ROLE_A, monthlyTokenLimit: 50_000 }];
      accountRow = null;

      await expect(check()).resolves.toBe(ASSISTANT_QUOTA_VERDICT.ALLOWED);
    });

    it('a limit of 0 blocks the account from the first token', async () => {
      policies = [{ roleId: ROLE_A, monthlyTokenLimit: 0 }];
      accountRow = null;

      await expect(check()).resolves.toBe(ASSISTANT_QUOTA_VERDICT.ACCOUNT_LIMIT);
    });

    it('a role with limit 0 does not block an account whose other role has a higher limit', async () => {
      policies = [
        { roleId: ROLE_A, monthlyTokenLimit: 0 },
        { roleId: ROLE_B, monthlyTokenLimit: 1000 },
      ];

      await expect(check([ROLE_A, ROLE_B])).resolves.toBe(ASSISTANT_QUOTA_VERDICT.ALLOWED);
    });

    it('reads the row of the account and the current UTC month', async () => {
      policies = [{ roleId: ROLE_A, monthlyTokenLimit: 1000 }];

      await check();

      expect(findService.main).toHaveBeenCalledWith({
        where: { accountId: { eq: ACCOUNT_ID }, period: { eq: '2026-10' } },
      });
    });
  });

  it('is ALLOWED when switched on and below the cap and the limit', async () => {
    keyValues['tools.assistant.monthlyTokenCap'] = 1000;
    monthTotals = { input: 10, output: 10 };
    policies = [{ roleId: ROLE_A, monthlyTokenLimit: 100 }];
    accountRow = { inputTokens: 10, outputTokens: 10 };

    await expect(check()).resolves.toBe(ASSISTANT_QUOTA_VERDICT.ALLOWED);
  });

  describe('record', () => {
    it('adds the tokens and the username to the account and the current UTC month', async () => {
      await service.record(
        { id: ACCOUNT_ID, username: ACCOUNT_USERNAME },
        { inputTokens: 120, outputTokens: 30 },
      );

      expect(repository.increment).toHaveBeenCalledWith({
        accountId: ACCOUNT_ID,
        accountUsername: ACCOUNT_USERNAME,
        period: '2026-10',
        inputTokens: 120,
        outputTokens: 30,
      });
    });
  });
});
