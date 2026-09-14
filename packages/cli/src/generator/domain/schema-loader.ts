/** Loads and validates module definition schemas from YAML files. */

import fs from 'node:fs';
import path from 'node:path';
import YAML from 'yaml';

import type { ModuleDefinitionSchema, Property } from './model.js';

import {
  DETAIL_MODE,
  DIALOG_WIDTH,
  GENDER,
  SCHEMA_DEFINITION_EXTENSION,
  VALID_PROPERTY_TYPES,
} from './config.js';
import { moduleNameFromModulePath } from './relations-builder.js';

/**
 * Load a module definition schema from a YAML file.
 *
 * Expected path: `{cwd}/cliter/{boundedContext}/{moduleName}.aurora.yaml`
 */
export function loadSchema(
  boundedContextName: string,
  moduleName: string,
  cwd: string = process.cwd(),
): ModuleDefinitionSchema {
  const yamlPath = path.join(
    cwd,
    'cliter',
    boundedContextName,
    moduleName + SCHEMA_DEFINITION_EXTENSION,
  );

  if (!fs.existsSync(yamlPath)) {
    throw new Error(`Schema file not found: ${yamlPath}`);
  }

  const raw = fs.readFileSync(yamlPath, 'utf8');
  const parsed = YAML.parse(raw) as Record<string, unknown>;

  validateSchema(parsed, yamlPath);

  return addDefaults(parsed as unknown as ModuleDefinitionSchema);
}

export function saveSchema(
  schema: ModuleDefinitionSchema,
  cwd: string = process.cwd(),
): void {
  const dir = path.join(cwd, 'cliter', schema.boundedContextName);

  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }

  const yamlStr = YAML.stringify(stripDefaults(schema), {
    lineWidth: 0,
  });

  fs.writeFileSync(
    path.join(dir, `${schema.moduleName}${SCHEMA_DEFINITION_EXTENSION}`),
    yamlStr,
    'utf8',
  );
}

export function parseBoundedContextModule(input: string): {
  boundedContextName: string;
  moduleName: string;
} {
  const [boundedContextName, moduleName] = input.split('/');

  if (!boundedContextName || !moduleName) {
    throw new Error(
      `Invalid format "${input}". Expected: bounded-context/module`,
    );
  }

  return { boundedContextName, moduleName };
}

/**
 * Field paths for which the deprecated `readonly` -> `readOnly` migration
 * warning has already been printed once (add-create-only-property-semantics,
 * round 3). `loadSchema` runs repeatedly for the same module during one
 * `catalyst generate` invocation (cross-schema resolution re-reads related
 * modules), so without this dedup a single run prints the identical
 * migration line once per re-read — the same shape of fix already applied on
 * the runtime side (`sanitize-record.function.ts`'s `deprecatedAliasWarned`).
 * Keyed by `${yamlPath}:${propertyPath}`, so two different files declaring a
 * property with the same name still warn independently.
 *
 * KNOWN LIMITATION, same shape as `deprecatedAliasWarned`'s own doc comment:
 * this `Set` is MODULE-level, so it persists for the lifetime of the process
 * (or, in tests, for the whole Mocha run — the module is loaded once). A spec
 * that loads a FIXED fixture `yamlPath` twice (across two `it()`s, or across
 * two spec files) shares ONE dedup key: only the FIRST load ever warns, so a
 * second spec asserting "warns exactly once" against that same fixed path
 * would see the warning already consumed and get a vacuous pass (or a
 * confusing zero-warnings failure) depending on run order. Today's specs
 * dodge this by luck — each one writes its fixture YAML into a fresh, unique
 * `tmpdir()` path per test — not by a guarantee this `Set` provides.
 */
const deprecatedReadonlyWarned = new Set<string>();

function validateSchema(obj: Record<string, unknown>, yamlPath: string): void {
  const required: Array<[string, string]> = [
    ['boundedContextName', 'string'],
    ['moduleName', 'string'],
    ['moduleNames', 'string'],
    ['aggregateName', 'string'],
    ['hasOAuth', 'boolean'],
    ['hasTenant', 'boolean'],
    ['hasAuditing', 'boolean'],
  ];

  for (const [field, expectedType] of required) {
    if (typeof obj[field] !== expectedType) {
      throw new TypeError(
        `YAML schema error: "${field}" must be a ${expectedType} (got ${typeof obj[field]})`,
      );
    }
  }

  validateFrontBlock(obj);
  validatePropertyTypes(
    obj.aggregateProperties,
    obj.boundedContextName as string,
    obj.moduleName as string,
  );
  validateAndNormalizePropertyFlags(
    obj.aggregateProperties as Record<string, unknown>[] | undefined,
    obj.aggregateName as string,
    obj.boundedContextName as string,
    obj.moduleName as string,
    obj.excludedOperations,
    yamlPath,
  );
}

/**
 * Validates and NORMALIZES the `readOnly` / `createOnly` property flags
 * in-place on the raw parsed YAML object, before it is cast to
 * `ModuleDefinitionSchema` (add-create-only-property-semantics):
 *
 * - a property declaring `createOnly`, `readOnly`, or the deprecated
 *   `readonly` with a value that is not a literal boolean fails the load
 *   naming the aggregate, the property and the value found (round 4). This
 *   runs BEFORE every other check below, which all test truthiness and
 *   would otherwise silently accept a YAML-1.1 string like `"yes"` — the
 *   `yaml` package's default 1.2 core schema does not coerce it to `true`;
 * - a property declaring the deprecated `readonly` spelling and not the
 *   canonical `readOnly` is normalized to `readOnly` in-memory, and emits
 *   exactly ONE deprecation warning naming the file, the property and the
 *   remedy — downstream of this function nothing reads `readonly`;
 * - a property declaring BOTH spellings, or both `readOnly` and `createOnly`,
 *   fails the load naming the file and the property (guessing a winner would
 *   silently change the author's declared contract — design D5);
 * - a property declaring `createOnly` on a `type: 'relationship'` property
 *   (many-to-many, or a one-to-many/one-to-one navigation property — NOT a
 *   many-to-one FK, which is `type: 'id'` with a `relationship` block and is
 *   therefore untouched by this gate) fails the load naming the aggregate
 *   and the property. `createOnly` has no reliable enforcement point there:
 *   a many-to-many property's write-side "<singular>Ids" sibling entry is
 *   built independently of this property's own field-schema entry
 *   (`property-mappers.ts` builds it inline and never reaches
 *   `makeScalarEntry`, the only place that copies the flag), and a
 *   navigation-only property carries no scalar field-schema entry at all.
 *   A many-to-one FK's scalar entry DOES carry the flag (`makeScalarEntry`
 *   copies it), and the runtime guard fires on it — this shape is the
 *   canonical use of `createOnly` on a relationship ("the client picks the
 *   parent at creation, frozen afterwards"), round 3 refused it in error,
 *   round 4 narrowed the gate back to the two shapes above. Its one real
 *   gap — the embed-form dialog injects the parent FK into the update
 *   payload too — is closed at the template that does the injecting
 *   (`__module_name__-form-embed.component.ts.eta`), not here;
 * - a property declaring `createOnly` on the PRIMARY KEY fails the load
 *   naming the aggregate and the property. The generated update-by-id
 *   handler still reads `payload.<primaryKey>` to identify the record after
 *   the field is stripped from the update-by-id input/DTO, which does not
 *   compile;
 * - a property declaring `createOnly` on an aggregate that does not exclude
 *   `upsert` fails the load naming the aggregate, the property and the
 *   remedy (design D6): the generated upsert handler types its payload with
 *   the update-by-id input, which no longer carries the field;
 * - a property declaring `createOnly` on an `autoIncrement` property fails
 *   the load naming the aggregate and the property (round 6): the same class
 *   of "silently does nothing" this whole rule set exists to catch —
 *   `buildFieldSchemaEntries` (`property-mappers.ts`) skips every
 *   `autoIncrement` property before it reaches `makeScalarEntry`, the only
 *   place that copies the flag onto a field-schema entry, so no runtime
 *   guard is ever emitted;
 * - a property declaring BOTH `isI18n: true` and `createOnly: true` fails
 *   the load naming the aggregate and the property, UNCONDITIONALLY —
 *   whatever the owning module's `i18nStrategy`. Measured cause:
 *   `isAllowProperty` (`property-mappers.ts`) returns early on the
 *   `property.isI18n && i18nStrategy !== 'table'` branch, BEFORE it ever
 *   reaches the `createOnly` gate — so under the embedded strategy the key
 *   stays in every update input/DTO while `makeScalarEntry` still emits
 *   `createOnly: true` on the generated field-schema entry, and the runtime
 *   rejects a key the public contract still advertises as writable: every
 *   edit of the aggregate returns a 400. A round 1 fix narrowed this
 *   rejection to fire only when `i18nStrategy !== 'table'`, on the belief
 *   that the combination is safe under the table strategy — that belief is
 *   FALSE and the carve-out was reverted: under `'table'` the property IS
 *   correctly dropped from the update-by-id input/DTO, but the update-by-id
 *   service template still destructures every `getI18nProperties()` field
 *   name (with no `createOnly` filter) out of that same payload type, so the
 *   emitted TypeScript fails to compile (`TS2339`) — this alone is the
 *   rejection's reason. The remedy is unchanged: drop one of the two flags.
 *
 * Recurses into a many-to-many property's pivot `aggregateProperties`,
 * carrying the PIVOT's own identity (aggregateName/boundedContextName/
 * moduleName/excludedOperations) — a pivot is its own generated module, so
 * its `createOnly` + `upsert` check is against its own exclusions, not the
 * owning aggregate's. The `isI18n` + `createOnly` rejection above applies to
 * a pivot's own properties the same way, through this same recursion,
 * unconditionally.
 */
function validateAndNormalizePropertyFlags(
  properties: Record<string, unknown>[] | undefined,
  aggregateName: string,
  boundedContextName: string,
  moduleName: string,
  excludedOperations: unknown,
  yamlPath: string,
): void {
  if (!Array.isArray(properties)) return;

  const excluded = Array.isArray(excludedOperations) ? (excludedOperations as string[]) : [];

  for (const raw of properties) {
    const propertyPath = `${boundedContextName}/${moduleName}.${String(raw.name)}`;

    // Type gate, BEFORE every combination gate below (round 4): the `yaml`
    // package's default 1.2 core schema parses `createOnly: yes` as the
    // STRING 'yes', not the boolean `true` — a natural YAML-1.1 typo. Every
    // downstream consumer (this function's own combination gates included)
    // tests truthiness, so a non-boolean value slips past every rejection
    // below while still taking effect at codegen (`isAllowProperty` drops
    // the key from update contracts, `makeScalarEntry` emits the flag on
    // the field-schema entry) — refuse it here, by TYPE, so every gate past
    // this point can trust it received an actual boolean.
    for (const flagName of ['createOnly', 'readOnly', 'readonly'] as const) {
      const value = raw[flagName];
      if (value !== undefined && typeof value !== 'boolean') {
        throw new TypeError(
          `YAML schema error in "${yamlPath}": aggregate "${aggregateName}" property "${propertyPath}" ` +
            `declares "${flagName}" with a non-boolean value (${JSON.stringify(value)}). "${flagName}" ` +
            `must be a literal boolean — a quoted or YAML-1.1 string (e.g. "yes"/"no") is silently truthy ` +
            `to every downstream consumer and bypasses every "${flagName}" rejection. Remedy: use ` +
            `${flagName}: true or ${flagName}: false.`,
        );
      }
    }

    const hasCanonicalReadOnly = raw.readOnly !== undefined;
    const hasDeprecatedReadonly = raw.readonly !== undefined;

    if (hasCanonicalReadOnly && hasDeprecatedReadonly) {
      throw new Error(
        `YAML schema error in "${yamlPath}": property "${propertyPath}" declares BOTH "readOnly" and the deprecated "readonly". Declare only "readOnly".`,
      );
    }

    if (hasDeprecatedReadonly && !hasCanonicalReadOnly) {
      raw.readOnly = raw.readonly;
      delete raw.readonly;

      const dedupKey = `${yamlPath}:${propertyPath}`;
      if (!deprecatedReadonlyWarned.has(dedupKey)) {
        deprecatedReadonlyWarned.add(dedupKey);
        console.warn(
          `${yamlPath}: property "${propertyPath}" uses the deprecated "readonly" key — rename it to ` +
            `"readOnly" in the YAML. "readonly" is removed in the next major of @aurorajs.dev/catalyst.`,
        );
      }
    }

    if (raw.readOnly === true && raw.createOnly === true) {
      throw new Error(
        `YAML schema error in "${yamlPath}": property "${propertyPath}" declares BOTH "readOnly" and ` +
          `"createOnly". They are mutually exclusive — declare only one.`,
      );
    }

    if (raw.createOnly === true && raw.type === 'relationship') {
      throw new Error(
        `YAML schema error in "${yamlPath}": aggregate "${aggregateName}" property "${propertyPath}" ` +
          `declares "createOnly" on a "relationship"-typed property (many-to-many, or a one-to-many/ ` +
          `one-to-one navigation property). "createOnly" has no enforcement point there: a many-to-many ` +
          `property's write-side "<singular>Ids" sibling entry is built independently of this property's ` +
          `own field-schema entry, and a navigation-only property carries no scalar field-schema entry at ` +
          `all for the flag to attach to. Remedy: drop "createOnly" from this property — a many-to-one FK ` +
          `(type: "id" with a "relationship" block) is unaffected by this rejection, since it DOES carry ` +
          `a scalar field-schema entry the flag attaches to.`,
      );
    }

    // `primaryKey` has no load-time type gate of its own (unlike createOnly/
    // readOnly/readonly above) — it is a pre-existing key that may already
    // carry a non-boolean value in a schema in the wild, so adding a strict
    // gate here would refuse YAML that loads and works today. Truthiness
    // matches every downstream consumer instead, so a YAML-1.1 "yes" habit
    // still triggers this rejection.
    if (raw.createOnly === true && raw.primaryKey) {
      throw new Error(
        `YAML schema error in "${yamlPath}": aggregate "${aggregateName}" property "${propertyPath}" ` +
          `declares "createOnly" on the primary key. The generated update-by-id handler still reads ` +
          `"payload.${String(raw.name)}" to identify the record after the field is stripped from the ` +
          `update-by-id input/DTO, which does not compile. Remedy: drop "createOnly" from the primary key.`,
      );
    }

    // `autoIncrement` gets the same treatment as `primaryKey` above: no
    // strict type gate (pre-existing key, possible non-boolean values in the
    // wild), so this rejection matches on truthiness instead of `=== true`.
    if (raw.createOnly === true && raw.autoIncrement) {
      throw new Error(
        `YAML schema error in "${yamlPath}": aggregate "${aggregateName}" property "${propertyPath}" ` +
          `declares "createOnly" on an "autoIncrement" property. "buildFieldSchemaEntries" ` +
          `(property-mappers.ts) skips every autoIncrement property before it ever reaches ` +
          `"makeScalarEntry" — the only place that copies the "createOnly" flag onto a field-schema ` +
          `entry — so no runtime guard is ever emitted for it. The flag would silently do nothing. ` +
          `Remedy: drop "createOnly" from the autoIncrement property.`,
      );
    }

    // `excludedOperations` is the ONLY mechanism this gate honors. A module
    // can also suppress individual generated files via `excludedFiles`, but
    // that is per-file surgery, not a coherent "this operation does not
    // exist" declaration: it never removes the upsert RESOLVER (only its own
    // exact path or a matching glob is suppressed, and the resolver still
    // imports and injects the upsert handler regardless), and excluding the
    // whole `src/@app/**` tree to reach the handler also removes every
    // `*.field-schema.ts` file — the runtime `createOnly` guard along with
    // it. Either shape leaves the module broken independent of `createOnly`,
    // so this gate does not try to detect it.
    if (raw.createOnly === true && !excluded.includes('upsert')) {
      throw new Error(
        `YAML schema error in "${yamlPath}": aggregate "${aggregateName}" property "${propertyPath}" ` +
          `declares "createOnly" but does not exclude "upsert" in "excludedOperations". The generated ` +
          `upsert handler cannot populate this field once it is removed from the update-by-id input. ` +
          `Remedy: add "upsert" to excludedOperations, or drop the createOnly flag.`,
      );
    }

    // `isI18n` gets the same treatment as `primaryKey` above: no strict type
    // gate (pre-existing key, possible non-boolean values in the wild), so
    // this rejection matches on truthiness instead of `=== true`.
    if (raw.isI18n && raw.createOnly === true) {
      throw new Error(
        `YAML schema error in "${yamlPath}": aggregate "${aggregateName}" property "${propertyPath}" ` +
          `declares BOTH "isI18n" and "createOnly". Under "i18nStrategy: 'table'" the update-by-id ` +
          `service still destructures this field out of a payload type that no longer carries it, so ` +
          `the emitted TypeScript does not compile; under the default "i18nStrategy: 'embedded'" the ` +
          `field stays in the update contract ("isAllowProperty" never reaches the "createOnly" check ` +
          `for an isI18n property) while the field-schema entry still marks it "createOnly", so every ` +
          `edit that includes it is rejected at runtime with a 400. Remedy: drop one of the two flags.`,
      );
    }

    const relationship = raw.relationship as Record<string, unknown> | undefined;
    const pivot = relationship?.pivot as Record<string, unknown> | undefined;
    if (Array.isArray(pivot?.aggregateProperties)) {
      validateAndNormalizePropertyFlags(
        pivot.aggregateProperties as Record<string, unknown>[],
        String(pivot.aggregateName ?? aggregateName),
        String(pivot.boundedContextName ?? boundedContextName),
        String(pivot.moduleName ?? moduleName),
        pivot.excludedOperations,
        yamlPath,
      );
    }
  }
}

/**
 * Pure-validation entry point onto the seven `createOnly`/`readOnly` rules
 * above, for a consumer that must CHECK a schema without normalizing it
 * in-place (`packages/cli/src/sheets/sync/sheet-to-yaml.ts`'s pull path,
 * add-create-only-property-semantics round 7).
 *
 * Before this round, the sheets pull ran its OWN hand-written copy of three
 * of these seven rules (`validateCreateOnlyRowCombination`,
 * `sheets/validators/schema-validator.ts`), which drifted out of date for
 * three rounds straight — it never learned the `autoIncrement` or `isI18n`
 * rules, and could never check the `upsert`-exclusion rule at all (it had no
 * access to `excludedOperations`). Rather than keep two copies of the same
 * seven rules in sync by hand, this function IS
 * `validateAndNormalizePropertyFlags` — run against a deep clone of
 * `properties`, so it can never mutate the caller's schema in place and can
 * never re-emit the deprecated-`readonly` `console.warn` for a key the
 * caller already normalized through its own dedicated step
 * (`normalizeDeprecatedReadonlyKey`, called before the pull ever reaches this
 * point). Every one of the seven rules therefore has exactly ONE
 * implementation; this is a read-only VIEW onto it, not a second copy.
 *
 * Clone-over-split was chosen over splitting `validateAndNormalizePropertyFlags`
 * into a separate "pure validation" function and a separate "normalize the
 * deprecated key" function: the seven rules read `raw.readOnly` after the
 * function's OWN normalization step has already run in the same pass, so
 * splitting them apart would require either duplicating the normalization
 * step in both halves or threading an already-normalized flag through every
 * call site — more surface for the two halves to drift apart than a single
 * clone call costs at pull time (a handful of properties, once per module).
 */
export function validatePropertyFlags(
  properties: Record<string, unknown>[] | undefined,
  aggregateName: string,
  boundedContextName: string,
  moduleName: string,
  excludedOperations: unknown,
  yamlPath: string,
): void {
  if (!Array.isArray(properties)) return;

  validateAndNormalizePropertyFlags(
    structuredClone(properties),
    aggregateName,
    boundedContextName,
    moduleName,
    excludedOperations,
    yamlPath,
  );
}

/** Actionable, load-time rejection of an unrecognized `type` value — see `VALID_PROPERTY_TYPES`. */
function throwUnknownPropertyType(propertyPath: string, type: unknown): never {
  const validTypesList = [...VALID_PROPERTY_TYPES].sort().join(', ');
  const remedy =
    type === 'encrypted'
      ? '"encrypted" was retired — no runtime handler ever existed for it (it was silently stored as plaintext). Use "varchar" (plaintext, same storage) or "secret" (masked-on-read), depending on intent.'
      : 'use one of the valid types listed above.';

  throw new TypeError(
    `YAML schema error in "${propertyPath}": unknown property type "${String(type)}". Valid types: ${validTypesList}. Remedy: ${remedy}`,
  );
}

/**
 * Fail-fast guard: every declared `property.type` (including array element
 * types and types nested inside a many-to-many pivot's own
 * `aggregateProperties`) MUST be a member of `VALID_PROPERTY_TYPES`.
 *
 * Without this guard an unrecognized type (e.g. the retired `encrypted`, or
 * any typo) sails through `loadSchema` untouched and only surfaces DURING
 * codegen — as either an inactionable `TypeError` (`DRIZZLE_COLUMNS[type] is
 * not a function`) or, worse, a silent `undefined` written into a generated
 * file (`JAVASCRIPT_TYPES[type]` returns `undefined` for an unknown key).
 * Rejecting at load time, before any file is written, names the exact
 * offending field and gives a remedy instead.
 */
function validatePropertyTypes(
  properties: unknown,
  boundedContextName: string,
  moduleName: string,
): void {
  if (!Array.isArray(properties)) return;

  for (const raw of properties as Record<string, unknown>[]) {
    const { type } = raw;
    const propertyPath = `${boundedContextName}/${moduleName}.${String(raw.name)}`;

    if (!VALID_PROPERTY_TYPES.has(type as string)) {
      throwUnknownPropertyType(propertyPath, type);
    }

    if (type === 'array') {
      const arrayOptions = raw.arrayOptions as Record<string, unknown> | undefined;
      const elementType = arrayOptions?.type;
      if (
        elementType !== undefined &&
        !VALID_PROPERTY_TYPES.has(elementType as string)
      ) {
        throwUnknownPropertyType(`${propertyPath}[]`, elementType);
      }
    }

    if (type === 'relationship') {
      const relationship = raw.relationship as Record<string, unknown> | undefined;
      const pivot = relationship?.pivot as Record<string, unknown> | undefined;
      if (Array.isArray(pivot?.aggregateProperties)) {
        validatePropertyTypes(
          pivot.aggregateProperties,
          String(pivot.boundedContextName ?? boundedContextName),
          String(pivot.moduleName ?? moduleName),
        );
      }
    }
  }
}

/**
 * Authoring-time gate for the module a caller is actively generating: every
 * `relationship.modulePath` declared on `schema` (including one nested inside
 * a many-to-many pivot's own `aggregateProperties`) MUST name a schema that
 * exists on disk — crossing a bounded context is legitimate (decided in
 * T-4.2), the target YAML simply has to be there. Deliberately kept OUT of
 * `loadSchema`/`validateSchema`, which stays a permissive read primitive:
 * `discoverDeclaredCrossBcRelations` scans every `cliter/` YAML to find
 * candidates before `isModuleGenerated` decides which ones resolve, and
 * `cross-schema-resolver`/`property-mappers` load a related schema for one
 * specific check without requiring every other relationship on it to
 * resolve — all three would break if `loadSchema` itself refused a schema
 * over an unrelated dangling `modulePath`. Call this explicitly at the one
 * point where "the author is generating THIS module right now" is true (the
 * `generate` command, right after its own `loadSchema` call).
 */
export function assertRelationshipModulePathsExist(
  schema: ModuleDefinitionSchema,
  cwd: string = process.cwd(),
): void {
  walkRelationshipModulePaths(
    schema.aggregateProperties,
    schema.boundedContextName,
    schema.moduleName,
    cwd,
  );
}

function walkRelationshipModulePaths(
  properties: Property[] | undefined,
  boundedContextName: string,
  moduleName: string,
  cwd: string,
): void {
  if (!Array.isArray(properties)) return;

  for (const property of properties) {
    const modulePath = property.relationship?.modulePath;

    if (modulePath) {
      const propertyPath = `${boundedContextName}/${moduleName}.${property.name}`;
      // Same resolver the generator itself uses to turn a modulePath into a
      // bc/module pair (relations-builder.ts's moduleNameFromModulePath) —
      // NOT a 2-segment destructure, which silently drops every segment past
      // the second and checks the wrong file for a 3+-segment modulePath
      // (e.g. `iam/user/profile` -> `user-profile`, not bare `user`).
      const targetBc = modulePath.split('/')[0];
      const targetModule = moduleNameFromModulePath(modulePath);

      if (!targetBc || !targetModule) {
        throw new Error(
          `YAML schema error in "${propertyPath}": relationship.modulePath "${modulePath}" is malformed (expected "bounded-context/module").`,
        );
      }

      const targetYamlPath = path.join(
        cwd,
        'cliter',
        targetBc,
        targetModule + SCHEMA_DEFINITION_EXTENSION,
      );

      if (!fs.existsSync(targetYamlPath)) {
        throw new Error(
          `YAML schema error in "${propertyPath}": relationship.modulePath "${modulePath}" does not name an existing schema. Expected file: ${targetYamlPath}`,
        );
      }
    }

    const pivot = property.relationship?.pivot;
    if (pivot) {
      walkRelationshipModulePaths(
        pivot.aggregateProperties,
        pivot.boundedContextName ?? boundedContextName,
        pivot.moduleName ?? moduleName,
        cwd,
      );
    }
  }
}

function validateFrontBlock(obj: Record<string, unknown>): void {
  const {front} = obj;
  if (front === undefined || front === null) return;

  if (typeof front !== 'object' || Array.isArray(front)) {
    throw new TypeError(
      `YAML schema error in "${String(obj.moduleName)}": "front" must be an object`,
    );
  }

  const frontObj = front as Record<string, unknown>;
  const validDetailModes = [DETAIL_MODE.VIEW, DETAIL_MODE.DIALOG];
  if (
    frontObj.detailMode !== undefined &&
    !validDetailModes.includes(frontObj.detailMode as (typeof validDetailModes)[number])
  ) {
    throw new TypeError(
      `YAML schema error in "${String(obj.moduleName)}": "front.detailMode" must be one of ${validDetailModes.map(v => `'${v}'`).join(' | ')} (got ${JSON.stringify(frontObj.detailMode)})`,
    );
  }

  // DIALOG_WIDTH keys (SM/MD/LG/XL/FULL) map 1:1 to the lowercase tokens —
  // derive the valid-token list from it instead of duplicating the enum.
  const validDialogWidths = Object.keys(DIALOG_WIDTH).map((key) =>
    key.toLowerCase(),
  );
  if (
    frontObj.dialogWidth !== undefined &&
    !validDialogWidths.includes(frontObj.dialogWidth as string)
  ) {
    throw new TypeError(
      `YAML schema error in "${String(obj.moduleName)}": "front.dialogWidth" must be one of ${validDialogWidths.map((v) => `'${v}'`).join(' | ')} (got ${JSON.stringify(frontObj.dialogWidth)})`,
    );
  }
}

function applyPropertyDefaults(properties: Property[]): void {
  for (const property of properties) {
    // UUID id properties default to length 36
    if (property.type === 'id' && property.length === undefined) {
      property.length = 36;
    }

    if (
      property.type === 'relationship' &&
      property.relationship?.type === 'many-to-many' &&
      Array.isArray(property.relationship.pivot?.aggregateProperties)
    ) {
      applyPropertyDefaults(property.relationship.pivot.aggregateProperties);
    }
  }
}

function addDefaults(schema: ModuleDefinitionSchema): ModuleDefinitionSchema {
  if (Array.isArray(schema.aggregateProperties)) {
    applyPropertyDefaults(schema.aggregateProperties);
  }

  return {
    ...schema,
    additionalApis: schema.additionalApis ?? [],
    excludedFiles: schema.excludedFiles ?? [],
    excludedOperations: schema.excludedOperations ?? [],
    front: {
      ...schema.front,
      detailMode: schema.front?.detailMode ?? DETAIL_MODE.VIEW,
      // Default `md` — the DIALOG_WIDTH const map holds token→class strings,
      // not tokens, so the default token itself is the literal (mirrors the
      // `detailMode` default above, which IS a DETAIL_MODE value). Stripped
      // by `stripDefaults` before persisting.
      dialogWidth: schema.front?.dialogWidth ?? 'md',
      // Default `masculine` so generators can read `schema.front.gender` without a nullish
      // fallback. Stripped by `stripDefaults` before persisting.
      gender: schema.front?.gender ?? GENDER.MASCULINE,
    },
  };
}

function stripPropertyDefaults(properties: Property[]): void {
  for (const property of properties) {
    // Length 36 on `id` is implied — strip before persisting
    if (property.type === 'id' && property.length === 36) {
      delete property.length;
    }

    if (
      property.type === 'relationship' &&
      property.relationship?.type === 'many-to-many' &&
      Array.isArray(property.relationship.pivot?.aggregateProperties)
    ) {
      stripPropertyDefaults(property.relationship.pivot.aggregateProperties);
    }
  }
}

function stripDefaults(
  schema: ModuleDefinitionSchema,
): Record<string, unknown> {
  const { ...rest } = schema;

  if (Array.isArray(rest.aggregateProperties)) {
    stripPropertyDefaults(rest.aggregateProperties);
  }

  // Remove empty arrays to keep YAML clean
  const result = rest as Record<string, unknown>;
  if (Array.isArray(result.additionalApis) && (result.additionalApis as unknown[]).length === 0) {
    delete result.additionalApis;
  }

  if (Array.isArray(result.excludedFiles) && (result.excludedFiles as unknown[]).length === 0) {
    delete result.excludedFiles;
  }

  if (Array.isArray(result.excludedOperations) && (result.excludedOperations as unknown[]).length === 0) {
    delete result.excludedOperations;
  }

  // Strip implied `front.*` defaults; drop `front` entirely if empty so load → save round-trips
  // produce the same YAML for modules that never declared any front fields.
  if (result.front && typeof result.front === 'object') {
    const front = result.front as Record<string, unknown>;
    if (front.gender === GENDER.MASCULINE) {
      delete front.gender;
    }

    if (front.detailMode === DETAIL_MODE.VIEW) {
      delete front.detailMode;
    }

    if (front.dialogWidth === 'md') {
      delete front.dialogWidth;
    }

    if (Object.keys(front).length === 0) {
      delete result.front;
    }
  }

  return result;
}
