import { ACCOUNT_LOADER } from '@aurora/modules/index.js';
import { IamAccountLoaderAdapter } from '@bridges/iam/account/adapters/index.js';
import { Provider } from '@nestjs/common';

export const accountLoaderBridge: Provider = {
  provide: ACCOUNT_LOADER,
  useExisting: IamAccountLoaderAdapter,
};
