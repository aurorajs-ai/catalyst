import { expect } from 'chai';

import {
  isFilePathAllowed,
  isPathAllowedByExclusions,
} from '../../../src/generator/utils/path-allowed.js';

describe('path-allowed', () => {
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
