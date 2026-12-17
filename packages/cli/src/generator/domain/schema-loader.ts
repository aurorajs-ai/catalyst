/** Loads and validates module definition schemas from YAML files. */

import fs from 'node:fs';
import path from 'node:path';
import YAML from 'yaml';

import type { AuditingDeclaration, ModuleDefinitionSchema, Property } from './model.js';

import {
  BLUEPRINT_FOLDER,
  DETAIL_MODE,
  DIALOG_WIDTH,
  GENDER,
  SCHEMA_DEFINITION_EXTENSION,
  VALID_PROPERTY_TYPES,
} from './config.js';
import {
  isExcludedFromEveryLayer,
  resolveAdditionalApiExcludedLayers,
  resolveExcludedOperations,
} from './excluded-operations.js';
import { parseDisplayFieldPlaceholders } from './display-field.js';
import { moduleNameFromModulePath } from './relations-builder.js';

/** Fails when the project has no blueprint folder. */
export function assertBlueprintFolderExists(cwd: string = process.cwd()): void {
  if (!fs.existsSync(path.join(cwd, BLUEPRINT_FOLDER))) {
    throw new Error(`${BLUEPRINT_FOLDER}/ folder not found in ${cwd}`);
  }
}

/**
 * Load a module definition schema from a YAML file.
 *
 * Expected path: `{cwd}/blueprint/{boundedContext}/{moduleName}.module.yaml`
 */
export function loadSchema(
  boundedContextName: string,
  moduleName: string,
  cwd: string = process.cwd(),
): ModuleDefinitionSchema {
  const yamlPath = path.join(
    cwd,
    BLUEPRINT_FOLDER,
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
  const dir = path.join(cwd, BLUEPRINT_FOLDER, schema.boundedContextName);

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
 * warning has already been printed once (add-create-only-property-semantics).
 * `loadSchema` runs repeatedly for the same module during one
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

/** `hasMcp` must be a literal boolean, or the load fails naming the module. */
function validateHasMcp(obj: Record<string, unknown>, yamlPath: string): void {
  if (obj.hasMcp !== undefined && typeof obj.hasMcp !== 'boolean') {
    throw new TypeError(
      `YAML schema error in "${yamlPath}": module "${obj.boundedContextName}/${obj.moduleName}" declares ` +
        `"hasMcp" with a non-boolean value (${JSON.stringify(obj.hasMcp)}). ` +
        `Remedy: use hasMcp: true or hasMcp: false.`,
    );
  }
}

/**
 * Whether the module YAML at `<cwd>/blueprint/<bc>/<module>.module.yaml` declares `hasMcp: true`, with the
 * same literal-boolean rule as `loadSchema`. Reads only the flag, so the render of a package can resolve
 * it from the YAMLs it copied without validating the rest of each module. A missing file is not flagged.
 */
export function isModuleMcpExposed(
  boundedContextName: string,
  moduleName: string,
  cwd: string = process.cwd(),
): boolean {
  const yamlPath = path.join(cwd, BLUEPRINT_FOLDER, boundedContextName, moduleName + SCHEMA_DEFINITION_EXTENSION);

  if (!fs.existsSync(yamlPath)) return false;

  const parsed = (YAML.parse(fs.readFileSync(yamlPath, 'utf8')) ?? {}) as Record<string, unknown>;

  validateHasMcp({ boundedContextName, moduleName, ...parsed }, yamlPath);

  return parsed.hasMcp === true;
}

const AUDITING_LIST_KEYS = ['excludedFields', 'maskedFields'] as const;

/**
 * Validates the `auditing` block of a module and, recursively, of every many-to-many pivot it
 * declares. `hasAuditing` is rejected, not translated: the YAML declares, the loader never infers.
 * Every failure names the file, the module (or pivot) and the fix.
 */
function validateAuditingBlock(
  definition: Record<string, unknown>,
  label: string,
  yamlPath: string,
): void {
  const where = `YAML schema error in "${yamlPath}": module "${label}"`;

  if ('hasAuditing' in definition) {
    throw new TypeError(
      `${where} declares the legacy "hasAuditing" key. Remedy: replace it with ` +
        `auditing: { isActive: ${definition.hasAuditing === true} }` +
        (definition.hasAuditing === true ? '' : ' (or remove the key: an absent block means not audited)') +
        '.',
    );
  }

  const properties = Array.isArray(definition.aggregateProperties)
    ? (definition.aggregateProperties as Record<string, unknown>[])
    : [];
  const block = definition.auditing;

  if (block !== undefined) {
    if (block === null || typeof block !== 'object' || Array.isArray(block)) {
      throw new TypeError(`${where} declares "auditing" that is not a map. Remedy: use auditing: { isActive: <boolean> }.`);
    }

    const entries = block as Record<string, unknown>;

    for (const key of Object.keys(entries)) {
      if (key !== 'isActive' && !AUDITING_LIST_KEYS.includes(key as (typeof AUDITING_LIST_KEYS)[number])) {
        throw new TypeError(
          `${where} declares unknown key "auditing.${key}". Allowed keys: isActive, excludedFields, maskedFields.`,
        );
      }
    }

    if (typeof entries.isActive !== 'boolean') {
      throw new TypeError(
        `${where} declares "auditing.isActive" as ${JSON.stringify(entries.isActive)}; it is required and must be a boolean.`,
      );
    }

    const columns = new Set(
      properties.filter((p) => p.type !== 'relationship').map((p) => String(p.name)),
    );
    const navigations = new Set(
      properties.filter((p) => p.type === 'relationship').map((p) => String(p.name)),
    );

    for (const key of AUDITING_LIST_KEYS) {
      const list = entries[key];
      if (list === undefined) continue;

      if (!Array.isArray(list) || list.some((entry) => typeof entry !== 'string')) {
        throw new TypeError(`${where} declares "auditing.${key}" that is not a list of property names.`);
      }

      for (const entry of list as string[]) {
        if (navigations.has(entry)) {
          throw new TypeError(
            `${where} lists "${entry}" in "auditing.${key}", but "${entry}" is a relationship and has no column. ` +
              `Remedy: list a property that maps to a column.`,
          );
        }

        if (!columns.has(entry)) {
          throw new TypeError(
            `${where} lists "${entry}" in "auditing.${key}", which is not a property of the module. ` +
              `Remedy: use the name of an aggregateProperties entry.`,
          );
        }
      }
    }

    const excluded = (entries.excludedFields as string[] | undefined) ?? [];
    const both = ((entries.maskedFields as string[] | undefined) ?? []).find((entry) => excluded.includes(entry));
    if (both !== undefined) {
      throw new TypeError(
        `${where} lists "${both}" in both "auditing.excludedFields" and "auditing.maskedFields". ` +
          `Remedy: keep it in one list.`,
      );
    }
  }

  for (const property of properties) {
    const relationship = property.relationship as Record<string, unknown> | undefined;
    const pivot = relationship?.pivot as Record<string, unknown> | undefined;
    if (pivot) {
      validateAuditingBlock(
        pivot,
        `${String(pivot.boundedContextName ?? definition.boundedContextName)}/${String(pivot.moduleName ?? definition.moduleName)}`,
        yamlPath,
      );
    }
  }
}

function validateSchema(obj: Record<string, unknown>, yamlPath: string): void {
  const required: Array<[string, string]> = [
    ['boundedContextName', 'string'],
    ['moduleName', 'string'],
    ['moduleNames', 'string'],
    ['aggregateName', 'string'],
    ['hasOAuth', 'boolean'],
    ['hasTenant', 'boolean'],
  ];

  for (const [field, expectedType] of required) {
    if (typeof obj[field] !== expectedType) {
      throw new TypeError(
        `YAML schema error: "${field}" must be a ${expectedType} (got ${typeof obj[field]})`,
      );
    }
  }

  if (obj.hasAssistant !== undefined && typeof obj.hasAssistant !== 'boolean') {
    throw new TypeError(
      `YAML schema error in "${yamlPath}": module "${obj.boundedContextName}/${obj.moduleName}" declares ` +
        `"hasAssistant" with a non-boolean value (${JSON.stringify(obj.hasAssistant)}). ` +
        `Remedy: use hasAssistant: true or hasAssistant: false.`,
    );
  }

  validateHasMcp(obj, yamlPath);

  validateAuditingBlock(
    obj,
    `${String(obj.boundedContextName)}/${String(obj.moduleName)}`,
    yamlPath,
  );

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
    obj.i18nStrategy as 'embedded' | 'table' | undefined,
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
 *   naming the aggregate, the property and the value found. This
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
 *   parent at creation, frozen afterwards"). Its one real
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
 *   the load naming the aggregate and the property: the same class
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
 *   edit of the aggregate returns a 400. Under `'table'` the property IS
 *   correctly dropped from the update-by-id input/DTO, but the update-by-id
 *   service template still destructures every `getI18nProperties()` field
 *   name (with no `createOnly` filter) out of that same payload type, so the
 *   emitted TypeScript fails to compile (`TS2339`). The remedy is unchanged:
 *   drop one of the two flags.
 * - a property declaring BOTH `isI18n: true` and `readOnly: true` fails the
 *   load naming the aggregate and the property, but ONLY when the owning
 *   module's `i18nStrategy` is the default/explicit `'embedded'` — UNLIKE
 *   the `createOnly` rule above, this one is conditional. Under `'embedded'`
 *   the failure mode is the same silent-400 shape as `isI18n`+`createOnly`:
 *   `isAllowProperty`'s `isI18n` branch returns before it ever reaches the
 *   `readOnly` gate, so the key stays in the update contract while
 *   `makeScalarEntry` still emits `readOnly: true` on the field-schema entry
 *   — every edit that includes it is rejected at runtime. Under `'table'`
 *   this combination is SAFE and loads fine: `readOnly` (unlike `createOnly`)
 *   has a widening mechanism — `readonly-payload-types.ts`'s
 *   `getReadonlyProperties` filters only on `isReadOnly`, with no `isI18n`
 *   exclusion — so under `'table'` the field is correctly dropped from the
 *   public update-by-id input (`isAllowProperty` falls through to the
 *   generic `readOnly && !allowReadonly` gate once `i18nStrategy` is
 *   `'table'`) but is re-added as an OPTIONAL member on the internal
 *   `<Bc>Update<Mod>ByIdPayload` type the update-by-id SERVICE actually
 *   destructures against — it compiles clean. MEASURED, not deduced:
 *   `test/codegen/backend/i18n-readonly-table-typecheck.test.ts` renders the
 *   real update-by-id-service and payload-types templates for a
 *   `table`-strategy fixture with this exact combination and typechecks the
 *   result with `tsc --strict` (zero diagnostics), plus a sensitivity
 *   control that strips the widened member back out and confirms the same
 *   render then fails to compile — proving the clean result isn't vacuous.
 *
 * Recurses into a many-to-many property's pivot `aggregateProperties`,
 * carrying the PIVOT's own identity (aggregateName/boundedContextName/
 * moduleName/excludedOperations) — a pivot is its own generated module, so
 * its `createOnly` + `upsert` check is against its own exclusions, not the
 * owning aggregate's. The `isI18n` + `createOnly` rejection above applies to
 * a pivot's own properties the same way, through this same recursion,
 * unconditionally. The `isI18n` + `readOnly` rejection ALSO applies
 * unconditionally to a pivot's own properties — not because the rule itself
 * is unconditional (it isn't), but because a pivot never carries its own
 * `i18nStrategy` (`RelationshipPivot` has no such field, and
 * `buildPivotSchema` never copies one in), so every downstream `?? 'embedded'`
 * default applies to a pivot's generated module regardless of the OWNING
 * aggregate's `i18nStrategy`. The recursive call below therefore never
 * forwards the owning module's `i18nStrategy` into the pivot's own check —
 * it always validates the pivot as `'embedded'`, matching what the pivot's
 * own codegen actually does.
 */
function validateAndNormalizePropertyFlags(
  properties: Record<string, unknown>[] | undefined,
  aggregateName: string,
  boundedContextName: string,
  moduleName: string,
  excludedOperations: unknown,
  i18nStrategy: 'embedded' | 'table' | undefined,
  yamlPath: string,
): void {
  // Rejects a malformed or unsupported layer-qualified entry for this scope
  // (the module, or the pivot this function recurses into) before any rule below.
  const excluded = resolveExcludedOperations(excludedOperations, `${boundedContextName}/${moduleName}`);

  if (!Array.isArray(properties)) return;

  for (const raw of properties) {
    const propertyPath = `${boundedContextName}/${moduleName}.${String(raw.name)}`;

    // Type gate, BEFORE every combination gate below: the `yaml`
    // package's default 1.2 core schema parses `createOnly: yes` as the
    // STRING 'yes', not the boolean `true` — a natural YAML-1.1 typo. Every
    // downstream consumer (this function's own combination gates included)
    // tests truthiness, so a non-boolean value slips past every rejection
    // below while still taking effect at codegen (`isAllowProperty` drops
    // the key from update contracts, `makeScalarEntry` emits the flag on
    // the field-schema entry) — refuse it here, by TYPE, so every gate past
    // this point can trust it received an actual boolean.
    for (const flagName of ['createOnly', 'readOnly', 'readonly', 'hasAssistant'] as const) {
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
          `(property-mappers.ts) emits every autoIncrement property as a "readOnly" field-schema ` +
          `entry, and the runtime resolves "readOnly" + "createOnly" on one entry as the stricter ` +
          `"readOnly". The flag would silently do nothing. ` +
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
    if (raw.createOnly === true && !isExcludedFromEveryLayer(excluded, 'upsert')) {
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

    // `isI18n` + `readOnly` is conditional on `i18nStrategy` (unlike
    // `createOnly` above) — safe under `'table'` (readOnly-payload widening
    // re-adds the field), unsafe under the default/explicit `'embedded'`
    // (isAllowProperty's isI18n branch never reaches the readOnly gate). See
    // the function's own JSDoc for the measured evidence.
    if (raw.isI18n && raw.readOnly === true && i18nStrategy !== 'table') {
      throw new Error(
        `YAML schema error in "${yamlPath}": aggregate "${aggregateName}" property "${propertyPath}" ` +
          `declares BOTH "isI18n" and "readOnly" under "i18nStrategy: '${i18nStrategy ?? 'embedded'}'". ` +
          `"isAllowProperty" (property-mappers.ts) returns early on the "isI18n" branch before it ever ` +
          `reaches the "readOnly" gate, so the field stays in the update contract while the generated ` +
          `field-schema entry still marks it "readOnly" — every edit that includes it is rejected at ` +
          `runtime with a 400. Remedy: drop one of the two flags, or declare "i18nStrategy: 'table'" on ` +
          `the module — under "table" the readonly-payload widening covers this combination and it loads fine.`,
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
        // A pivot never carries its own `i18nStrategy` (`RelationshipPivot`
        // has no such field, and `buildPivotSchema` never copies one in), so
        // its own generated module always renders under the embedded
        // default downstream — NOT the owning aggregate's `i18nStrategy`.
        // Deliberately not forwarding `i18nStrategy` here, unconditionally.
        undefined,
        yamlPath,
      );
    }
  }
}

/**
 * Pure-validation entry point onto the seven `createOnly`/`readOnly` rules
 * above, for a consumer that must CHECK a schema without normalizing it
 * in-place (`packages/cli/src/sheets/sync/sheet-to-yaml.ts`'s pull path,
 * add-create-only-property-semantics).
 *
 * This function IS `validateAndNormalizePropertyFlags` — run against a deep
 * clone of `properties`, so it can never mutate the caller's schema in place
 * and can never re-emit the deprecated-`readonly` `console.warn` for a key
 * the caller already normalized through its own dedicated step
 * (`normalizeDeprecatedReadonlyKey`, called before the pull ever reaches this
 * point). Every one of the seven rules therefore has exactly ONE
 * implementation shared with the loader.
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
  // Optional, default-absent (treated as `'embedded'` by the isI18n+readOnly
  // rule): the sheets sync's `AuroraSchema` (`src/sheets/domain/types.ts`)
  // has no `i18nStrategy` field of its own, so its one caller
  // (`sheet-to-yaml.ts`) has nothing to pass here today — embedded is also
  // the conservative choice, since it is the strategy every sheets-pulled
  // module renders under regardless.
  i18nStrategy?: 'embedded' | 'table',
): void {
  if (!Array.isArray(properties)) return;

  validateAndNormalizePropertyFlags(
    structuredClone(properties),
    aggregateName,
    boundedContextName,
    moduleName,
    excludedOperations,
    i18nStrategy,
    yamlPath,
  );
}

/** Actionable, load-time rejection of an unrecognized `type` value — see `VALID_PROPERTY_TYPES`. */
function throwUnknownPropertyType(propertyPath: string, type: unknown): never {
  const validTypesList = [...VALID_PROPERTY_TYPES].sort().join(', ');

  throw new TypeError(
    `YAML schema error in "${propertyPath}": unknown property type "${String(type)}". Valid types: ${validTypesList}. Remedy: use one of the valid types listed above.`,
  );
}

/**
 * The largest count of significant digits an IEEE 754 double round-trips exactly
 * (text -> number -> text), so the largest `decimal` precision `DecimalTypeHandler.format`
 * (core-back) can honor on read.
 */
const MAX_DECIMAL_PRECISION = 15;

/** Actionable, load-time rejection of a `decimal` precision the framework cannot represent — see `MAX_DECIMAL_PRECISION`. */
function throwDecimalPrecisionTooHigh(propertyPath: string, precision: number): never {
  throw new TypeError(
    `YAML schema error in "${propertyPath}": decimal precision ${precision} exceeds the maximum of ${MAX_DECIMAL_PRECISION}. A JavaScript number round-trips at most ${MAX_DECIMAL_PRECISION} significant digits exactly (IEEE 754 double), so the framework cannot represent this precision on read. Remedy: declare a precision of at most ${MAX_DECIMAL_PRECISION}.`,
  );
}

/**
 * Fail-fast guard: every declared `property.type` (including array element
 * types and types nested inside a many-to-many pivot's own
 * `aggregateProperties`) MUST be a member of `VALID_PROPERTY_TYPES`, and every
 * `decimal` property's declared precision MUST NOT exceed `MAX_DECIMAL_PRECISION`
 * (a `decimal` is a JavaScript `number` on read and write, so a higher precision
 * would silently lose digits on every read).
 *
 * Without this guard an unrecognized type (e.g. a typo, or a type from a
 * newer schema version) sails through `loadSchema` untouched and only surfaces DURING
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
    const { decimals, type } = raw;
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

    if (type === 'decimal' && Array.isArray(decimals)) {
      const [precision] = decimals as number[];
      if (typeof precision === 'number' && precision > MAX_DECIMAL_PRECISION) {
        throwDecimalPrecisionTooHigh(propertyPath, precision);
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
 * `discoverDeclaredCrossBcRelations` scans every `blueprint/` YAML to find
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
        BLUEPRINT_FOLDER,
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

  validateDisplayFieldRelationPaths(obj, frontObj.displayField);
}

/**
 * Name under which a to-one relation of the aggregate is addressed by a label path:
 * `relationship.field` on the FK side of a many-to-one / one-to-one, the property name on the
 * navigation side of a one-to-one. A to-many relation has no name here: it has no single value.
 */
function toOneRelationName(property: Property): string | undefined {
  const { relationship } = property;
  if (relationship?.type === 'many-to-one') return relationship.field || undefined;
  if (relationship?.type !== 'one-to-one') return undefined;
  return property.type === 'relationship' ? property.name : relationship.field || undefined;
}

/**
 * Every relation path placeholder of `front.displayField` (`{<relation>.<field>}`) must cross a
 * to-one relation of the aggregate, sit next to a flat placeholder, and, on a tenant-scoped
 * aggregate, cross a relation declared `traversableInTenantScope: true`. Fails here, at load, so
 * a consumer generating against this target fails too and no file is written.
 */
function validateDisplayFieldRelationPaths(
  obj: Record<string, unknown>,
  displayField: unknown,
): void {
  if (typeof displayField !== 'string') return;

  const placeholders = parseDisplayFieldPlaceholders(displayField);
  const paths = placeholders.filter((p) => p.kind === 'relation');
  if (paths.length === 0) return;

  const where = `YAML schema error in "${String(obj.boundedContextName)}/${String(obj.moduleName)}": front.displayField '${displayField}'`;

  if (!placeholders.some((p) => p.kind === 'flat')) {
    throw new TypeError(
      `${where} has a relation path (${paths.map((p) => `{${p.relation}.${p.field}}`).join(', ')}) but no flat placeholder: a template with a relation path needs at least one flat placeholder such as {code}.`,
    );
  }

  const properties = (obj.aggregateProperties ?? []) as Property[];
  const hasTenant = obj.hasTenant === true;
  for (const path of paths) {
    const placeholder = `{${path.relation}.${path.field}}`;
    const property = properties.find((p) => toOneRelationName(p) === path.relation);
    if (!property) {
      throw new TypeError(
        `${where}: ${placeholder} must cross a to-one relation of the aggregate (many-to-one with relationship.field, or one-to-one), and none is named '${path.relation}'.`,
      );
    }

    if (hasTenant && property.relationship?.traversableInTenantScope !== true) {
      throw new TypeError(
        `${where}: ${placeholder} crosses relation '${path.relation}' of a tenant-scoped aggregate (hasTenant: true); declare relationship.traversableInTenantScope: true on it.`,
      );
    }
  }
}

function applyAuditingDefaults(definition: { auditing?: AuditingDeclaration }): void {
  if (definition.auditing) {
    definition.auditing.excludedFields ??= [];
    definition.auditing.maskedFields ??= [];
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
      applyAuditingDefaults(property.relationship.pivot);
      applyPropertyDefaults(property.relationship.pivot.aggregateProperties);
    }
  }
}

function addDefaults(schema: ModuleDefinitionSchema): ModuleDefinitionSchema {
  applyAuditingDefaults(schema);

  if (Array.isArray(schema.aggregateProperties)) {
    applyPropertyDefaults(schema.aggregateProperties);
  }

  const withDefaults: ModuleDefinitionSchema = {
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

  // Nothing is stored: readers resolve from the declared list. Resolving here
  // makes a malformed declaration fail at load.
  resolveExcludedOperations(
    schema.excludedOperations,
    `${schema.boundedContextName}/${schema.moduleName}`,
  );

  for (const additionalApi of withDefaults.additionalApis ?? []) {
    resolveAdditionalApiExcludedLayers(additionalApi, `${schema.boundedContextName}/${schema.moduleName}`);
  }

  return withDefaults;
}

function stripAuditingDefaults(definition: { auditing?: AuditingDeclaration }): void {
  const block = definition.auditing as Partial<AuditingDeclaration> | undefined;
  if (!block) return;

  if (block.excludedFields?.length === 0) delete block.excludedFields;
  if (block.maskedFields?.length === 0) delete block.maskedFields;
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
      stripAuditingDefaults(property.relationship.pivot);
      stripPropertyDefaults(property.relationship.pivot.aggregateProperties);
    }
  }
}

function stripDefaults(
  schema: ModuleDefinitionSchema,
): Record<string, unknown> {
  const { ...rest } = schema;

  stripAuditingDefaults(rest);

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
