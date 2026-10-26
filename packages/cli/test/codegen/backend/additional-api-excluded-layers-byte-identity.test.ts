/**
 * A module whose `additionalApis` declare no `excludedLayers` renders
 * byte-identical backend barrels, SDL and frontend document. The expectations
 * in `__fixtures__/snapshots/additional-api-*.txt` were rendered by the
 * templates as they were BEFORE the layer gates existed, so a gate that
 * introduces whitespace (or drops an entry) fails here.
 */

import { expect } from 'chai';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import type { ModuleDefinitionSchema } from '../../../src/generator/domain/model.js';

import { GENDER, PROPERTY_TYPE, RELATIONSHIP_TYPE } from '../../../src/generator/domain/config.js';
import { hasI18nProperties } from '../../../src/generator/domain/property-filters.js';
import { WidgetType } from '../../../src/generator/domain/widget-type.js';
import { getTemplatesDir, render } from '../../../src/generator/engine/template-engine.js';

const SNAPSHOTS = path.join(path.dirname(fileURLToPath(import.meta.url)), '__fixtures__', 'snapshots');
const TEMPLATES = getTemplatesDir();

const schema: ModuleDefinitionSchema = {
  additionalApis: [
    { httpMethod: 'post', path: 'iam/user/forgot-password', resolverType: 'mutation' },
    { httpMethod: 'get', path: 'iam/user/list-mine', resolverType: 'query' },
  ],
  aggregateName: 'IamUser',
  aggregateProperties: [
    { maxLength: 36, name: 'id', nullable: false, primaryKey: true, type: 'id' },
    { maxLength: 64, name: 'name', nullable: false, type: 'varchar' },
  ],
  boundedContextName: 'iam',
  hasAuditing: false,
  hasOAuth: true,
  hasTenant: false,
  moduleName: 'user',
  moduleNames: 'users',
};

const ENUMS = { propertyType: PROPERTY_TYPE, relationshipType: RELATIONSHIP_TYPE };

const FRONT_DATA = {
  gender: GENDER,
  genderKey: 'M',
  i18nStrategy: 'embedded',
  isI18n: hasI18nProperties(schema.aggregateProperties),
  ...ENUMS,
  schema,
  widgetType: WidgetType,
};

const snapshot = (name: string): string => fs.readFileSync(path.join(SNAPSHOTS, name), 'utf8');

describe('additionalApis without excludedLayers — output is byte-identical to the pre-change render', () => {
  it('@api module barrel', () => {
    expect(render(path.join(TEMPLATES, 'backend', '@api', '__module_name__', 'index.ts.eta'), { schema })).to.equal(
      snapshot('additional-api-api-barrel.txt'),
    );
  });

  it('@app module barrel', () => {
    expect(render(path.join(TEMPLATES, 'backend', '@app', '__module_name__', 'index.ts.eta'), { schema })).to.equal(
      snapshot('additional-api-app-barrel.txt'),
    );
  });

  it('module SDL', () => {
    const template = path.join(
      TEMPLATES,
      'backend',
      '@api',
      '__module_name__',
      'graphql',
      '__bounded_context_name__-__module_name__.graphql.eta',
    );

    expect(render(template, { schema, ...ENUMS })).to.equal(snapshot('additional-api-sdl.txt'));
  });

  it('frontend GraphQL document', () => {
    const template = path.join(
      TEMPLATES,
      'frontend',
      'module',
      '__module_name__',
      'data-access',
      '__module_name__.graphql.ts.eta',
    );

    expect(render(template, FRONT_DATA)).to.equal(snapshot('additional-api-front-graphql.txt'));
  });
});
