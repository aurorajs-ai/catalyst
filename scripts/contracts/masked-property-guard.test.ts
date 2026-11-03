/**
 * Cross-side contract: the masked-property query guard's registry ↔ the aggregates the backend
 * actually exposes, and the exemption factory's call sites ↔ a reviewed allowlist
 * (guard-masked-properties-in-query-dsl, design D5).
 *
 * Runner: `node --import tsx --test "scripts/contracts/**\/*.test.ts"` (pnpm test:contracts).
 *
 * Why this exists: the guard walks a query only when the queried aggregate has a registry entry.
 * An aggregate absent from the registry is NOT walked at all — and because the guard follows a
 * relation edge through the PARENT's schema, an unregistered parent leaves every masked child
 * reachable from it queryable. The application therefore registers EVERY aggregate, and this test
 * is what keeps that "every" true as modules are generated.
 *
 * Nothing inside either side's own test runner can catch the drift honestly: a Jest spec in
 * `backend/` would compare the registry against a literal it wrote itself. This test reads BOTH
 * sides from disk — no NestJS import, no TS path-alias resolution, focused regexes over the source
 * text (same style as `impersonation-i18n.test.ts`) — and keys the comparison off the exact
 * `this.aggregateName` each generated repository assigns, because that is the key the guard
 * resolves at runtime.
 *
 * The second half pins the `unsafeAllowMaskedPropertyQuery(` call-site set (design D4's "one grep
 * yields the complete, auditable list of trusted call sites") against a REVIEWED allowlist, so a
 * new exemption added anywhere in `backend/src` fails CI until a human adds it here. It also
 * asserts that the number of call sites it managed to PARSE equals the number of textual
 * occurrences of the factory name, so an unparsable call shape (`unsafeAllowMaskedPropertyQuery(opts)`
 * with a variable, for instance) fails loudly instead of silently yielding zero matches.
 */
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';
// Single source of truth for what "masked" means — never a second copy of the list.
import { MASKED_PROPERTY_TYPES } from '../../packages/core-back/src/modules/type-handlers/masked-properties/masked-property-registry';

const REPO_ROOT = path.resolve(import.meta.dirname, '..', '..');
const BACKEND_SRC = path.join(REPO_ROOT, 'backend/src');
/**
 * The registry is assembled at two points: the generated `aurora-field-schemas.ts` (the package
 * aggregates) spreads the developer-owned `projectFieldSchemas` of `project.composition.ts` (the
 * project aggregates) last. The registered set is the union of both literals.
 */
const REGISTRY_FILE = path.join(BACKEND_SRC, '@config/drizzle/aurora-field-schemas.ts');
const PROJECT_COMPOSITION_FILE = path.join(BACKEND_SRC, 'project.composition.ts');
const REGISTRY_FILES_LABEL = [REGISTRY_FILE, PROJECT_COMPOSITION_FILE]
  .map((file) => path.relative(REPO_ROOT, file))
  .join(' + ');

/**
 * The reviewed allowlist of `unsafeAllowMaskedPropertyQuery(` call sites (design D5 — "the set of
 * exemption call sites is pinned"). Adding a new exemption anywhere in `backend/src` REQUIRES a
 * reviewed addition here; that is the point, not friction to route around.
 */
const REVIEWED_EXEMPTION_ALLOWLIST: { file: string; aggregate: string; properties: string[] }[] = [
  // Password reset: the single-use token digest lives in `rememberToken` and the reset looks the
  // user up by it (BR-IAM-USER-016). Reviewed in `add-iam-password-reset`.
  {
    file: 'backend/src/@app/iam/user/application/reset-password/iam-reset-password-user.handler.ts',
    aggregate: 'IamUser',
    properties: ['rememberToken'],
  },
];

/**
 * Aggregates whose repository exists but which are NOT registered under their own key, so the
 * masked-property guard does not walk them. Reviewed, one by one: a NEW unregistered aggregate
 * fails this test until a human decides whether it is safe.
 *
 * `CommonCountryI18n`: the i18n satellite of `CommonCountry`. Its `FieldSchema`
 * (`CommonCountryI18nFieldSchema`) exists as the target of the parent's `countryI18n` relation,
 * but the satellite repository is not registered under its own key, and none of its callers
 * passes a relation. Its relation targets are `CommonCountry` and `CommonLang`, neither of which
 * declares a masked property, so no masked value is reachable from it. The repository's
 * declared-relation check fails closed (500) if a caller ever passes it one.
 *
 * `FixtureCustomFieldParentI18n`: the i18n satellite of `FixtureCustomFieldParent`, same shape and
 * same state as `CommonCountryI18n` above (`FixtureCustomFieldParentI18nFieldSchema` is the
 * target of the parent's `customFieldParentI18n` relation). Its relation targets are
 * `FixtureCustomFieldParent` and `CommonLang`, neither of which declares a masked property.
 *
 * A companion's FieldSchema is a relation target reached through `target()` (by `formatRecord`,
 * the masked-property guard and the declared-relation check), never looked up in the registry, so
 * `fieldSchemaAggregateNames()` and `aggregatesDeclaringMaskedProperty()` skip these names. The
 * masked attribution there is file-level: the fixture parent's file holds a custom-field value
 * block with an `encrypted` entry, so matching its companion export as "declaring" a masked
 * property would be a false attribution.
 */
const REVIEWED_UNREGISTRABLE_AGGREGATES = ['CommonCountryI18n', 'FixtureCustomFieldParentI18n'];

function listFilesRecursive(dir: string, predicate: (name: string) => boolean): string[] {
  const results: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...listFilesRecursive(fullPath, predicate));
    } else if (predicate(entry.name)) {
      results.push(fullPath);
    }
  }
  return results;
}

const MASKED_TYPE_RE = new RegExp(`type:\\s*'(${MASKED_PROPERTY_TYPES.join('|')})'`);
const REPOSITORY_CLASS_RE = /export class (\w+) extends (Drizzle\w*Repository)\b/g;
const EXPORT_CONST_RE = /export const (\w+)FieldSchema/g;
const AGGREGATE_NAME_RE = /this\.aggregateName\s*=\s*'(\w+)'/g;
/** Non-global twin of {@link AGGREGATE_NAME_RE} — `.test()` on a global regex is stateful. */
const AGGREGATE_NAME_IN_BODY_RE = /this\.aggregateName\s*=/;

/**
 * Every aggregate name a repository assigns to `this.aggregateName` — the EXACT key the guard
 * looks up. `matchAll`, because one file may declare more than one.
 */
function repositoryAggregateNames(): Set<string> {
  const repositoryFiles = listFilesRecursive(
    BACKEND_SRC,
    (name) => name.endsWith('.repository.ts') && !name.endsWith('.spec.ts'),
  );
  const names = new Set<string>();

  for (const file of repositoryFiles) {
    const content = fs.readFileSync(file, 'utf8');
    for (const match of content.matchAll(AGGREGATE_NAME_RE)) {
      names.add(match[1]);
    }
  }

  return names;
}

/**
 * Every concrete repository class, with whether its file assigns `this.aggregateName`. A class that
 * never assigns it is INVISIBLE to `repositoryAggregateNames()` — that function derives its
 * universe from the assignments themselves — so without this the audit cannot see the one
 * misconfiguration that silently unguards an aggregate. The framework now also fails closed at
 * runtime (`DrizzleRepositoryBase.assertQueryAvoidsMaskedProperties`); this is the static half, so
 * the omission is caught in review rather than on the first query in production.
 */
function repositoriesWithoutAggregateName(): string[] {
  const repositoryFiles = listFilesRecursive(
    BACKEND_SRC,
    (name) => name.endsWith('.repository.ts') && !name.endsWith('.spec.ts'),
  );
  const offenders: string[] = [];

  for (const file of repositoryFiles) {
    const content = fs.readFileSync(file, 'utf8');
    const relative = path.relative(REPO_ROOT, file).split(path.sep).join('/');
    const classes = [...content.matchAll(REPOSITORY_CLASS_RE)];
    if (classes.length === 0) continue;

    // PAIRED, never counted. Comparing "how many classes" against "how many assignments" passes a
    // file with two classes where one assigns twice, and passes a comment containing the literal
    // assignment beside a class that never assigns — in both cases leaving a repository unguarded
    // AND invisible to every other check here. So each class is matched against the assignments
    // that fall inside ITS OWN body: from its declaration up to the next class declaration (or EOF).
    for (const [index, classMatch] of classes.entries()) {
      const bodyStart = classMatch.index ?? 0;
      const bodyEnd = classes[index + 1]?.index ?? content.length;
      const body = stripComments(content.slice(bodyStart, bodyEnd));

      if (!AGGREGATE_NAME_IN_BODY_RE.test(body)) {
        offenders.push(`${relative} → class ${classMatch[1]}`);
      }
    }
  }

  return offenders;
}

/**
 * Blanks out block and line comments so a `this.aggregateName = …` written inside a comment cannot
 * be mistaken for a real assignment — the false positive that makes a count-based check useless.
 * String literals are deliberately left alone: the quoted aggregate name IS the thing being
 * matched, so blanking strings would erase every real assignment instead of any fake one.
 * Replaces with spaces rather than deleting, so offsets never shift.
 */
function stripComments(source: string): string {
  return source
    .replace(/\/\*[\s\S]*?\*\//g, (match) => ' '.repeat(match.length))
    .replace(/\/\/[^\n]*/g, (match) => ' '.repeat(match.length));
}

/** Aggregate names derived from every `export const <Name>FieldSchema`, across all files. */
function fieldSchemaAggregateNames(): Set<string> {
  const fieldSchemaFiles = listFilesRecursive(BACKEND_SRC, (name) =>
    name.endsWith('.field-schema.ts'),
  );
  const names = new Set<string>();

  for (const file of fieldSchemaFiles) {
    const content = fs.readFileSync(file, 'utf8');
    const matches = [...content.matchAll(EXPORT_CONST_RE)];
    assert.ok(
      matches.length > 0,
      `${path.relative(REPO_ROOT, file)}: no "export const <Name>FieldSchema" the registry key ` +
        'convention can derive from',
    );
    for (const match of matches) {
      if (!REVIEWED_UNREGISTRABLE_AGGREGATES.includes(match[1])) names.add(match[1]);
    }
  }

  return names;
}

/** Aggregate names whose `*.field-schema.ts` declares a masked-typed entry. */
function aggregatesDeclaringMaskedProperty(): Set<string> {
  const fieldSchemaFiles = listFilesRecursive(BACKEND_SRC, (name) =>
    name.endsWith('.field-schema.ts'),
  );
  const names = new Set<string>();

  for (const file of fieldSchemaFiles) {
    const content = fs.readFileSync(file, 'utf8');
    if (!MASKED_TYPE_RE.test(content)) continue;
    for (const match of content.matchAll(EXPORT_CONST_RE)) {
      if (!REVIEWED_UNREGISTRABLE_AGGREGATES.includes(match[1])) names.add(match[1]);
    }
  }

  return names;
}

/** The body of the exported object literal `exportName` in `file`. */
function exportedObjectLiteralBody(file: string, exportName: string): string {
  const content = fs.readFileSync(file, 'utf8');
  const objectMatch = content.match(
    new RegExp(`export const ${exportName}\\b[^{]*\\{([\\s\\S]*?)\\n\\};`),
  );
  assert.ok(
    objectMatch,
    `${path.relative(REPO_ROOT, file)}: could not locate the exported "${exportName}" object literal`,
  );
  return objectMatch[1];
}

function objectLiteralKeys(body: string): string[] {
  return [...body.matchAll(/^\s*(\w+):/gm)].map((match) => match[1]);
}

const PROJECT_SPREAD_RE = /^\s*\.\.\.projectFieldSchemas,?\s*$/m;

/**
 * Aggregate names registered as object-literal keys of `auroraFieldSchemas` (generated) and of
 * `projectFieldSchemas` (developer-owned). The project keys only count while the generated map
 * spreads them, which the coverage suite asserts on its own.
 */
function registeredAggregateNames(): Set<string> {
  return new Set([
    ...objectLiteralKeys(exportedObjectLiteralBody(REGISTRY_FILE, 'auroraFieldSchemas')),
    ...objectLiteralKeys(exportedObjectLiteralBody(PROJECT_COMPOSITION_FILE, 'projectFieldSchemas')),
  ]);
}

interface ExemptionCallSite {
  file: string;
  aggregate: string;
  properties: string[];
}

const EXEMPTION_CALL_RE = /unsafeAllowMaskedPropertyQuery\(\s*\{([\s\S]*?)\}\s*\)/g;
const EXEMPTION_OCCURRENCE_RE = /unsafeAllowMaskedPropertyQuery\(/g;
const PROPERTIES_ARRAY_RE = /properties:\s*\[([^\]]*)\]/;
const AGGREGATE_FIELD_RE = /aggregate:\s*'([^']*)'/;

/**
 * Every `unsafeAllowMaskedPropertyQuery({...})` call site under `backend/src`, plus the total
 * number of textual occurrences of the factory name. The two counts MUST agree: the parser only
 * understands a literal object argument, so a call built from a variable would otherwise vanish
 * from the audit entirely.
 */
function findExemptionCallSites(): { sites: ExemptionCallSite[]; occurrences: number } {
  const tsFiles = listFilesRecursive(
    BACKEND_SRC,
    (name) => name.endsWith('.ts') && !name.endsWith('.spec.ts') && !name.endsWith('.d.ts'),
  );
  const sites: ExemptionCallSite[] = [];
  let occurrences = 0;

  for (const file of tsFiles) {
    const content = fs.readFileSync(file, 'utf8');
    if (!content.includes('unsafeAllowMaskedPropertyQuery(')) continue;

    occurrences += [...content.matchAll(EXEMPTION_OCCURRENCE_RE)].length;

    const relative = path.relative(REPO_ROOT, file).split(path.sep).join('/');
    for (const callMatch of content.matchAll(EXEMPTION_CALL_RE)) {
      const propsMatch = callMatch[1].match(PROPERTIES_ARRAY_RE);
      const aggregateMatch = callMatch[1].match(AGGREGATE_FIELD_RE);
      assert.ok(
        propsMatch,
        `${relative}: an unsafeAllowMaskedPropertyQuery(...) call with no parsable "properties" array`,
      );
      assert.ok(
        aggregateMatch,
        `${relative}: an unsafeAllowMaskedPropertyQuery(...) call with no parsable "aggregate" name`,
      );
      const properties = propsMatch[1]
        .split(',')
        .map((entry) => entry.trim().replace(/^['"]|['"]$/g, ''))
        .filter(Boolean);
      sites.push({ file: relative, aggregate: aggregateMatch[1], properties });
    }
  }

  return { sites, occurrences };
}

describe('masked-property query guard — registry coverage (backend repositories ↔ @config registration)', () => {
  const repositoryAggregates = repositoryAggregateNames();
  const fieldSchemaAggregates = fieldSchemaAggregateNames();
  const declaringAggregates = aggregatesDeclaringMaskedProperty();
  const registeredAggregates = registeredAggregateNames();

  it('auroraFieldSchemas spreads projectFieldSchemas — otherwise every project registration is dead', () => {
    const body = exportedObjectLiteralBody(REGISTRY_FILE, 'auroraFieldSchemas');

    assert.ok(
      PROJECT_SPREAD_RE.test(body),
      `${path.relative(REPO_ROOT, REGISTRY_FILE)}: the auroraFieldSchemas literal does not spread ` +
        '`...projectFieldSchemas`, so the aggregates registered in ' +
        `${path.relative(REPO_ROOT, PROJECT_COMPOSITION_FILE)} are NOT guarded.`,
    );
  });

  it('EVERY aggregate a repository exposes is registered, or is a reviewed unregistrable exception', () => {
    const unguarded = [...repositoryAggregates]
      .filter((name) => !registeredAggregates.has(name))
      .filter((name) => !REVIEWED_UNREGISTRABLE_AGGREGATES.includes(name))
      .sort();

    assert.deepEqual(
      unguarded,
      [],
      'Aggregate(s) whose repository exists but which are NOT registered in ' +
        `${REGISTRY_FILES_LABEL} — they are NOT guarded, and any masked ` +
        `property reachable from them by relation is queryable: ${unguarded.join(', ')}`,
    );
  });

  it('every field-schema export has a registry entry (no aggregate forgotten when a module is generated)', () => {
    const missing = [...fieldSchemaAggregates]
      .filter((name) => !registeredAggregates.has(name))
      .sort();

    assert.deepEqual(
      missing,
      [],
      `Field-schema export(s) with no entry in ${REGISTRY_FILES_LABEL}: ${missing.join(', ')}`,
    );
  });

  it('every aggregate that DECLARES a masked property is registered', () => {
    const missing = [...declaringAggregates]
      .filter((name) => !registeredAggregates.has(name))
      .sort();

    assert.deepEqual(
      missing,
      [],
      `Aggregate(s) declaring a ${MASKED_PROPERTY_TYPES.join('/')} property but NOT registered: ${missing.join(', ')}`,
    );
  });

  it('the registry has no stale entry for an aggregate no repository exposes', () => {
    const stale = [...registeredAggregates]
      .filter((name) => !repositoryAggregates.has(name))
      .sort();

    assert.deepEqual(
      stale,
      [],
      `Registry entr(y/ies) that no repository's aggregateName matches: ${stale.join(', ')}`,
    );
  });

  it('every repository class assigns this.aggregateName — an omission is unguarded AND invisible', () => {
    const offenders = repositoriesWithoutAggregateName();

    assert.deepEqual(
      offenders,
      [],
      'Repository class(es) that never assign `this.aggregateName`. The guard cannot resolve a ' +
        'schema for them, and every OTHER assertion in this file is blind to them because the ' +
        `audit's universe is derived from those very assignments: ${offenders.join(', ')}`,
    );
  });

  it('the reviewed unregistrable list has no stale entry', () => {
    const stale = REVIEWED_UNREGISTRABLE_AGGREGATES.filter(
      (name) => !repositoryAggregates.has(name) || registeredAggregates.has(name),
    );

    assert.deepEqual(
      stale,
      [],
      `REVIEWED_UNREGISTRABLE_AGGREGATES names aggregate(s) that no longer need the exception: ${stale.join(', ')}`,
    );
  });
});

describe('masked-property query guard — exemption call-site allowlist (design D5)', () => {
  const { sites: actualSites, occurrences } = findExemptionCallSites();

  it('every textual use of the exemption factory was actually parsed (no call shape escapes the audit)', () => {
    assert.equal(
      actualSites.length,
      occurrences,
      `Found ${occurrences} textual use(s) of unsafeAllowMaskedPropertyQuery( but only parsed ` +
        `${actualSites.length}. A call whose argument is not a literal object (a variable, a ` +
        'spread, a helper) is invisible to this audit — write it as a literal at the call site.',
    );
  });

  it('the set of files calling unsafeAllowMaskedPropertyQuery matches the reviewed allowlist exactly', () => {
    const actualFiles = new Set(actualSites.map((site) => site.file));
    const allowedFiles = new Set(REVIEWED_EXEMPTION_ALLOWLIST.map((entry) => entry.file));

    const unreviewed = [...actualFiles].filter((file) => !allowedFiles.has(file));
    assert.deepEqual(
      unreviewed,
      [],
      `Unreviewed unsafeAllowMaskedPropertyQuery(...) call site(s) — add a reviewed entry to ` +
        `REVIEWED_EXEMPTION_ALLOWLIST in this file: ${unreviewed.join(', ')}`,
    );

    const missing = [...allowedFiles].filter((file) => !actualFiles.has(file));
    assert.deepEqual(
      missing,
      [],
      `Allowlisted call site(s) no longer found in the source — remove the stale entry: ${missing.join(', ')}`,
    );
  });

  it('each call site names exactly its reviewed aggregate and properties (no silent widening)', () => {
    for (const allowed of REVIEWED_EXEMPTION_ALLOWLIST) {
      const matchingSites = actualSites.filter((site) => site.file === allowed.file);
      assert.equal(
        matchingSites.length,
        1,
        `Expected exactly one unsafeAllowMaskedPropertyQuery(...) call in ${allowed.file}, found ${matchingSites.length}`,
      );
      assert.equal(
        matchingSites[0].aggregate,
        allowed.aggregate,
        `${allowed.file}: exemption aggregate drifted from the reviewed allowlist`,
      );
      assert.deepEqual(
        matchingSites[0].properties,
        allowed.properties,
        `${allowed.file}: exemption properties drifted from the reviewed allowlist`,
      );
    }
  });
});

/**
 * Everything above compares the two sides as source TEXT, which compares NAMES. A registry entry
 * bound to an import that resolves to `undefined` at RUNTIME — not a typo, an import cycle, which
 * this repository has already produced once on this very file — keeps every assertion above green
 * while the guard fails OPEN for that aggregate. Nothing else that runs on a pull request catches
 * it: the value-level Jest spec lives in `backend/`, and no pull-request workflow runs the backend
 * Jest suite.
 *
 * So this block actually imports the map. It does so in a CHILD PROCESS with `cwd: backend/`,
 * because the map reaches 73 `domain` sub-barrels (no NestJS module barrel) through the `@app/*`
 * path aliases declared in `backend/tsconfig.json`, and this suite runs from the repository root
 * where those do not resolve.
 */
interface FieldSchemaProbeResult {
  keys: string[];
  emptyValues: string[];
  identityMismatches: string[];
  malformedValues: string[];
}

/** Sentinels shared with the probe — change them in both places or neither. */
const VERDICT_BEGIN = '<<<AURORA_FIELD_SCHEMAS_PROBE_BEGIN>>>';
const VERDICT_END = '<<<AURORA_FIELD_SCHEMAS_PROBE_END>>>';

function runFieldSchemaProbe(): FieldSchemaProbeResult {
  const stdout = execFileSync(
    process.execPath,
    [
      '--import',
      'tsx',
      path.join(REPO_ROOT, 'scripts/contracts/probes/aurora-field-schemas.probe.ts'),
    ],
    { cwd: path.join(REPO_ROOT, 'backend'), encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] },
  );

  // Sliced between sentinels, never parsed raw: the probe imports 73 `domain` sub-barrels, and a
  // single module-level banner or deprecation notice on stdout would otherwise make `JSON.parse`
  // throw an opaque `SyntaxError` that reads like a broken contract instead of a noisy import.
  const begin = stdout.indexOf(VERDICT_BEGIN);
  const end = stdout.indexOf(VERDICT_END);
  assert.ok(
    begin !== -1 && end > begin,
    'The field-schema probe produced no delimited verdict. Its full output was:\n' + stdout,
  );

  return JSON.parse(stdout.slice(begin + VERDICT_BEGIN.length, end)) as FieldSchemaProbeResult;
}

describe('masked-property query guard — registry VALUES resolve (not just key names)', () => {
  const probe = runFieldSchemaProbe();

  it('every registry entry resolves to a non-empty FieldSchema array', () => {
    assert.deepEqual(
      probe.emptyValues,
      [],
      'Registry entr(y/ies) whose value is undefined or an empty array at runtime — the guard ' +
        `fails OPEN for each of them while every name-level check stays green: ${probe.emptyValues.join(', ')}`,
    );
  });

  it('every registry entry resolves to a well-formed FieldSchema array', () => {
    assert.deepEqual(
      probe.malformedValues,
      [],
      `Registry entr(y/ies) whose value is not an array of named field entries: ${probe.malformedValues.join(', ')}`,
    );
  });

  it('the aggregates that declare a masked property are bound to their OWN schema, by identity', () => {
    assert.deepEqual(
      probe.identityMismatches,
      [],
      "Registry entr(y/ies) bound to a DIFFERENT aggregate's FieldSchema — a non-empty array " +
        'that guards the wrong properties, which no name-level or emptiness check can see: ' +
        probe.identityMismatches.join(', '),
    );
  });

  it('the imported map (project spread included) has the same keys the source-text scan found', () => {
    const fromSource = [...registeredAggregateNames()].sort();
    assert.deepEqual(
      [...probe.keys].sort(),
      fromSource,
      'The keys the map exposes at runtime differ from the keys parsed out of the source text of ' +
        `${REGISTRY_FILES_LABEL}`,
    );
  });
});

/**
 * `masked-property-query-guard` spec, requirement "The DSL validator and the criteria translation
 * stay schema-agnostic", scenario "The generic translation layer carries no schema reference".
 * True by construction today (the masking concern is resolved one layer OUT, at the repository,
 * per design), but unasserted until now — nothing stopped a future change from reaching for
 * `FieldSchema` inside either file for convenience. A grep over BOTH files, not a Jest spec
 * co-located with either: a spec inside `packages/core-back` proves nothing about a NEW import a
 * later edit could add without that spec noticing, whereas this fails loudly the moment either
 * file's source text so much as mentions the words this requirement forbids.
 */
const QUERY_DSL_VALIDATOR_FILE = path.join(
  REPO_ROOT,
  'packages/core-back/src/domain/persistence/query-dsl/query-dsl-validator.ts',
);
const DRIZZLE_CRITERIA_FILE = path.join(
  REPO_ROOT,
  'packages/core-back/src/infrastructure/persistence/drizzle/drizzle.criteria.ts',
);
const SCHEMA_REFERENCE_RE = /FieldSchema|isMaskedPropertyType|MASKED_PROPERTY_TYPES/;

describe('masked-property query guard — the DSL validator and criteria translation stay schema-agnostic', () => {
  for (const file of [QUERY_DSL_VALIDATOR_FILE, DRIZZLE_CRITERIA_FILE]) {
    const relative = path.relative(REPO_ROOT, file);

    it(`${relative} references neither FieldSchema, a property type, nor a masked-property set`, () => {
      const content = fs.readFileSync(file, 'utf8');
      const match = content.match(SCHEMA_REFERENCE_RE);

      assert.equal(
        match,
        null,
        `${relative} references "${match?.[0]}" — the DSL validator and the criteria translation ` +
          'MUST stay a wire-shape and injection-surface boundary only; the masking concern belongs ' +
          'one layer out, at the repository, where the aggregate identity is already known.',
      );
    });
  }
});

/**
 * `masked-property-query-guard` spec, requirement "The guarantee is scoped to query references,
 * not to returned values", scenario "No aggregate enables an unformatted read path today". Stated
 * in the spec as true of the four aggregates that DECLARE a masked property; measured here as true
 * of `backend/src` WHOLESALE (stronger than the spec claims, and simpler to assert that way — a
 * per-aggregate check would first have to resolve which repository backs which aggregate, which
 * this file does not otherwise need to compute). `getRaw` is a real CLI-generated operation name
 * (`packages/cli/src/templates/**\/*get-raw*`); this only asserts that no APPLICATION module in
 * THIS repository has ever opted into it, so a repository read that bypasses `@Format` — and
 * therefore the masking pipeline entirely — is not reachable from any handler today.
 */
describe('masked-property query guard — no aggregate enables an unformatted (getRaw) read path', () => {
  it('backend/src declares no getRaw operation anywhere', () => {
    const offenders = listFilesRecursive(BACKEND_SRC, (name) => /get-raw/i.test(name));

    assert.deepEqual(
      offenders.map((file) => path.relative(REPO_ROOT, file)),
      [],
      'A getRaw file was found under backend/src. No aggregate in this repository opts into ' +
        'getRaw today; `catalyst generate` itself now refuses to emit getRaw for any aggregate ' +
        'declaring a masked (secret/password) property (design D9, harden-generator-emission-' +
        'contract) — the getRaw handler carries @Format for every OTHER aggregate, but @Format ' +
        'cannot be the guarantee on a masked one, since caller SQL can alias the masked column ' +
        'away from its declared name and walk straight past the decorator. Finding a file here ' +
        'means either codegen was bypassed for a masked aggregate, or this assertion needs an ' +
        'update because a non-masked aggregate has legitimately adopted getRaw — the ' +
        'masked-property-query-guard does not cover this path either way (it rejects query ' +
        'REFERENCES, not unformatted reads).',
    );
  });
});

/**
 * `masked-property-query-guard` spec, requirement "Every aggregate is registered, and the registry
 * is enforced statically", scenario "Registration survives regeneration". `aurora-field-schemas.ts`
 * is generated whole from the package manifests on every render; the project's own registrations
 * live in `project.composition.ts`, which carries no `@aurora-catalyst-generated` header, so no
 * render overwrites them. Pinned here so copying the header in from a generated sibling fails
 * loudly instead of exposing the project registrations to the next render.
 */
describe('masked-property query guard — project registrations survive regeneration by construction', () => {
  it('project.composition.ts carries no @aurora-catalyst-generated header', () => {
    const content = fs.readFileSync(PROJECT_COMPOSITION_FILE, 'utf8');

    assert.ok(
      !content.includes('@aurora-catalyst-generated'),
      `${path.relative(REPO_ROOT, PROJECT_COMPOSITION_FILE)} carries the generated-file header — a ` +
        'render could overwrite it and silently drop the project registrations.',
    );
  });
});
