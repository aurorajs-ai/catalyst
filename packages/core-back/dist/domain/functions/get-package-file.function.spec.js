"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
const fs = __importStar(require("node:fs"));
const get_package_file_function_1 = require("./get-package-file.function");
jest.mock('node:fs');
describe('getPackageFile', () => {
    const mockedReadFileSync = fs.readFileSync;
    afterEach(() => {
        jest.restoreAllMocks();
    });
    test('should read package.json from the current working directory', () => {
        mockedReadFileSync.mockReturnValue('{}');
        (0, get_package_file_function_1.getPackageFile)();
        expect(mockedReadFileSync).toHaveBeenCalledWith(process.cwd() + '/package.json', 'utf8');
    });
    test('should parse and return the JSON content of package.json', () => {
        const packageContent = {
            name: '@aurorajs.dev/core-back',
            version: '1.0.6',
            description: 'Core library',
        };
        mockedReadFileSync.mockReturnValue(JSON.stringify(packageContent));
        const result = (0, get_package_file_function_1.getPackageFile)();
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
        const result = (0, get_package_file_function_1.getPackageFile)();
        expect(result.name).toBe('my-app');
        expect(result.version).toBe('2.0.0');
        expect(result.scripts).toEqual({ build: 'tsc', test: 'jest' });
        expect(result.dependencies).toEqual({ nestjs: '^10.0.0' });
    });
    test('should throw when package.json does not exist', () => {
        mockedReadFileSync.mockImplementation(() => {
            throw new Error('ENOENT: no such file or directory');
        });
        expect(() => (0, get_package_file_function_1.getPackageFile)()).toThrow('ENOENT: no such file or directory');
    });
    test('should throw when package.json contains invalid JSON', () => {
        mockedReadFileSync.mockReturnValue('{ invalid json }');
        expect(() => (0, get_package_file_function_1.getPackageFile)()).toThrow();
    });
});
//# sourceMappingURL=get-package-file.function.spec.js.map