import { BillerKeysEnum } from '@api/biller/shared';
import type { BillerBillingParameters } from '@app/biller/billing-run/domain';
import { IToolsKeyValueConfig, TOOLS_KEY_VALUE_CONFIG } from '@bridges/tools/key-value/ports';
import { Inject, Injectable } from '@nestjs/common';

/**
 * Reads the five `biller.billing.*` runtime parameters (design D12) from the `tools` key-value
 * store and assembles the snapshot the launch handler freezes onto `billing-run.parameters`.
 *
 * `getKeyValue` returns `null` silently for a missing or inactive key (see `catalyst-tools`
 * skill) — this reader does NOT default a missing value. A silent default here is a wrong
 * invoice, so a missing key fails the launch loudly, naming the key, instead of guessing.
 */
@Injectable()
export class BillerBillingParameterReaderService {
  constructor(
    @Inject(TOOLS_KEY_VALUE_CONFIG)
    private readonly keyValueConfig: IToolsKeyValueConfig,
  ) {}

  async main(): Promise<BillerBillingParameters> {
    const [vatRate, vatRounding, dueDays, invoiceNumberFormat, prorationBase] = await Promise.all([
      this.readRequired(BillerKeysEnum.BILLING_VAT_RATE),
      this.readRequired(BillerKeysEnum.BILLING_VAT_ROUNDING),
      this.readRequired(BillerKeysEnum.BILLING_DUE_DAYS),
      this.readRequired(BillerKeysEnum.BILLING_INVOICE_NUMBER_FORMAT),
      this.readRequired(BillerKeysEnum.BILLING_PRORATION_BASE),
    ]);

    return {
      vatRate: Number(vatRate),
      vatRounding: vatRounding as BillerBillingParameters['vatRounding'],
      dueDays: Number(dueDays),
      invoiceNumberFormat: String(invoiceNumberFormat),
      prorationBase: prorationBase as BillerBillingParameters['prorationBase'],
    };
  }

  private async readRequired(key: BillerKeysEnum): Promise<unknown> {
    const value = await this.keyValueConfig.getKeyValue(key);

    if (value === null || value === undefined) {
      throw new Error(
        `BillerBillingParameterReaderService: missing runtime parameter "${key}". Set it before launching a billing run.`,
      );
    }

    return value;
  }
}
