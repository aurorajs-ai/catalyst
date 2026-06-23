import { ConfigService } from '@nestjs/config';

/** Canonical values for SAP_CONNECTION_TYPE. */
export const SAP_CONNECTION_TYPES = {
  PUBLIC_CLOUD: 'public-cloud',
  ON_PREMISE: 'on-premise',
} as const;

/** Union type derived from the const map — the only permitted runtime values. */
export type SapConnectionType = (typeof SAP_CONNECTION_TYPES)[keyof typeof SAP_CONNECTION_TYPES];

/** Name of the environment variable that controls adapter selection. */
export const SAP_CONNECTION_TYPE_ENV = 'SAP_CONNECTION_TYPE';

/**
 * Reads SAP_CONNECTION_TYPE from config and returns a typed value.
 * Falls back to 'public-cloud' when the variable is unset, empty, or unknown,
 * preserving the existing default behaviour.
 */
export function resolveSapConnectionType(config: ConfigService): SapConnectionType {
  const raw = config.get<string>(SAP_CONNECTION_TYPE_ENV);

  if (raw === SAP_CONNECTION_TYPES.ON_PREMISE) {
    return SAP_CONNECTION_TYPES.ON_PREMISE;
  }

  return SAP_CONNECTION_TYPES.PUBLIC_CLOUD;
}
