import type {
  ToolsCreateCustomFieldDefinitionInput,
  ToolsCreateCustomFieldGroupInput,
} from '@api/graphql.js';
import {
  IAG7_PURCHASE_INVOICE_HEADER_CUSTOM_FIELD_DEFINITIONS,
  IAG7_PURCHASE_INVOICE_HEADER_CUSTOM_FIELD_GROUP,
  IAG7_PURCHASE_INVOICE_LINE_CUSTOM_FIELD_DEFINITIONS,
  IAG7_PURCHASE_INVOICE_LINE_CUSTOM_FIELD_GROUP,
} from '@app/iag7/purchase-invoice/index.js';
import {
  IToolsCustomFieldSeeder,
  TOOLS_CUSTOM_FIELD_SEEDER,
} from '@bridges/tools/custom-field/index.js';
import { Inject, Injectable, Logger, OnApplicationBootstrap } from '@nestjs/common';

/**
 * Seeds the purchase invoice custom field groups when the application boots: the header group
 * (`agencyCode`) and the line group (`locator`). The seeder port writes nothing when a group
 * already exists, so what an administrator edited is never overwritten and a restart is harmless.
 *
 * Each group is seeded and its failure logged independently, and a failure never aborts the boot:
 * the rest of the application does not depend on these fields, and the next boot tries again.
 */
@Injectable()
export class Iag7PurchaseInvoiceCustomFieldSeeder implements OnApplicationBootstrap {
  private readonly logger = new Logger(Iag7PurchaseInvoiceCustomFieldSeeder.name);

  constructor(
    @Inject(TOOLS_CUSTOM_FIELD_SEEDER)
    private readonly customFieldSeeder: IToolsCustomFieldSeeder,
  ) {}

  async onApplicationBootstrap(): Promise<void> {
    await this.seed(
      'header',
      IAG7_PURCHASE_INVOICE_HEADER_CUSTOM_FIELD_GROUP,
      IAG7_PURCHASE_INVOICE_HEADER_CUSTOM_FIELD_DEFINITIONS,
    );
    await this.seed(
      'line',
      IAG7_PURCHASE_INVOICE_LINE_CUSTOM_FIELD_GROUP,
      IAG7_PURCHASE_INVOICE_LINE_CUSTOM_FIELD_DEFINITIONS,
    );
  }

  private async seed(
    scope: string,
    group: ToolsCreateCustomFieldGroupInput,
    definitions: ToolsCreateCustomFieldDefinitionInput[],
  ): Promise<void> {
    try {
      await this.customFieldSeeder.seedGroup(group, definitions);
    } catch (error) {
      this.logger.error(
        `The purchase invoice ${scope} custom fields could not be seeded: ${
          error instanceof Error ? error.message : String(error)
        }`,
      );
    }
  }
}
