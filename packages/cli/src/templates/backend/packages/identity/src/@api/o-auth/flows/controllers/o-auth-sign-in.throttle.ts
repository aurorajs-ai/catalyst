/**
 * Budget shared by the four endpoints that can establish a hub session (`sign-in`, its second
 * factor and the two enrollment steps): the same variables, counted separately per endpoint by
 * the throttler (its key includes the handler).
 */
export const OAUTH_SIGN_IN_THROTTLE = {
  default: {
    limit: Number(process.env.THROTTLE_OAUTH_SIGN_IN_LIMIT ?? 5),
    ttl: Number(process.env.THROTTLE_OAUTH_SIGN_IN_TTL_MS ?? 60_000),
  },
};
