import { IamOperatorAccountReaderAdapter } from '@bridges/iam/account/adapters';
import { PRODUCTION_PLANNING_OPERATOR_ACCOUNT_READER } from '@bridges/production-planning/operator-account/ports';
import { Provider } from '@nestjs/common';

export const productionPlanningOperatorAccountReaderBridge: Provider = {
  provide: PRODUCTION_PLANNING_OPERATOR_ACCOUNT_READER,
  useExisting: IamOperatorAccountReaderAdapter,
};
