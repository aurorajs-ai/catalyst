import { expect } from 'chai';

import type { ResolvedExcludedLayer } from '../../../src/generator/domain/excluded-operations.ts';

import {
  isFilePathAllowed,
  isPathAllowedByExclusions,
  layerOfPattern,
  OPERATIONS_PATTERN_PATHS,
} from '../../../src/generator/utils/path-allowed.ts';

type Layers = Record<string, ResolvedExcludedLayer[]>;

const API_CREATE_PATHS = [
  'src/@api/iam/user/controllers/iam-create-user.controller.ts',
  'src/@api/iam/user/controllers/iam-create-user.controller.spec.ts',
  'src/@api/iam/user/resolvers/iam-create-user.resolver.ts',
  'src/@api/iam/user/resolvers/iam-create-user.resolver.spec.ts',
];

const APP_CREATE_PATHS = [
  'src/@app/iam/user/application/create/iam-create-user.handler.ts',
  'src/@app/iam/user/application/create/iam-create-user.handler.spec.ts',
  'src/@app/iam/user/application/create/iam-create-user.service.ts',
  'src/@app/iam/user/application/create/iam-create-user.service.spec.ts',
];

function pathAllowedByExclusions(layers: Layers, filePath: string, operation = 'create'): boolean {
  return isPathAllowedByExclusions(undefined, layers, 'iam', 'user', 'users', operation, ...filePath.split('/'));
}

function filePathAllowed(layers: Layers, filePath: string): boolean {
  return isFilePathAllowed(filePath, [], layers, 'iam', 'user', 'users');
}

function allowedByReader(
  readerName: string,
  operation: string,
  layers: ResolvedExcludedLayer[],
  filePath: string,
): boolean {
  return readerName === 'isPathAllowedByExclusions'
    ? pathAllowedByExclusions({ [operation]: layers }, filePath, operation)
    : filePathAllowed({ [operation]: layers }, filePath);
}

describe('path-allowed', () => {
  describe('layer-qualified exclusion (add-excluded-operation-layers)', () => {
    const readers = { isFilePathAllowed: filePathAllowed, isPathAllowedByExclusions: pathAllowedByExclusions };

    for (const [readerName, isAllowed] of Object.entries(readers)) {
      describe(readerName, () => {
        it('with create excluded from [rest, graphql, ui], rejects the @api create controller and resolver paths and their specs', () => {
          for (const filePath of API_CREATE_PATHS) {
            expect(isAllowed({ create: ['rest', 'graphql', 'ui'] }, filePath), filePath).to.be.false;
          }
        });

        it('with create excluded from [rest, graphql, ui], still allows the @app create handler and service paths and their specs', () => {
          for (const filePath of APP_CREATE_PATHS) {
            expect(isAllowed({ create: ['rest', 'graphql', 'ui'] }, filePath), filePath).to.be.true;
          }
        });

        it('with create excluded from [app], rejects the @app paths and allows the @api paths', () => {
          for (const filePath of APP_CREATE_PATHS) {
            expect(isAllowed({ create: ['app'] }, filePath), filePath).to.be.false;
          }

          for (const filePath of API_CREATE_PATHS) {
            expect(isAllowed({ create: ['app'] }, filePath), filePath).to.be.true;
          }
        });

        it('with create excluded from every layer, rejects the @api and the @app paths', () => {
          for (const filePath of [...API_CREATE_PATHS, ...APP_CREATE_PATHS]) {
            expect(isAllowed({ create: ['rest', 'graphql', 'app', 'ui'] }, filePath), filePath).to.be.false;
          }
        });

        it('with create excluded only from [ui], allows every backend path', () => {
          for (const filePath of [...API_CREATE_PATHS, ...APP_CREATE_PATHS]) {
            expect(isAllowed({ create: ['ui'] }, filePath), filePath).to.be.true;
          }
        });
      });
    }
  });

  describe('isPathAllowedByExclusions', () => {
    it('returns true when no exclusions', () => {
      expect(
        isPathAllowedByExclusions(undefined, undefined, 'iam', 'user', 'users', 'create', 'src', '@api', 'iam', 'user', 'controllers'),
      ).to.be.true;
    });

    it('returns false when file is in excluded files', () => {
      const filePath = ['src', '@api', 'iam'].join('/');
      // isPathAllowedByExclusions joins pathSegments with path.join
      expect(
        isPathAllowedByExclusions(
          [filePath],
          undefined,
          'iam',
          'user',
          'users',
          'create',
          'src', '@api', 'iam',
        ),
      ).to.be.false;
    });

    it('returns true when file is not in excluded files', () => {
      expect(
        isPathAllowedByExclusions(
          ['some/other/path'],
          undefined,
          'iam',
          'user',
          'users',
          'create',
          'src', '@api', 'iam',
        ),
      ).to.be.true;
    });

    it('returns false when operation is excluded and path matches', () => {
      // The 'create' operation has pattern paths that include controller files
      // After resolution: src/@api/iam/user/controllers/iam-create-user.controller.ts
      expect(
        isPathAllowedByExclusions(
          undefined,
          { create: ['rest', 'graphql', 'app', 'ui'] },
          'iam',
          'user',
          'users',
          'create',
          'src', '@api', 'iam', 'user', 'controllers', 'iam-create-user.controller.ts',
        ),
      ).to.be.false;
    });

    it('returns true when operation is excluded but path does not match', () => {
      expect(
        isPathAllowedByExclusions(
          undefined,
          { create: ['rest', 'graphql', 'app', 'ui'] },
          'iam',
          'user',
          'users',
          'create',
          'src', '@api', 'iam', 'user', 'controllers', 'iam-find-user.controller.ts',
        ),
      ).to.be.true;
    });
  });

  describe('isFilePathAllowed', () => {
    it('returns true when no exclusions', () => {
      expect(
        isFilePathAllowed(
          'src/@api/iam/user/controllers/test.ts',
          [],
          {},
          'iam',
          'user',
          'users',
        ),
      ).to.be.true;
    });

    it('returns false when path matches excluded file exactly', () => {
      expect(
        isFilePathAllowed(
          'src/@api/iam/user/test.ts',
          ['src/@api/iam/user/test.ts'],
          {},
          'iam',
          'user',
          'users',
        ),
      ).to.be.false;
    });

    it('returns false when path ends with excluded file', () => {
      expect(
        isFilePathAllowed(
          'some/prefix/test.ts',
          ['test.ts'],
          {},
          'iam',
          'user',
          'users',
        ),
      ).to.be.false;
    });

    it('returns false when path matches glob pattern', () => {
      expect(
        isFilePathAllowed(
          'src/@app/iam/user/something.ts',
          ['src/@app/**'],
          {},
          'iam',
          'user',
          'users',
        ),
      ).to.be.false;
    });

    it('returns true when path does not match glob pattern', () => {
      expect(
        isFilePathAllowed(
          'src/@api/iam/user/something.ts',
          ['src/@app/**'],
          {},
          'iam',
          'user',
          'users',
        ),
      ).to.be.true;
    });

    it('returns false for excluded operation matching resolved path', () => {
      expect(
        isFilePathAllowed(
          'src/@api/iam/user/controllers/iam-create-user.controller.ts',
          [],
          { create: ['rest', 'graphql', 'app', 'ui'] },
          'iam',
          'user',
          'users',
        ),
      ).to.be.false;
    });
  });

  describe('layerOfPattern', () => {
    it('maps controllers and dto segments to rest', () => {
      expect(layerOfPattern(['src', '@api', '__bounded_context_name__', '__module_name__', 'controllers', 'x.controller.ts'])).to.equal('rest');
      expect(layerOfPattern(['src', '@api', '__bounded_context_name__', '__module_name__', 'dto', 'x.dto.ts'])).to.equal('rest');
    });

    it('maps the resolvers segment to graphql', () => {
      expect(layerOfPattern(['src', '@api', '__bounded_context_name__', '__module_name__', 'resolvers', 'x.resolver.ts'])).to.equal('graphql');
    });

    it('maps the @app container to app', () => {
      expect(layerOfPattern(['src', '@app', '__bounded_context_name__', '__module_name__', 'application', 'create', 'x.handler.ts'])).to.equal('app');
    });

    it('classifies every @api path of the table as rest or graphql, never as app', () => {
      for (const [operation, patterns] of Object.entries(OPERATIONS_PATTERN_PATHS)) {
        for (const parts of patterns) {
          const layer = layerOfPattern(parts);
          if (parts[1] === '@api') {
            expect(['rest', 'graphql'], `${operation}: ${parts.join('/')}`).to.include(layer);
          } else {
            expect(layer, `${operation}: ${parts.join('/')}`).to.equal('app');
          }
        }
      }
    });
  });

  describe('read and by-id operations (retire-unconsumed-auth-api)', () => {
    const BASE_API = 'src/@api/iam/user';
    const BASE_APP = 'src/@app/iam/user/application';

    // operation -> [kebab artifact name, @app application folder]
    const OPERATIONS: Record<string, [string, string]> = {
      deleteById: ['iam-delete-user-by-id', 'delete'],
      find: ['iam-find-user', 'find'],
      findById: ['iam-find-user-by-id', 'find'],
      get: ['iam-get-users', 'get'],
      paginate: ['iam-paginate-users', 'paginate'],
      updateById: ['iam-update-user-by-id', 'update'],
    };

    function artifactPaths(operation: string): { app: string[]; graphql: string[]; rest: string[] } {
      const [name, folder] = OPERATIONS[operation];

      return {
        app: [
          `${BASE_APP}/${folder}/${name}.handler.ts`,
          `${BASE_APP}/${folder}/${name}.handler.spec.ts`,
          `${BASE_APP}/${folder}/${name}.service.ts`,
          `${BASE_APP}/${folder}/${name}.service.spec.ts`,
        ],
        graphql: [`${BASE_API}/resolvers/${name}.resolver.ts`, `${BASE_API}/resolvers/${name}.resolver.spec.ts`],
        rest: [`${BASE_API}/controllers/${name}.controller.ts`, `${BASE_API}/controllers/${name}.controller.spec.ts`],
      };
    }

    const readers = { isFilePathAllowed: filePathAllowed, isPathAllowedByExclusions: pathAllowedByExclusions };

    for (const readerName of Object.keys(readers)) {
      describe(readerName, () => {
        for (const operation of Object.keys(OPERATIONS)) {
          describe(operation, () => {
            const paths = artifactPaths(operation);

            it('rest removes the controller and its spec only', () => {
              for (const filePath of paths.rest) expect(allowedByReader(readerName, operation, ['rest'], filePath), filePath).to.be.false;
              for (const filePath of [...paths.graphql, ...paths.app]) expect(allowedByReader(readerName, operation, ['rest'], filePath), filePath).to.be.true;
            });

            it('graphql removes the resolver and its spec only', () => {
              for (const filePath of paths.graphql) expect(allowedByReader(readerName, operation, ['graphql'], filePath), filePath).to.be.false;
              for (const filePath of [...paths.rest, ...paths.app]) expect(allowedByReader(readerName, operation, ['graphql'], filePath), filePath).to.be.true;
            });

            it('app removes the handler, the service and their specs only', () => {
              for (const filePath of paths.app) expect(allowedByReader(readerName, operation, ['app'], filePath), filePath).to.be.false;
              for (const filePath of [...paths.rest, ...paths.graphql]) expect(allowedByReader(readerName, operation, ['app'], filePath), filePath).to.be.true;
            });

            it('ui removes no backend path', () => {
              for (const filePath of [...paths.rest, ...paths.graphql, ...paths.app]) {
                expect(allowedByReader(readerName, operation, ['ui'], filePath), filePath).to.be.true;
              }
            });

            it('every backend layer removes all four artifacts', () => {
              for (const filePath of [...paths.rest, ...paths.graphql, ...paths.app]) {
                expect(allowedByReader(readerName, operation, ['rest', 'graphql', 'app', 'ui'], filePath), filePath).to.be.false;
              }
            });
          });
        }

        it('create: rest removes its REST DTO, graphql and app keep it', () => {
          const dto = `${BASE_API}/dto/iam-create-user.dto.ts`;

          expect(allowedByReader(readerName, 'create', ['rest'], dto)).to.be.false;
          expect(allowedByReader(readerName, 'create', ['graphql'], dto)).to.be.true;
          expect(allowedByReader(readerName, 'create', ['app'], dto)).to.be.true;
        });

        it('updateById: no layer removes the by-id REST DTO, shared by the additionalApi controllers and handlers', () => {
          const dto = `${BASE_API}/dto/iam-update-user-by-id.dto.ts`;

          expect(allowedByReader(readerName, 'updateById', ['rest', 'graphql', 'app', 'ui'], dto)).to.be.true;
        });

        it('no operation ever removes the aggregate DTO shared by the controllers', () => {
          const aggregateDto = `${BASE_API}/dto/iam-user.dto.ts`;

          for (const operation of [...Object.keys(OPERATIONS), 'create']) {
            expect(allowedByReader(readerName, operation, ['rest', 'graphql', 'app', 'ui'], aggregateDto), operation).to.be.true;
          }
        });
      });
    }
  });
});
