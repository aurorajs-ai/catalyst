import { ACCOUNT_LOADER } from '@aurora/modules/authentication/domain/ports';
import { IamAccountLoaderAdapter } from '@bridges/iam/account/adapters/iam-account-loader.adapter';
import { Provider } from '@nestjs/common';

export const accountLoaderBridge: Provider = {
  provide: ACCOUNT_LOADER,
  useExisting: IamAccountLoaderAdapter,
};
