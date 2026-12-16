import en from '../../../../i18n/en.json';
import es from '../../../../i18n/es.json';

function flattenKeys(catalog: object, prefix = ''): string[] {
  return Object.entries(catalog).flatMap(([key, value]) => {
    const path = prefix ? `${prefix}.${key}` : key;
    return typeof value === 'object' && value !== null ? flattenKeys(value, path) : [path];
  });
}

describe('translation catalogs of the item-resolution process', () => {
  // The server answers these with a `translation` key and parameters; a missing one shows the English message
  it.each([
    'stateMachineTransitionForbidden',
    'stateMachineManualTransitionNotFound',
    'stateMachineAutomaticTransitionNotFound',
    'stateMachineInitialStateMissing',
    'stateMachineNotRegistered',
  ])('declare the server error automation.error.%s', (key) => {
    expect(flattenKeys(en)).toContain(`automation.error.${key}`);
    expect(flattenKeys(es)).toContain(`automation.error.${key}`);
  });
});
