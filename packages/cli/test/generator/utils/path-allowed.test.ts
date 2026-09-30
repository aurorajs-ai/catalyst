import { expect } from 'chai';

import {
  isFilePathAllowed,
  isPathAllowedByExclusions,
} from '../../../src/generator/utils/path-allowed.js';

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

function pathAllowedByExclusions(layers: Record<string, ('api' | 'app' | 'ui')[]>, filePath: string): boolean {
  return isPathAllowedByExclusions(undefined, layers, 'iam', 'user', 'users', 'create', ...filePath.split('/'));
}

function filePathAllowed(layers: Record<string, ('api' | 'app' | 'ui')[]>, filePath: string): boolean {
  return isFilePathAllowed(filePath, [], layers, 'iam', 'user', 'users');
}

describe('path-allowed', () => {
  describe('layer-qualified exclusion (add-excluded-operation-layers)', () => {
    const readers = { isFilePathAllowed: filePathAllowed, isPathAllowedByExclusions: pathAllowedByExclusions };

    for (const [readerName, isAllowed] of Object.entries(readers)) {
      describe(readerName, () => {
        it('with create excluded from [api, ui], rejects the @api create controller and resolver paths and their specs', () => {
          for (const filePath of API_CREATE_PATHS) {
            expect(isAllowed({ create: ['api', 'ui'] }, filePath), filePath).to.be.false;
          }
        });

        it('with create excluded from [api, ui], still allows the @app create handler and service paths and their specs', () => {
          for (const filePath of APP_CREATE_PATHS) {
            expect(isAllowed({ create: ['api', 'ui'] }, filePath), filePath).to.be.true;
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
            expect(isAllowed({ create: ['api', 'app', 'ui'] }, filePath), filePath).to.be.false;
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
          { create: ['api', 'app', 'ui'] },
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
          { create: ['api', 'app', 'ui'] },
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
          { create: ['api', 'app', 'ui'] },
          'iam',
          'user',
          'users',
        ),
      ).to.be.false;
    });
  });
});
