import { assertHttpMonitorDeclaration } from './http-monitor-declaration.function.js';

describe('assertHttpMonitorDeclaration', () => {
  it.each([
    [{ system: 'sap', level: 'PAYLOAD' }],
    [{ system: 'microsoft-graph', level: 'METADATA' }],
    [{ system: 'a1-b2', level: 'PAYLOAD', maskedBodyFields: ['access_token', 'client_secret'] }],
    [{ system: 'x'.repeat(63), level: 'METADATA', maskedBodyFields: [] }],
  ])('accepts %j', (declaration) => {
    expect(() => assertHttpMonitorDeclaration(declaration as never)).not.toThrow();
  });

  it.each([
    ['empty system', { system: '', level: 'PAYLOAD' }],
    ['upper case system', { system: 'SAP', level: 'PAYLOAD' }],
    ['underscore system', { system: 'sap_x', level: 'PAYLOAD' }],
    ['leading hyphen', { system: '-sap', level: 'PAYLOAD' }],
    ['trailing hyphen', { system: 'sap-', level: 'PAYLOAD' }],
    ['double hyphen', { system: 'sap--x', level: 'PAYLOAD' }],
    ['64 characters', { system: 'x'.repeat(64), level: 'PAYLOAD' }],
    ['unknown level', { system: 'sap', level: 'FULL' }],
    ['missing level', { system: 'sap' }],
    ['non-string field', { system: 'sap', level: 'PAYLOAD', maskedBodyFields: ['ok', 3] }],
    ['non-array fields', { system: 'sap', level: 'PAYLOAD', maskedBodyFields: 'token' }],
  ])('rejects %s', (_label, declaration) => {
    expect(() => assertHttpMonitorDeclaration(declaration as never)).toThrow(
      /HTTP monitor declaration/,
    );
  });

  it('names the system in the message', () => {
    expect(() => assertHttpMonitorDeclaration({ system: 'sap', level: 'FULL' } as never)).toThrow(
      /'sap'/,
    );
  });
});
