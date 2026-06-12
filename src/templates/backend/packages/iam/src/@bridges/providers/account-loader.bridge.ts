import { ACCOUNT_LOADER } from '@aurora/modules/authentication/domain/ports';
import { IamAccountLoaderAdapter } from '@bridges/iam/account/adapters';
import { Provider } from '@nestjs/common';

export const accountLoaderBridge: Provider = {
  provide: ACCOUNT_LOADER,
  useExisting: IamAccountLoaderAdapter,
};
