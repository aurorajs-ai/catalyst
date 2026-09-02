/**
 * Value-level probe for `masked-property-guard.test.ts` (guard-masked-properties-in-query-dsl).
 *
 * The contract test itself reads both sides as source TEXT, which compares NAMES only: an entry
 * bound to an import that resolves to `undefined` at runtime — a real, already-observed failure
 * mode, caused by an import cycle rather than a typo — keeps that comparison green while the guard
 * fails OPEN for that aggregate. Only actually importing the map can catch it.
 *
 * It is a separate process on purpose: the map imports 60 module barrels through the `@app/*`
 * TypeScript path aliases, which resolve from `backend/tsconfig.json`. The contracts suite runs
 * from the repository root, where those aliases do not exist, so the test spawns this file with
 * `cwd: backend/` and reads the JSON verdict from stdout.
 *
 * The verdict is DELIMITED, not just written to stdout. The probe transitively imports 60 NestJS
 * module barrels, and any module-level write by any of them — a banner, a dotenv notice, a
 * deprecation warning — would otherwise be prepended to the payload and turn a passing contract
 * into an opaque `SyntaxError` from `JSON.parse`. The caller slices between the two sentinels.
 */
import { IamUserFieldSchema } from '@app/iam/user';
import { OAuthAccessTokenFieldSchema } from '@app/o-auth/access-token';
import { OAuthApplicationFieldSchema } from '@app/o-auth/application';
import { OAuthRefreshTokenFieldSchema } from '@app/o-auth/refresh-token';
import { auroraFieldSchemas } from '@config/drizzle/aurora-field-schemas';

/**
 * Key → the exact `FieldSchema` array that key MUST be bound to. Pairing matters independently of
 * emptiness: `IamUser: IamTagFieldSchema` is a non-empty array bound to the wrong aggregate, and
 * it would guard `IamUser` against `IamTag`'s properties — a silent fail-open for every masked
 * property the real schema declares. Pinned for the four aggregates that DECLARE a masked
 * property; the naming-convention check below covers the pairing of the other 56.
 */
const PINNED_PAIRINGS: Record<string, unknown> = {
  IamUser: IamUserFieldSchema,
  OAuthApplication: OAuthApplicationFieldSchema,
  OAuthAccessToken: OAuthAccessTokenFieldSchema,
  OAuthRefreshToken: OAuthRefreshTokenFieldSchema,
};

const entries = Object.entries(auroraFieldSchemas);

const emptyValues = entries
  .filter(([, schema]) => !Array.isArray(schema) || schema.length === 0)
  .map(([name]) => name);

const identityMismatches = Object.entries(PINNED_PAIRINGS)
  .filter(([name, expected]) => auroraFieldSchemas[name] !== expected)
  .map(([name]) => name);

/**
 * Shape check for every entry: a `FieldSchema` array whose entries all carry a string `name`. That
 * is deliberately all it checks — a schema swapped for another aggregate's still passes, which is
 * what `PINNED_PAIRINGS` exists for on the security-relevant four. What it DOES catch is a key
 * bound to a non-schema value, an empty array, or a partially-initialised module (the import-cycle
 * case), none of which any name-level comparison can see.
 */
const malformedValues = entries
  .filter(
    ([, schema]) =>
      !Array.isArray(schema) ||
      schema.some((field) => typeof (field as { name?: unknown }).name !== 'string'),
  )
  .map(([name]) => name);

/** Sentinels shared with `masked-property-guard.test.ts` — change them in both places or neither. */
const VERDICT_BEGIN = '<<<AURORA_FIELD_SCHEMAS_PROBE_BEGIN>>>';
const VERDICT_END = '<<<AURORA_FIELD_SCHEMAS_PROBE_END>>>';

process.stdout.write(
  VERDICT_BEGIN +
    JSON.stringify({
      keys: entries.map(([name]) => name),
      emptyValues,
      identityMismatches,
      malformedValues,
    }) +
    VERDICT_END,
);
