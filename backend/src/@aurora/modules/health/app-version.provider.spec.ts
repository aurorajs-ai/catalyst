import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { readAppVersion } from './app-version.provider.js';

describe('readAppVersion', () => {
  let fakeDir: string;
  let fakePackageJsonPath: string;

  beforeEach(() => {
    fakeDir = fs.mkdtempSync(path.join(os.tmpdir(), 'app-version-test-'));
    fakePackageJsonPath = path.join(fakeDir, 'package.json');
    // Write a fake package.json with a known version
    fs.writeFileSync(
      fakePackageJsonPath,
      JSON.stringify({ name: 'aurora-back', version: '1.2.3' }),
      'utf-8',
    );
  });

  afterEach(() => {
    fs.rmSync(fakeDir, { recursive: true, force: true });
  });

  it('reads the version from a valid package.json', () => {
    const version = readAppVersion(fakePackageJsonPath);
    expect(version).toBe('1.2.3');
  });

  it('returns the sentinel "0.0.0" when the file does not exist', () => {
    const version = readAppVersion('/non/existent/package.json');
    expect(version).toBe('0.0.0');
  });

  it('returns the sentinel "0.0.0" when the file is not valid JSON', () => {
    fs.writeFileSync(fakePackageJsonPath, 'not-json', 'utf-8');
    const version = readAppVersion(fakePackageJsonPath);
    expect(version).toBe('0.0.0');
  });

  it('returns the sentinel "0.0.0" when the version field is missing', () => {
    fs.writeFileSync(fakePackageJsonPath, JSON.stringify({ name: 'aurora-back' }), 'utf-8');
    const version = readAppVersion(fakePackageJsonPath);
    expect(version).toBe('0.0.0');
  });

  it('returns the sentinel "0.0.0" when the package name is NOT "aurora-back"', () => {
    // FIX 3: last-resort previously returned an unrelated package.json (e.g. the monorepo
    // root "aurora-catalyst") whose version would silently become the reported backend version.
    // Guard: readAppVersion validates name === "aurora-back" and returns the sentinel on mismatch.
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'app-version-name-test-'));
    const wrongNamePkg = path.join(tmpDir, 'package.json');
    fs.writeFileSync(
      wrongNamePkg,
      JSON.stringify({ name: 'aurora-catalyst', version: '9.9.9' }),
      'utf-8',
    );

    try {
      const version = readAppVersion(wrongNamePkg);
      expect(version).toBe('0.0.0');
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });
});
