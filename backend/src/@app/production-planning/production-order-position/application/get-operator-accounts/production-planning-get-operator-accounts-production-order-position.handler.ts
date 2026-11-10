/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/production-order-position.module.yaml
 */
import { ProductionPlanningKeysEnum } from '@app/production-planning/shared/index.js';
import {
  IProductionPlanningOperatorAccountReader,
  PRODUCTION_PLANNING_OPERATOR_ACCOUNT_READER,
  ProductionPlanningOperatorAccount,
} from '@bridges/production-planning/operator-account/ports/index.js';
import {
  IToolsKeyValueConfig,
  TOOLS_KEY_VALUE_CONFIG,
} from '@bridges/tools/key-value/ports/index.js';
import { Inject, Injectable } from '@nestjs/common';

/**
 * Returns the `iam` accounts holding the "operator" role configured at runtime via the
 * `tools` key-value port. Reads `productionPlanning.operatorAccount.roleId`; returns `[]` — never
 * throws — when the key is missing/inactive (operator role not yet configured, see
 * `catalyst-tools` skill: missing/isActive=false returns `null` silently).
 */
@Injectable()
export class ProductionPlanningGetOperatorAccountsProductionOrderPositionHandler {
  constructor(
    @Inject(TOOLS_KEY_VALUE_CONFIG)
    private readonly keyValueConfig: IToolsKeyValueConfig,
    @Inject(PRODUCTION_PLANNING_OPERATOR_ACCOUNT_READER)
    private readonly operatorAccountReader: IProductionPlanningOperatorAccountReader,
  ) {}

  async main(): Promise<ProductionPlanningOperatorAccount[]> {
    const operatorRoleId = await this.keyValueConfig.getKeyValue(
      ProductionPlanningKeysEnum.PRODUCTION_PLANNING_OPERATOR_ROLE_ID,
    );

    if (typeof operatorRoleId !== 'string' || operatorRoleId.length === 0) {
      return [];
    }

    return await this.operatorAccountReader.findByRoleId(operatorRoleId);
  }
}
