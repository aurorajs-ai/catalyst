/**
 * Tests for `mergeNavigationI18n`: a frontend package ships the navigation i18n fragment of its
 * bounded contexts and `catalyst add` merges it into the consumer's dictionaries add-if-missing.
 *
 * Uses a real temp-dir tree so the fs assertions are trustworthy.
 */

import { expect } from 'chai';
import * as fs from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { mergeNavigationI18n } from '../../../src/generator/handlers/handler-utils.ts';

describe('mergeNavigationI18n', () => {
  let tempDir: string;
  let fragmentDir: string;
  let frontendDir: string;

  const dictionary = (lang: string) => join(frontendDir, 'public', 'i18n', 'navigation', `${lang}.json`);
  const writeFragment = (lang: string, content: object) =>
    fs.writeFileSync(join(fragmentDir, `${lang}.json`), JSON.stringify(content));
  const writeDictionary = (lang: string, text: string) => {
    fs.mkdirSync(join(frontendDir, 'public', 'i18n', 'navigation'), { recursive: true });
    fs.writeFileSync(dictionary(lang), text);
  };

  beforeEach(() => {
    tempDir = join(tmpdir(), `aurora-nav-i18n-${Date.now()}-${Math.random().toString(36).slice(2)}`);
    fragmentDir = join(tempDir, 'fragment');
    frontendDir = join(tempDir, 'frontend');
    fs.mkdirSync(fragmentDir, { recursive: true });
    fs.mkdirSync(frontendDir, { recursive: true });
  });

  afterEach(() => {
    fs.rmSync(tempDir, { force: true, recursive: true });
  });

  it('appends the missing keys at the end, keeps the existing order and ends with a newline', () => {
    writeDictionary('es', '{\n  "Zeta": "Zeta",\n  "Alpha": "Alfa"\n}\n');
    writeFragment('es', { Beta: 'Beta es', Gamma: 'Gamma es' });

    mergeNavigationI18n(fragmentDir, frontendDir);

    expect(fs.readFileSync(dictionary('es'), 'utf8')).to.equal(
      '{\n  "Zeta": "Zeta",\n  "Alpha": "Alfa",\n  "Beta": "Beta es",\n  "Gamma": "Gamma es"\n}\n',
    );
  });

  it('never overwrites an existing value', () => {
    writeDictionary('es', '{\n  "Alpha": "Mi traducción"\n}\n');
    writeFragment('es', { Alpha: 'Alfa del paquete', Beta: 'Beta es' });

    mergeNavigationI18n(fragmentDir, frontendDir);

    expect(JSON.parse(fs.readFileSync(dictionary('es'), 'utf8'))).to.deep.equal({
      Alpha: 'Mi traducción',
      Beta: 'Beta es',
    });
  });

  it('is idempotent: a second run writes nothing', () => {
    writeDictionary('es', '{\n  "Alpha": "Alfa"\n}\n');
    writeFragment('es', { Beta: 'Beta es' });
    mergeNavigationI18n(fragmentDir, frontendDir);
    const merged = fs.readFileSync(dictionary('es'), 'utf8');
    const past = new Date('2020-01-01T00:00:00Z');
    fs.utimesSync(dictionary('es'), past, past);

    mergeNavigationI18n(fragmentDir, frontendDir);

    expect(fs.readFileSync(dictionary('es'), 'utf8')).to.equal(merged);
    expect(fs.statSync(dictionary('es')).mtime.getTime()).to.equal(past.getTime());
  });

  it('does not create a dictionary the consumer does not have', () => {
    writeDictionary('es', '{\n  "Alpha": "Alfa"\n}\n');
    writeFragment('es', { Beta: 'Beta es' });
    writeFragment('en', { Beta: 'Beta' });

    mergeNavigationI18n(fragmentDir, frontendDir);

    expect(fs.existsSync(dictionary('en'))).to.equal(false);
  });

  it('does nothing when the package ships no fragment for a language', () => {
    writeDictionary('en', '{\n  "Alpha": "Alpha"\n}\n');

    mergeNavigationI18n(fragmentDir, frontendDir);

    expect(fs.readFileSync(dictionary('en'), 'utf8')).to.equal('{\n  "Alpha": "Alpha"\n}\n');
  });
});
