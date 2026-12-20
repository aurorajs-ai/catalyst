/**
 * Shared e2e fixture: keeps the forced two-factor policy (`iam.twoFactor.required`) inside the
 * app this suite boots, instead of in the shared `tools_key_value` row.
 *
 * WHY. The policy is read on every sign-in. Written to the database, it reached every other suite
 * that signs in while the e2e runs in parallel, and those suites got the two-factor challenge
 * (200) instead of their 204 (T-279, T-285, T-518). The double answers the policy key from memory
 * and passes every other key to the real adapter, so the rest of the app is unchanged.
 *
 * What this no longer proves end to end has unit specs instead: the policy read through the port
 * (`iam-two-factor.service.spec.ts`), the row read and cache (`tools-key-value-config.service.spec.ts`)
 * and the seeded entry (`iam.seed.spec.ts`, `iam.seeder.spec.ts`). The seeder writing the row at a
 * real boot is no longer proved by any test.
 */
import { ToolsKeyValueTypeEnum } from '@api/graphql.js';
import { IAM_TWO_FACTOR_REQUIRED_KEY } from '@app/iam/shared/iam-two-factor.constants.js';
import { ToolsKeyValueConfigAdapter } from '@bridges/tools/key-value/adapters/index.js';
import {
  TOOLS_KEY_VALUE_CONFIG,
  type IToolsKeyValueConfig,
} from '@bridges/tools/key-value/index.js';
import type { TestingModuleBuilder } from '@nestjs/testing';

export class TwoFactorPolicyKeyValueDouble implements IToolsKeyValueConfig {
  required = false;

  constructor(private readonly real: IToolsKeyValueConfig) {}

  async getKeyValue(key: string): Promise<unknown> {
    return key === IAM_TWO_FACTOR_REQUIRED_KEY ? this.required : this.real.getKeyValue(key);
  }

  async setKeyValue(key: string, value: unknown, type: ToolsKeyValueTypeEnum): Promise<void> {
    if (key === IAM_TWO_FACTOR_REQUIRED_KEY) {
      this.required = value === true;
      return;
    }
    return this.real.setKeyValue(key, value, type);
  }
}

/** Replaces `TOOLS_KEY_VALUE_CONFIG` with the double; read it back with `moduleRef.get(TOOLS_KEY_VALUE_CONFIG)`. */
export const withTwoFactorPolicyDouble = (builder: TestingModuleBuilder): TestingModuleBuilder =>
  builder.overrideProvider(TOOLS_KEY_VALUE_CONFIG).useFactory({
    factory: (real: IToolsKeyValueConfig) => new TwoFactorPolicyKeyValueDouble(real),
    inject: [ToolsKeyValueConfigAdapter],
  });
