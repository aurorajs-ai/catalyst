/**
 * `widget.isListHidden` drops a property from the generated list columns: no
 * column and, for a relation, no `relation: { association }` column entry.
 * Detail and form surfaces are unaffected.
 */

import { expect } from 'chai';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import type { ModuleDefinitionSchema } from '../../../src/generator/domain/model.js';

import {
  GENDER,
  PROPERTY_TYPE,
  RELATIONSHIP_TYPE,
} from '../../../src/generator/domain/config.js';
import {
  getFormDetailFieldsProperties,
  getGridFieldsProperties,
} from '../../../src/generator/domain/property-filters.js';
import { loadSchema } from '../../../src/generator/domain/schema-loader.js';
import { WidgetType } from '../../../src/generator/domain/widget-type.js';
import {
  getTemplatesDir,
  render,
} from '../../../src/generator/engine/template-engine.js';

const FIXTURES_DIR = join(
  dirname(fileURLToPath(import.meta.url)),
  '__fixtures__',
);
const TEMPLATE_COLUMNS = `${getTemplatesDir()}/frontend/module/__module_name__/__module_name__.columns.ts.eta`;

function withFixturesCwd<T>(fn: () => T): T {
  const previous = process.cwd();
  process.chdir(FIXTURES_DIR);
  try {
    return fn();
  } finally {
    process.chdir(previous);
  }
}

function renderColumns(schema: ModuleDefinitionSchema): string {
  return withFixturesCwd(() =>
    render(TEMPLATE_COLUMNS, {
      gender: GENDER,
      genderKey: 'M',
      i18nStrategy: 'embedded',
      isI18n: false,
      propertyType: PROPERTY_TYPE,
      relationshipType: RELATIONSHIP_TYPE,
      schema,
      widgetType: WidgetType,
    }),
  );
}

function withListHidden(
  schema: ModuleDefinitionSchema,
  names: string[],
): ModuleDefinitionSchema {
  return {
    ...schema,
    aggregateProperties: schema.aggregateProperties.map((p) =>
      names.includes(p.name)
        ? { ...p, widget: { ...p.widget, isListHidden: true } }
        : p,
    ),
  } as ModuleDefinitionSchema;
}

describe('widget.isListHidden', () => {
  const schema = withFixturesCwd(() => loadSchema('iam', 'secret-widget'));

  it('baseline: a many-to-many relation requests its association in the list', () => {
    expect(renderColumns(schema)).to.include(
      "relation: { association: 'secretTargets' }",
    );
  });

  describe('getGridFieldsProperties', () => {
    it('excludes a property flagged isListHidden', () => {
      const hidden = withListHidden(schema, ['name']);
      expect(
        getGridFieldsProperties(hidden.aggregateProperties).some(
          (p) => p.name === 'name',
        ),
      ).to.be.false;
    });

    it('keeps the other properties', () => {
      const hidden = withListHidden(schema, ['name']);
      expect(
        getGridFieldsProperties(hidden.aggregateProperties).some(
          (p) => p.name === 'secretTargets',
        ),
      ).to.be.true;
    });

    it('does not affect the detail/form surface', () => {
      const hidden = withListHidden(schema, ['name']);
      expect(
        getFormDetailFieldsProperties(hidden.aggregateProperties).some(
          (p) => p.name === 'name',
        ),
      ).to.be.true;
    });
  });

  describe('columns template', () => {
    it('emits no column and no relation association for a hidden many-to-many', () => {
      const out = renderColumns(withListHidden(schema, ['secretTargets']));
      expect(out).to.not.include('secretTargets');
      expect(out).to.not.include("association: 'secretTargets'");
    });

    it('still emits the other relation column', () => {
      const out = renderColumns(withListHidden(schema, ['secretTargets']));
      expect(out).to.include("relation: { association: 'secretTarget' }");
    });
  });
});
