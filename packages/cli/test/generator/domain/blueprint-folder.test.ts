import { expect } from 'chai';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { BLUEPRINT_FOLDER, SKIP_DIRECTORIES } from '../../../src/generator/domain/config.ts';
import { assertBlueprintFolderExists } from '../../../src/generator/domain/schema-loader.ts';

describe('blueprint folder', () => {
  it('is the folder named "blueprint"', () => {
    expect(BLUEPRINT_FOLDER).to.equal('blueprint');
  });

  it('is skipped by the directory walks, next to the other non-source directories', () => {
    expect(SKIP_DIRECTORIES).to.include(BLUEPRINT_FOLDER);
  });

  describe('assertBlueprintFolderExists', () => {
    let cwd: string;

    beforeEach(() => {
      cwd = mkdtempSync(join(tmpdir(), 'blueprint-folder-'));
    });

    afterEach(() => {
      rmSync(cwd, { force: true, recursive: true });
    });

    it('passes when the blueprint folder exists', () => {
      mkdirSync(join(cwd, BLUEPRINT_FOLDER));

      expect(() => assertBlueprintFolderExists(cwd)).to.not.throw();
    });

    it('fails naming the blueprint folder when it is missing', () => {
      expect(() => assertBlueprintFolderExists(cwd)).to.throw(
        `blueprint/ folder not found in ${cwd}`,
      );
    });

    it('names no folder other than blueprint/, even when another folder holds module definitions', () => {
      const other = join(cwd, 'declarations', 'iam');
      mkdirSync(other, { recursive: true });
      writeFileSync(join(other, 'account.module.yaml'), 'moduleName: account\n');

      let message = '';
      try {
        assertBlueprintFolderExists(cwd);
      } catch (error) {
        message = (error as Error).message;
      }

      expect(message.replace(cwd, '<cwd>')).to.equal('blueprint/ folder not found in <cwd>');
    });
  });
});
