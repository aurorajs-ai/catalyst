import {
  SAP_CONNECTION_PORT,
  SAP_CONNECTION_TYPES,
  SapOnPremiseAdapter,
  SapPublicCloudAdapter,
  resolveSapConnectionType,
} from '@app/sap-integration/infrastructure/index.js';
import { ConfigService } from '@nestjs/config';

/**
 * Factory provider for SAP_CONNECTION_PORT — lives in its own file so tests can import
 * it without pulling in the full sap-integration.module.ts barrel (which drags in
 * @aurora/decorators → jwks-rsa, an ESM package Jest cannot transform).
 *
 * Selects the active adapter at bootstrap via SAP_CONNECTION_TYPE:
 *   on-premise → SapOnPremiseAdapter
 *   public-cloud (default, unset, or unknown) → SapPublicCloudAdapter
 */
export const sapConnectionPortProvider = {
  provide: SAP_CONNECTION_PORT,
  useFactory: (cfg: ConfigService, pub: SapPublicCloudAdapter, onprem: SapOnPremiseAdapter) =>
    resolveSapConnectionType(cfg) === SAP_CONNECTION_TYPES.ON_PREMISE ? onprem : pub,
  inject: [ConfigService, SapPublicCloudAdapter, SapOnPremiseAdapter],
};
