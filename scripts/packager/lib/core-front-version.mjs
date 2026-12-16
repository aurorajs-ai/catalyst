/**
 * Version range of `@aurorajs.dev/core-front` a generated project declares, for the frontend and
 * for the mobile application alike: both import the same helpers from it.
 *
 * 2.1.0 is the first published core-front that exports the helpers the copied sources import from
 * it (`formatIsoDate`, `generateCodeVerifier`, `resolveI18nValue`, the GraphQL errors, ...). A
 * lower floor can resolve a version without them, and the project then fails to build.
 */
export const CORE_FRONT_VERSION = '^2.1.0';
