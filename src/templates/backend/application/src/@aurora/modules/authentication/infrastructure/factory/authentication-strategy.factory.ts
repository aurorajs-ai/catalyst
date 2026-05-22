import type { Provider } from '@nestjs/common';
import { AUTHENTICATION_STRATEGY, type IAuthenticationStrategy } from '../../domain/ports';
import { AuroraHubConsumerAdapter } from '../strategies/aurora-hub-consumer.adapter';

const DEFAULT_STRATEGY = 'aurora-hub';

const VALID_STRATEGIES = ['aurora-hub'] as const;

export const authenticationStrategyProvider: Provider = {
  provide: AUTHENTICATION_STRATEGY,
  useFactory: (auroraHubAdapter: AuroraHubConsumerAdapter): IAuthenticationStrategy => {
    const requested = process.env.OAUTH_STRATEGY?.trim() || DEFAULT_STRATEGY;

    if (requested === 'aurora-hub') {
      return auroraHubAdapter;
    }

    throw new Error(
      `Invalid OAUTH_STRATEGY="${requested}". Valid values: ${VALID_STRATEGIES.join(', ')}.`,
    );
  },
  inject: [AuroraHubConsumerAdapter],
};
