import { expect } from 'chai';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  getSupportedLayers,
  isAdditionalApiExcludedFromLayer,
  isExcludedFromEveryLayer,
  isExcludedFromLayer,
  isPermissionSeeded,
  PERMISSION_OPERATIONS,
  resolveAdditionalApiExcludedLayers,
  resolveExcludedOperations,
} from '../../../src/generator/domain/excluded-operations.js';
import { OPERATIONS_PATTERN_PATHS } from '../../../src/generator/utils/path-allowed.js';

const MODULE = 'iam/user';

function resolve(declared: unknown) {
  return resolveExcludedOperations(declared, MODULE);
}

const additionalApiOf = (excludedLayers?: unknown) => ({
  httpMethod: 'post',
  path: 'iam/user/forgot-password',
  resolverType: 'mutation',
  ...(excludedLayers === undefined ? {} : { excludedLayers }),
});

function errorOf(declared: unknown): string {
  try {
    resolveAdditionalApiExcludedLayers(additionalApiOf(declared), MODULE);
  } catch (error) {
    return (error as Error).message;
  }

  return 'no error';
}

describe('excluded-operations: rest and graphql layers (retire-unconsumed-auth-api)', () => {
  describe('resolveExcludedOperations', () => {
    it('accepts rest as a layer of its own', () => {
      expect(resolve([{ layers: ['rest'], operation: 'create' }])).to.deep.equal({ create: ['rest'] });
    });

    it('accepts graphql as a layer of its own', () => {
      expect(resolve([{ layers: ['graphql'], operation: 'create' }])).to.deep.equal({ create: ['graphql'] });
    });

    it('resolves api to rest plus graphql', () => {
      expect(resolve([{ layers: ['api'], operation: 'create' }])).to.deep.equal({ create: ['rest', 'graphql'] });
    });

    it('resolves api together with rest to the union, without an error', () => {
      expect(resolve([{ layers: ['api', 'rest'], operation: 'create' }])).to.deep.equal({
        create: ['rest', 'graphql'],
      });
    });

    it('resolves api together with graphql to the union, without an error', () => {
      expect(resolve([{ layers: ['graphql', 'api'], operation: 'create' }])).to.deep.equal({
        create: ['rest', 'graphql'],
      });
    });

    it('resolves { api, ui } and { rest, graphql, ui } to the same layers', () => {
      expect(resolve([{ layers: ['api', 'ui'], operation: 'create' }])).to.deep.equal(
        resolve([{ layers: ['rest', 'graphql', 'ui'], operation: 'create' }]),
      );
    });

    it('lists the layers in canonical order whatever the declared order', () => {
      expect(resolve([{ layers: ['ui', 'app', 'graphql', 'rest'], operation: 'create' }])).to.deep.equal({
        create: ['rest', 'graphql', 'app', 'ui'],
      });
    });

    it('combines a rest entry and a graphql entry of one operation as their union', () => {
      expect(
        resolve([
          { layers: ['graphql'], operation: 'create' },
          { layers: ['rest'], operation: 'create' },
        ]),
      ).to.deep.equal({ create: ['rest', 'graphql'] });
    });

    it('resolves a plain string to every layer the operation has, api shorthand expanded', () => {
      expect(resolve(['create', 'count', 'updateAndIncrement'])).to.deep.equal({
        count: ['rest', 'graphql', 'app'],
        create: ['rest', 'graphql', 'app', 'ui'],
        updateAndIncrement: ['app'],
      });
    });

    it('resolves a plain read or by-id operation to every layer it now has', () => {
      expect(resolve(['updateById', 'deleteById', 'find', 'findById', 'get', 'paginate'])).to.deep.equal({
        deleteById: ['rest', 'graphql', 'app', 'ui'],
        find: ['rest', 'graphql', 'app', 'ui'],
        findById: ['rest', 'graphql', 'app', 'ui'],
        get: ['rest', 'graphql', 'app', 'ui'],
        paginate: ['rest', 'graphql', 'app', 'ui'],
        updateById: ['rest', 'graphql', 'app', 'ui'],
      });
    });

    it('accepts a qualified entry for a read operation', () => {
      expect(resolve([{ layers: ['rest', 'graphql', 'ui'], operation: 'paginate' }])).to.deep.equal({
        paginate: ['rest', 'graphql', 'ui'],
      });
    });

    it('rejects an unknown layer, naming the module, the entry and the five valid layers', () => {
      let message = '';
      try {
        resolve([{ layers: ['handler'], operation: 'create' }]);
      } catch (error) {
        message = (error as Error).message;
      }

      expect(message).to.include(MODULE);
      expect(message).to.include('"handler"');
      expect(message).to.include('api, rest, graphql, app, ui');
    });

    it('rejects a layer the operation does not have, listing the layers it supports', () => {
      let message = '';
      try {
        resolve([{ layers: ['ui'], operation: 'count' }]);
      } catch (error) {
        message = (error as Error).message;
      }

      expect(message).to.include('"ui"');
      expect(message).to.match(/Supported layers for "count": rest, graphql, app\./);
    });

    it('rejects rest on an operation that only has an @app artifact', () => {
      let message = '';
      try {
        resolve([{ layers: ['rest'], operation: 'updateAndIncrement' }]);
      } catch (error) {
        message = (error as Error).message;
      }

      expect(message).to.match(/Supported layers for "updateAndIncrement": app\./);
    });

    it('rejects api on an operation that only has an @app artifact', () => {
      expect(() => resolve([{ layers: ['api'], operation: 'updateAndIncrement' }])).to.throw(/updateAndIncrement/);
    });
  });

  describe('getSupportedLayers', () => {
    it('derives rest, graphql and app from the path table, in canonical order', () => {
      expect(getSupportedLayers('count')).to.deep.equal(['rest', 'graphql', 'app']);
    });

    it('adds ui for the operations the frontend gates', () => {
      expect(getSupportedLayers('create')).to.deep.equal(['rest', 'graphql', 'app', 'ui']);
    });

    it('gives the by-id and read operations their backend layers', () => {
      for (const operation of ['updateById', 'deleteById', 'find', 'findById', 'get', 'paginate']) {
        expect(getSupportedLayers(operation), operation).to.include.members(['rest', 'graphql', 'app']);
      }
    });

    it('returns no layer for an unknown operation', () => {
      expect(getSupportedLayers('frobnicate')).to.deep.equal([]);
    });
  });

  describe('isExcludedFromLayer / isExcludedFromEveryLayer', () => {
    it('rest and graphql are read independently', () => {
      const layers = resolve([{ layers: ['rest'], operation: 'create' }]);

      expect(isExcludedFromLayer(layers, 'create', 'rest')).to.be.true;
      expect(isExcludedFromLayer(layers, 'create', 'graphql')).to.be.false;
    });

    it('the api shorthand reads as excluded only when both transports are', () => {
      expect(isExcludedFromLayer(resolve([{ layers: ['rest'], operation: 'create' }]), 'create', 'api')).to.be.false;
      expect(isExcludedFromLayer(resolve([{ layers: ['graphql'], operation: 'create' }]), 'create', 'api')).to.be.false;
      expect(isExcludedFromLayer(resolve([{ layers: ['api'], operation: 'create' }]), 'create', 'api')).to.be.true;
    });

    it('a plain string is excluded from every layer, ui included', () => {
      expect(isExcludedFromEveryLayer(resolve(['paginate']), 'paginate')).to.be.true;
    });

    it('the transports alone are not every layer', () => {
      expect(isExcludedFromEveryLayer(resolve([{ layers: ['api'], operation: 'upsert' }]), 'upsert')).to.be.false;
    });

    it('rest, graphql and app together are every layer of an operation with no ui', () => {
      expect(
        isExcludedFromEveryLayer(resolve([{ layers: ['rest', 'graphql', 'app'], operation: 'upsert' }]), 'upsert'),
      ).to.be.true;
    });

    it('rest plus graphql plus app is not every layer of an operation with a ui layer', () => {
      expect(
        isExcludedFromEveryLayer(resolve([{ layers: ['rest', 'graphql', 'app'], operation: 'create' }]), 'create'),
      ).to.be.false;
    });
  });

  describe('excluded-operations: additionalApis excludedLayers (rest-only-additional-apis)', () => {
    describe('resolveAdditionalApiExcludedLayers', () => {
      it('an absent key resolves to no excluded layer', () => {
        expect(resolveAdditionalApiExcludedLayers(additionalApiOf(), MODULE)).to.deep.equal([]);
      });

      it('resolves the declared layers in canonical order', () => {
        expect(resolveAdditionalApiExcludedLayers(additionalApiOf(['ui', 'graphql']), MODULE)).to.deep.equal(['graphql', 'ui']);
      });

      it('api is the shorthand of rest plus graphql', () => {
        expect(resolveAdditionalApiExcludedLayers(additionalApiOf(['api']), MODULE)).to.deep.equal(['rest', 'graphql']);
      });

      it('api together with rest resolves to the union, without an error', () => {
        expect(resolveAdditionalApiExcludedLayers(additionalApiOf(['api', 'rest']), MODULE)).to.deep.equal(['rest', 'graphql']);
      });

      it('an unknown layer throws naming module, entry path and the valid layers', () => {
        const message = errorOf(['handler']);
        expect(message).to.include(MODULE);
        expect(message).to.include('iam/user/forgot-password');
        expect(message).to.include('"handler"');
        expect(message).to.include('api, rest, graphql, app, ui');
      });

      it('an empty list throws naming module and entry path', () => {
        const message = errorOf([]);
        expect(message).to.include(MODULE);
        expect(message).to.include('iam/user/forgot-password');
      });

      it('a non-list value throws naming module and entry path', () => {
        const message = errorOf('graphql');
        expect(message).to.include(MODULE);
        expect(message).to.include('iam/user/forgot-password');
      });

      it('a list with a non-string member throws', () => {
        expect(errorOf([1])).to.include('iam/user/forgot-password');
      });
    });

    describe('isAdditionalApiExcludedFromLayer', () => {
      it('is false for every layer when the key is absent', () => {
        for (const layer of ['rest', 'graphql', 'app', 'ui', 'api'] as const) {
          expect(isAdditionalApiExcludedFromLayer(additionalApiOf(), layer)).to.be.false;
        }
      });

      it('excludes only the listed layers', () => {
        const entry = additionalApiOf(['graphql', 'ui']);
        expect(isAdditionalApiExcludedFromLayer(entry, 'graphql')).to.be.true;
        expect(isAdditionalApiExcludedFromLayer(entry, 'ui')).to.be.true;
        expect(isAdditionalApiExcludedFromLayer(entry, 'rest')).to.be.false;
        expect(isAdditionalApiExcludedFromLayer(entry, 'app')).to.be.false;
      });

      it('api expands to rest and graphql', () => {
        const entry = additionalApiOf(['api']);
        expect(isAdditionalApiExcludedFromLayer(entry, 'rest')).to.be.true;
        expect(isAdditionalApiExcludedFromLayer(entry, 'graphql')).to.be.true;
        expect(isAdditionalApiExcludedFromLayer(entry, 'app')).to.be.false;
      });
    });
  });
});

describe('permission seeding follows the operations an action guards', () => {
  const API_TEMPLATES = path.join(
    path.dirname(fileURLToPath(import.meta.url)),
    '..',
    '..',
    '..',
    'src',
    'templates',
    'codegen',
    'backend',
    '@api',
    '__module_name__',
  );

  /** The action each controller and resolver template of the module guards with `@Auth`. */
  function guardedActions(): Array<{ action: string; file: string }> {
    return ['controllers', 'resolvers'].flatMap((folder) =>
      fs.readdirSync(path.join(API_TEMPLATES, folder)).flatMap((file) => {
        const source = fs.readFileSync(path.join(API_TEMPLATES, folder, file), 'utf8');
        const match = /@Auth\('[^']*\.([A-Za-z]+)'\)/.exec(source);

        return match === null ? [] : [{ action: match[1], file: `${folder}/${file}` }];
      }),
    );
  }

  it('names every action a controller or resolver template guards with', () => {
    const found = new Set(guardedActions().map(({ action }) => action));
    expect([...found].sort()).to.deep.equal(['create', 'delete', 'get', 'update', 'upsert']);
    for (const action of found) expect(PERMISSION_OPERATIONS, action).to.have.property(action);
  });

  it('lists, under each action, the operations whose templates guard with it', () => {
    for (const [operation, patterns] of Object.entries(OPERATIONS_PATTERN_PATHS)) {
      for (const parts of patterns) {
        const [folder, file] = parts.slice(-2);
        if (!['controllers', 'resolvers'].includes(folder) || file.endsWith('.spec.ts')) continue;
        const template = guardedActions().find((entry) => entry.file === `${folder}/${file}.eta`);
        if (template === undefined) continue;
        expect(PERMISSION_OPERATIONS[template.action], `${operation} -> ${template.action}`).to.include(operation);
      }
    }
  });

  it('seeds every action of a module with no exclusions', () => {
    for (const action of ['access', 'get', 'create', 'update', 'upsert', 'delete']) {
      expect(isPermissionSeeded({}, action), action).to.equal(true);
    }
  });

  it('always seeds access, the navigation permission', () => {
    const everything = Object.values(PERMISSION_OPERATIONS).flatMap((operations) => [...operations]);
    expect(isPermissionSeeded({ excludedOperations: everything }, 'access')).to.equal(true);
  });

  it('does not seed the write actions of a module that excludes all its writes', () => {
    const excludedOperations = ['create', 'createBatch', 'update', 'updateById', 'upsert', 'delete', 'deleteById'];
    expect(isPermissionSeeded({ excludedOperations }, 'get')).to.equal(true);
    for (const action of ['create', 'update', 'upsert', 'delete']) {
      expect(isPermissionSeeded({ excludedOperations }, action), action).to.equal(false);
    }
  });

  it('keeps an action while ONE of its operations stays available', () => {
    expect(isPermissionSeeded({ excludedOperations: ['delete'] }, 'delete')).to.equal(true);
    expect(isPermissionSeeded({ excludedOperations: ['delete', 'deleteById'] }, 'delete')).to.equal(false);
    expect(isPermissionSeeded({ excludedOperations: ['delete', 'deleteById'] }, 'create')).to.equal(true);
  });

  it('keeps an action whose operation is excluded from one transport only', () => {
    const excludedOperations = [{ layers: ['rest'], operation: 'upsert' }] as never;
    expect(isPermissionSeeded({ excludedOperations }, 'upsert')).to.equal(true);
    const both = [{ layers: ['api'], operation: 'upsert' }] as never;
    expect(isPermissionSeeded({ excludedOperations: both }, 'upsert')).to.equal(false);
  });

  it('does not seed get when every read is excluded', () => {
    const excludedOperations = [...PERMISSION_OPERATIONS['get']];
    expect(isPermissionSeeded({ excludedOperations }, 'get')).to.equal(false);
  });

  it('keeps update while an additional mutation guards with it, and get for an additional query', () => {
    const excludedOperations = ['update', 'updateById'];
    const mutation = { additionalApis: [{ resolverType: 'mutation' }], excludedOperations };
    expect(isPermissionSeeded(mutation as never, 'update')).to.equal(true);
    const hidden = { additionalApis: [{ excludedLayers: ['api'], resolverType: 'mutation' }], excludedOperations };
    expect(isPermissionSeeded(hidden as never, 'update')).to.equal(false);
    const query = { additionalApis: [{ resolverType: 'query' }], excludedOperations: [...PERMISSION_OPERATIONS['get']] };
    expect(isPermissionSeeded(query as never, 'get')).to.equal(true);
  });
});
