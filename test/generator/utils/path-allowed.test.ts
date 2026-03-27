import { expect } from 'chai';

import {
  isAllowPath,
  isFilePathAllowed,
  notInArray,
} from '../../../src/generator/utils/path-allowed.js';

describe('path-allowed', () => {
  describe('notInArray', () => {
    it('returns false when item is in the array', () => {
      expect(notInArray(['foo', 'bar'], 'foo')).to.be.false;
    });

    it('returns true when item is not in the array', () => {
      expect(notInArray(['foo', 'bar'], 'baz')).to.be.true;
    });

    it('returns true when array is undefined', () => {
      expect(notInArray(undefined, 'foo')).to.be.true;
    });

    it('returns true when array is null', () => {
      expect(notInArray(null, 'foo')).to.be.true;
    });

    it('returns true for empty array', () => {
      expect(notInArray([], 'foo')).to.be.true;
    });
  });

  describe('isAllowPath', () => {
    it('returns true when no exclusions', () => {
      expect(
        isAllowPath(undefined, undefined, 'iam', 'user', 'users', 'create', 'src', '@api', 'iam', 'user', 'controllers'),
      ).to.be.true;
    });

    it('returns false when file is in excluded files', () => {
      const filePath = ['src', '@api', 'iam'].join('/');
      // isAllowPath joins pathSegments with path.join
      expect(
        isAllowPath(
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
        isAllowPath(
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
        isAllowPath(
          undefined,
          ['create'],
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
        isAllowPath(
          undefined,
          ['create'],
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
          [],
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
          [],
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
          [],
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
          [],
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
          [],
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
          ['create'],
          'iam',
          'user',
          'users',
        ),
      ).to.be.false;
    });
  });
});
