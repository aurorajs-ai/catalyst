import { expect } from 'chai';

import {
  getSupportedLayers,
  isAdditionalApiExcludedFromLayer,
  isExcludedFromEveryLayer,
  isExcludedFromLayer,
  resolveAdditionalApiExcludedLayers,
  resolveExcludedOperations,
} from '../../../src/generator/domain/excluded-operations.js';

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
