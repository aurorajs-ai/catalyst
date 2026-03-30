/**
 * Template engine powered by Eta.
 * Replaces Handlebars — uses <% %> delimiters to avoid Angular {{ }} conflicts.
 *
 * Instead of registering global helpers, utility functions are injected
 * into the template data under namespaced keys (filters, mappers, predicates, fmt).
 */

import { Eta } from 'eta';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { v4 as uuidv4, v5 as uuidv5 } from 'uuid';

import * as config from '../domain/config.js';
import * as filters from '../domain/property-filters.js';
import * as mappers from '../domain/property-mappers.js';
import * as predicates from '../domain/property-predicates.js';
import * as additionalApi from '../utils/additional-api.js';
import * as gen from '../utils/code-gen.js';
import * as mock from '../utils/mocker.js';
import * as allow from '../utils/path-allowed.js';
import * as fmt from '../utils/string-utils.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const TEMPLATES_DIR = path.resolve(__dirname, '..', '..', 'templates', 'codegen');

const eta = new Eta({
  autoEscape: false,   // generating code, not HTML
  autoTrim: false,     // preserve exact whitespace
  views: TEMPLATES_DIR,
});

export interface TemplateData {
  [key: string]: unknown;
}

/**
 * Build the `gen` namespace with context-aware closures for template helpers
 * that were formerly Handlebars helpers with implicit context access.
 */
function buildGen(data: TemplateData): Record<string, unknown> {
  const schema = data.schema as Record<string, unknown> | undefined;
  const properties = (schema?.aggregateProperties ?? []) as import('../domain/model.js').Property[];

  return {
    ...gen,
    i18n: () => data.isI18n ? 'I18n' : '',
    manyToManyArrayItems() {
      const m2m = filters.getManyToManyRelationshipProperties(properties);
      if (m2m.length === 0) return '';
      return m2m.map((p) => `, '${fmt.toCamelCase(p.name)}'`).join('');
    },
  };
}

/**
 * Build the full data object that Eta templates receive as `it`.
 */
const UUID_V5_NAMESPACE = '00000000-0000-0000-0000-000000000000';

/**
 * UUID helper for templates.
 * - `it.uuid()` → random v4
 * - `it.uuid(bc, mod, label)` → deterministic v5 (seeded by namespace + joined args)
 */
function uuid(...args: string[]): string {
  if (args.length === 0) return uuidv4();
  return uuidv5(args.join('-'), UUID_V5_NAMESPACE);
}

function buildTemplateContext(data: TemplateData): Record<string, unknown> {
  return {
    ...data,
    additionalApi,
    allow,
    config,
    filters,
    fmt,
    gen: buildGen(data),
    mappers,
    mock,
    predicates,
    uuid,
  };
}

/**
 * Render a template file with injected utility namespaces.
 *
 * In templates:
 *   - `it.filters.getEnumProperties(it.schema.aggregateProperties)`
 *   - `it.mappers.getSequelizeType(prop)`
 *   - `it.predicates.isRelationship(prop)`
 *   - `it.fmt.pascal(it.moduleName)`
 *   - `it.config.GRAPHQL_TYPES`
 *   - `it.gen.importManager({ imports })`
 *   - `it.mock.mocker({ property, type: 'seed' })`
 *   - `it.allow.isAllowPath(excluded, ops, bc, mod, mods, op, ...path)` (alias for isPathAllowedByExclusions)
 *   - `it.allow.notInArray(items, file)`
 */
export function render(templatePath: string, data: TemplateData): string {
  // Eta prepends the views dir, so convert absolute paths to relative
  const relativePath = templatePath.startsWith(TEMPLATES_DIR)
    ? templatePath.slice(TEMPLATES_DIR.length)
    : templatePath;

  const result = eta.render(relativePath, buildTemplateContext(data));

  if (typeof result !== 'string') {
    throw new TypeError(`Template render returned non-string for ${templatePath}`);
  }

  return result;
}

/**
 * Render a template string (not a file).
 * Useful for inline template rendering.
 */
export function renderString(template: string, data: TemplateData): string {
  const result = eta.renderString(template, buildTemplateContext(data));

  if (typeof result !== 'string') {
    throw new TypeError('Template renderString returned non-string');
  }

  return result;
}

/** Get the absolute path to the codegen templates directory. */
export function getTemplatesDir(): string {
  return TEMPLATES_DIR;
}

/** Get the absolute path to the base templates directory (parent of codegen). */
export function getBaseTemplatesDir(): string {
  return path.resolve(TEMPLATES_DIR, '..');
}
