import { IamOperatorAccountReaderAdapter } from '@bridges/production-planning/operator-account/adapters/index.js';
import { PRODUCTION_PLANNING_OPERATOR_ACCOUNT_READER } from '@bridges/production-planning/operator-account/ports/index.js';
import { Provider } from '@nestjs/common';

export const productionPlanningOperatorAccountReaderBridge: Provider = {
  provide: PRODUCTION_PLANNING_OPERATOR_ACCOUNT_READER,
  useExisting: IamOperatorAccountReaderAdapter,
};
