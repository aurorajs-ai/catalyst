import type { Appearance } from '../@aurora/modules/theme';

export interface Environment {
  production: boolean;
  /** Absolute URLs: a native application has no origin of its own. */
  api: {
    graphql: string;
    /** The REST base of the backend, including its `/api` prefix. */
    rest: string;
  };
  lang: {
    /** Language used when the device language is not served, and for missing keys. */
    fallback: string;
    langs: string[];
  };
  /**
   * The look of the application. Both values are unions, so a name that does not exist fails the
   * build and the compiler names it. Any palette works with any style.
   */
  appearance: Appearance;
  oAuth: {
    /** The `client_id` of the public OAuth application registered for this environment. */
    applicationCode: string;
    /**
     * Where the system browser returns after the sign-in, and the registered redirect of the OAuth
     * client. Deployed environments use an `https` address on a domain associated with the
     * application; only development may use a loopback `http` address (BR-OAUTH-AUTHCODE-008).
     */
    returnAddress: string;
  };
}

type LoopbackAddress =
  `${'http' | 'https'}://${'localhost' | '127.0.0.1' | '[::1]'}${'' | `:${string}` | `/${string}`}`;

/**
 * A production configuration with a loopback return address resolves `oAuth.returnAddress` to
 * `never`: the compiler reports TS2322 on that property.
 */
type DeployedBuildGuard<E> = E extends { production: true; oAuth: { returnAddress: infer Address } }
  ? Address extends LoopbackAddress
    ? { oAuth: { returnAddress: never } }
    : unknown
  : unknown;

/**
 * Declares an environment. A type error here is how a production build with a loopback return
 * address fails: the compiler names `oAuth.returnAddress`.
 */
export const defineEnvironment = <const E extends Environment>(
  environment: E & DeployedBuildGuard<E>,
): Environment => environment;
