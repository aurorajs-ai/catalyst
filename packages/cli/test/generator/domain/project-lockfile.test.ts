import { expect } from 'chai';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import {
  readProjectLockfile,
  writeProjectLockfile,
} from '../../../src/generator/domain/project-lockfile-io.js';
import {
  parseProjectLockfile,
  PROJECT_LOCKFILE_FILE,
  serializeProjectLockfile,
} from '../../../src/generator/domain/project-lockfile.js';

describe('project lockfile', () => {
  describe('serializeProjectLockfile', () => {
    it('writes the CLI version and an empty package list', () => {
      expect(serializeProjectLockfile({ cliVersion: '2.1.0', packages: [] })).to.equal(
        'cliVersion: 2.1.0\npackages: []\n',
      );
    });

    it('sorts and deduplicates package names so the same set gives the same bytes', () => {
      const a = serializeProjectLockfile({
        cliVersion: '2.1.0',
        packages: [{ name: 'tools' }, { name: 'identity' }, { name: 'tools' }],
      });
      const b = serializeProjectLockfile({ cliVersion: '2.1.0', packages: [{ name: 'identity' }, { name: 'tools' }] });

      expect(a).to.equal(b);
      expect(a).to.equal('cliVersion: 2.1.0\npackages:\n  - identity\n  - tools\n');
    });

    it('keeps a source entry as a mapping, a plain entry as a name, sorted by name', () => {
      const content = serializeProjectLockfile({
        cliVersion: '3.2.0',
        packages: [
          { name: 'tools' },
          { name: 'business-partner-portal', source: 'https://example.com/org/portal.repo' },
          { name: 'identity' },
        ],
      });

      expect(content).to.equal(
        [
          'cliVersion: 3.2.0',
          'packages:',
          '  - name: business-partner-portal',
          '    source: https://example.com/org/portal.repo',
          '  - identity',
          '  - tools',
          '',
        ].join('\n'),
      );
    });

    it('writes pipeline after packages only when present', () => {
      expect(serializeProjectLockfile({ cliVersion: '2.1.0', packages: [{ name: 'tools' }], pipeline: 'github/coolify' })).to.equal(
        'cliVersion: 2.1.0\npackages:\n  - tools\npipeline: github/coolify\n',
      );
      expect(serializeProjectLockfile({ cliVersion: '2.1.0', packages: [{ name: 'tools' }] })).to.equal(
        'cliVersion: 2.1.0\npackages:\n  - tools\n',
      );
    });

    it('keeps the version a string even when it looks like a number', () => {
      const content = serializeProjectLockfile({ cliVersion: '2', packages: [] });

      expect(parseProjectLockfile(content).cliVersion).to.equal('2');
    });
  });

  describe('parseProjectLockfile', () => {
    it('round-trips what serialize writes', () => {
      const lockfile = { cliVersion: '2.1.0', packages: [{ name: 'identity' }, { name: 'tools' }] };

      expect(parseProjectLockfile(serializeProjectLockfile(lockfile))).to.deep.equal(lockfile);
    });

    it('round-trips a source entry beside plain names', () => {
      const lockfile = {
        cliVersion: '3.2.0',
        packages: [
          { name: 'business-partner-portal', source: 'https://example.com/org/portal.repo' },
          { name: 'identity' },
        ],
      };

      expect(parseProjectLockfile(serializeProjectLockfile(lockfile))).to.deep.equal(lockfile);
    });

    it('rejects a mapping without source, naming source', () => {
      expect(() =>
        parseProjectLockfile('cliVersion: 3.2.0\npackages:\n  - name: business-partner-portal\n'),
      ).to.throw(/source/);
    });

    it('rejects a mapping with an empty source', () => {
      expect(() =>
        parseProjectLockfile('cliVersion: 3.2.0\npackages:\n  - name: portal\n    source: ""\n'),
      ).to.throw(/source/);
    });

    it('rejects a mapping without name', () => {
      expect(() =>
        parseProjectLockfile('cliVersion: 3.2.0\npackages:\n  - source: https://example.com/x.repo\n'),
      ).to.throw(/name/);
    });

    it('rejects an unknown field in an entry, naming it', () => {
      expect(() =>
        parseProjectLockfile(
          'cliVersion: 3.2.0\npackages:\n  - name: portal\n    source: https://example.com/x.repo\n    version: 3.2.0\n',
        ),
      ).to.throw(/version/);
    });

    it('rejects a lockfile without a CLI version', () => {
      expect(() => parseProjectLockfile('packages: []\n')).to.throw(/cliVersion/);
    });

    it('rejects a lockfile whose packages are not a list of names', () => {
      expect(() => parseProjectLockfile('cliVersion: 2.1.0\npackages: tools\n')).to.throw(/packages/);
    });

    it('rejects an unknown field', () => {
      expect(() => parseProjectLockfile('cliVersion: 2.1.0\npackages: []\nextra: 1\n')).to.throw(/extra/);
    });

    it('reads pipeline as the declared set and leaves the key out when absent', () => {
      expect(parseProjectLockfile('cliVersion: 2.1.0\npackages: []\npipeline: github/coolify\n')).to.deep.equal({
        cliVersion: '2.1.0',
        packages: [],
        pipeline: 'github/coolify',
      });
      expect(parseProjectLockfile('cliVersion: 2.1.0\npackages: []\n')).to.not.have.property('pipeline');
    });

    for (const value of ['github', '""', 'a/b/c', '/coolify', 'github/', '1', '[github, coolify]']) {
      it(`rejects pipeline: ${value}, naming the field`, () => {
        expect(() => parseProjectLockfile(`cliVersion: 2.1.0\npackages: []\npipeline: ${value}\n`)).to.throw(
          /pipeline/,
        );
      });
    }

    it('still rejects another unknown field when pipeline is present', () => {
      expect(() =>
        parseProjectLockfile('cliVersion: 2.1.0\npackages: []\npipeline: github/coolify\nextra: 1\n'),
      ).to.throw(/extra/);
    });
  });

  describe('file IO', () => {
    let directory: string;

    beforeEach(() => {
      directory = mkdtempSync(join(tmpdir(), 'project-lockfile-'));
    });

    afterEach(() => {
      rmSync(directory, { force: true, recursive: true });
    });

    it('writes aurora.lock.yaml at the project root and reads it back', () => {
      writeProjectLockfile(directory, { cliVersion: '2.1.0', packages: [{ name: 'tools' }] });

      expect(PROJECT_LOCKFILE_FILE).to.equal('aurora.lock.yaml');
      expect(readFileSync(join(directory, 'aurora.lock.yaml'), 'utf8')).to.equal(
        'cliVersion: 2.1.0\npackages:\n  - tools\n',
      );
      expect(readProjectLockfile(directory)).to.deep.equal({ cliVersion: '2.1.0', packages: [{ name: 'tools' }] });
    });

    it('returns undefined when the project has no lockfile', () => {
      expect(readProjectLockfile(directory)).to.equal(undefined);
    });

    it('names the file in a parse error', () => {
      writeFileSync(join(directory, 'aurora.lock.yaml'), 'packages: []\n');

      expect(() => readProjectLockfile(directory)).to.throw(/aurora\.lock\.yaml/);
    });
  });
});
