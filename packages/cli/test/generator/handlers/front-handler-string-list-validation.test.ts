/**
 * `dialog-string-list` / `inline-string-list` fail-fast.
 *
 * Both widgets edit a `string[]`, so they are valid ONLY on `type: array` with
 * `arrayOptions.type: varchar`. Any other declaration used to be silently dropped (a scalar) or
 * rendered by another partial (an enum array); it now aborts generation with an error naming the
 * `<bc>/<module>.<property>`, the declared widget, the actual type and the valid declaration —
 * BEFORE any file is written (same hoisting as `validateGridMultiNotInDialog`).
 *
 * `validateStringListWidgets` is a pure schema check, so it needs no disk or template rendering.
 * The nested `generateFrontModule` block exercises the real entry point in a temp-dir sandbox and
 * asserts the translations directory `generateTranslationFiles` would create never appears.
 */

import { expect } from 'chai';
import fs from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

import type {
  GenerationContext,
  ModuleDefinitionSchema,
  Property,
} from '../../../src/generator/domain/model.js';

import {
  generateFrontModule,
  validateStringListWidgets,
} from '../../../src/generator/handlers/front.handler.js';

function makeSchema(property: Partial<Property>): ModuleDefinitionSchema {
  return {
    aggregateName: 'OAuthClient',
    aggregateProperties: [
      { name: 'id', nullable: false, primaryKey: true, type: 'id' },
      { maxLength: 120, name: 'name', nullable: false, type: 'varchar' },
      { name: 'redirectUris', nullable: true, ...property } as Property,
    ],
    boundedContextName: 'o-auth',
    excludedFiles: [],
    excludedOperations: [],
    hasAuditing: false,
    hasOAuth: false,
    hasTenant: false,
    moduleName: 'client',
    moduleNames: 'clients',
  };
}

const widget = (type: string) => ({ property: {} as never, type }) as Property['widget'];

function makeCtx(schema: ModuleDefinitionSchema): GenerationContext {
  return {
    baseDir: '',
    flags: {},
    lockFiles: [],
    overwrittenFiles: [],
    packageOwnedBoundedContexts: new Map(),
    schema,
    scope: 'front',
  };
}

describe('string-list widgets fail-fast', () => {
  describe('validateStringListWidgets — pure schema check', () => {
    it('throws for a scalar varchar declaring dialog-string-list', () => {
      const schema = makeSchema({ type: 'varchar', widget: widget('dialog-string-list') });

      expect(() => validateStringListWidgets(schema)).to.throw(
        /\[string-list ERROR\] o-auth\/client\.redirectUris declares widget\.type: 'dialog-string-list' but is type: 'varchar'\. This widget requires type: array with arrayOptions\.type: varchar\./,
      );
    });

    it('throws for an enum array declaring inline-string-list and names the array element type', () => {
      const schema = makeSchema({
        arrayOptions: { enumOptions: ['A'], type: 'enum' },
        type: 'array',
        widget: widget('inline-string-list'),
      } as Partial<Property>);

      expect(() => validateStringListWidgets(schema)).to.throw(
        /o-auth\/client\.redirectUris declares widget\.type: 'inline-string-list' but is type: 'array', arrayOptions\.type: 'enum'\. This widget requires/,
      );
    });

    it('throws for an array with no arrayOptions', () => {
      const schema = makeSchema({ type: 'array', widget: widget('dialog-string-list') });

      expect(() => validateStringListWidgets(schema)).to.throw(
        /but is type: 'array'\. This widget requires/,
      );
    });

    it('does NOT throw for a varchar array, whichever string-list widget it declares', () => {
      for (const type of ['dialog-string-list', 'inline-string-list']) {
        const schema = makeSchema({
          arrayOptions: { type: 'varchar' },
          type: 'array',
          widget: widget(type),
        } as Partial<Property>);

        expect(() => validateStringListWidgets(schema)).to.not.throw();
      }
    });

    it('does NOT touch properties declaring any other widget or none', () => {
      expect(() =>
        validateStringListWidgets(makeSchema({ type: 'varchar', widget: widget('color-picker') })),
      ).to.not.throw();
      expect(() => validateStringListWidgets(makeSchema({ type: 'varchar' }))).to.not.throw();
    });
  });

  describe('generateFrontModule — fail-fast runs BEFORE any file is written', () => {
    let tempDir: string;
    let originalCwd: string;

    beforeEach(() => {
      originalCwd = process.cwd();
      tempDir = fs.mkdtempSync(path.join(tmpdir(), 'aurora-front-module-string-list-'));
      process.chdir(tempDir);
    });

    afterEach(() => {
      process.chdir(originalCwd);
      fs.rmSync(tempDir, { force: true, recursive: true });
    });

    it('throws AND leaves the translations directory (step 1 of generateFrontModule) unwritten', async () => {
      const schema = makeSchema({ type: 'varchar', widget: widget('inline-string-list') });

      let thrown: Error | undefined;
      try {
        await generateFrontModule(makeCtx(schema));
      } catch (error) {
        thrown = error as Error;
      }

      expect(thrown, 'generateFrontModule must throw for a string-list widget on a varchar').to
        .exist;
      expect(thrown!.message).to.match(/o-auth\/client\.redirectUris/);
      expect(fs.existsSync(path.join('public', 'i18n', 'o-auth'))).to.equal(false);
    });
  });
});
