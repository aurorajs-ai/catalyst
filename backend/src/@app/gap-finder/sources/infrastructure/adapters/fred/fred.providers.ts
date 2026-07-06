import { Provider } from '@nestjs/common';
import { GAP_FINDER_FX_RATE_PROVIDER } from '../../ports';
import { FredHttpClient } from './fred-http.client';
import { FredAdapter } from './fred.adapter';

/**
 * Binds the single port token `FredAdapter` implements (`useExisting`, matches `FmpProviders`'
 * pattern). Spread into the generated `gap-finder.module.ts` under its "MANUALLY MAINTAINED"
 * comment (HR-CODEGEN-001).
 */
export const FredProviders: Provider[] = [
  FredHttpClient,
  FredAdapter,
  { provide: GAP_FINDER_FX_RATE_PROVIDER, useExisting: FredAdapter },
];
