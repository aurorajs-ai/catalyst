import { resolveAuthenticationMode } from '@aurora/modules/authentication/domain/index.js';
import type { ConfigService } from '@nestjs/config';

/** False with `OAUTH_STRATEGY=none`, where the session cookie has no effect. */
export const oAuthIsBrowserSessionEnabled = (configService: ConfigService): boolean =>
  resolveAuthenticationMode(configService.get<string>('OAUTH_STRATEGY')) !== 'none';
