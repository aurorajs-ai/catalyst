import type { Mock } from 'vitest';
import * as fs from 'node:fs';
import { getPackageFile } from './get-package-file.function.js';

vi.mock('node:fs');

describe('getPackageFile', () => {
  const mockedReadFileSync = fs.readFileSync as Mock;

  afterEach(() => {
    vi.restoreAllMocks();
  });

  test('should read package.json from the current working directory', () => {
    mockedReadFileSync.mockReturnValue('{}');

    getPackageFile();

    expect(mockedReadFileSync).toHaveBeenCalledWith(process.cwd() + '/package.json', 'utf8');
  });

  test('should parse and return the JSON content of package.json', () => {
    const packageContent = {
      name: '@aurorajs.dev/core-back',
      version: '1.0.6',
      description: 'Core library',
    };
    mockedReadFileSync.mockReturnValue(JSON.stringify(packageContent));

    const result = getPackageFile();

    expect(result).toEqual(packageContent);
  });

  test('should return an object with all package.json fields', () => {
    const packageContent = {
      name: 'my-app',
      version: '2.0.0',
      scripts: { build: 'tsc', test: 'jest' },
      dependencies: { nestjs: '^10.0.0' },
    };
    mockedReadFileSync.mockReturnValue(JSON.stringify(packageContent));

    const result = getPackageFile();

    expect(result.name).toBe('my-app');
    expect(result.version).toBe('2.0.0');
    expect(result.scripts).toEqual({ build: 'tsc', test: 'jest' });
    expect(result.dependencies).toEqual({ nestjs: '^10.0.0' });
  });

  test('should throw when package.json does not exist', () => {
    mockedReadFileSync.mockImplementation(() => {
      throw new Error('ENOENT: no such file or directory');
    });

    expect(() => getPackageFile()).toThrow('ENOENT: no such file or directory');
  });

  test('should throw when package.json contains invalid JSON', () => {
    mockedReadFileSync.mockReturnValue('{ invalid json }');

    expect(() => getPackageFile()).toThrow();
  });
});
