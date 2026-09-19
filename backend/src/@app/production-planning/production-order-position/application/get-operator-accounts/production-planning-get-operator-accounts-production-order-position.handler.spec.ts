import { Test } from '@nestjs/testing';
import { TOOLS_KEY_VALUE_CONFIG } from '@bridges/tools/key-value/ports/index.js';
import { PRODUCTION_PLANNING_OPERATOR_ACCOUNT_READER } from '@bridges/production-planning/operator-account/ports/index.js';
import { ProductionPlanningKeysEnum } from '@app/production-planning/shared/index.js';
import { ProductionPlanningGetOperatorAccountsProductionOrderPositionHandler } from './production-planning-get-operator-accounts-production-order-position.handler.js';

describe('ProductionPlanningGetOperatorAccountsProductionOrderPositionHandler', () => {
  let handler: ProductionPlanningGetOperatorAccountsProductionOrderPositionHandler;
  const keyValueConfig = { getKeyValue: vi.fn(), setKeyValue: vi.fn() };
  const operatorAccountReader = { findByRoleId: vi.fn() };

  beforeEach(async () => {
    vi.clearAllMocks();
    const moduleRef = await Test.createTestingModule({
      providers: [
        ProductionPlanningGetOperatorAccountsProductionOrderPositionHandler,
        { provide: TOOLS_KEY_VALUE_CONFIG, useValue: keyValueConfig },
        { provide: PRODUCTION_PLANNING_OPERATOR_ACCOUNT_READER, useValue: operatorAccountReader },
      ],
    }).compile();

    handler = moduleRef.get(ProductionPlanningGetOperatorAccountsProductionOrderPositionHandler);
  });

  it('reads the operator role id from the key-value config and filters accounts by it', async () => {
    keyValueConfig.getKeyValue.mockResolvedValue('role-uuid-1');
    operatorAccountReader.findByRoleId.mockResolvedValue([
      { id: 'acc-1', username: 'jdoe', email: null, name: 'John', surname: 'Doe' },
    ]);

    const result = await handler.main();

    expect(keyValueConfig.getKeyValue).toHaveBeenCalledWith(
      ProductionPlanningKeysEnum.PRODUCTION_PLANNING_OPERATOR_ROLE_ID,
    );
    expect(operatorAccountReader.findByRoleId).toHaveBeenCalledWith('role-uuid-1');
    expect(result).toEqual([
      { id: 'acc-1', username: 'jdoe', email: null, name: 'John', surname: 'Doe' },
    ]);
  });

  it('returns an empty array when the operator role key-value is not configured (null)', async () => {
    keyValueConfig.getKeyValue.mockResolvedValue(null);

    const result = await handler.main();

    expect(result).toEqual([]);
    expect(operatorAccountReader.findByRoleId).not.toHaveBeenCalled();
  });

  it('returns an empty array when the key-value resolves to a non-string value', async () => {
    keyValueConfig.getKeyValue.mockResolvedValue(42);

    const result = await handler.main();

    expect(result).toEqual([]);
    expect(operatorAccountReader.findByRoleId).not.toHaveBeenCalled();
  });
});
