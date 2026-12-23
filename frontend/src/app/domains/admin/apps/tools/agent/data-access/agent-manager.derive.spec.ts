import { CombinedGraphQLErrors } from '@apollo/client/errors';
import {
  defaultUsagePeriod,
  descriptionEntries,
  descriptionRecord,
  inputFieldRows,
  newestMajor,
  readAgentApiError,
  usagePeriodBounds,
} from './agent-manager.derive';

describe('agent manager derivations', () => {
  it('takes the major version with the highest number as the newest', () => {
    expect(newestMajor([{ number: 1 }, { number: 3 }, { number: 2 }])).toEqual({ number: 3 });
    expect(newestMajor([])).toBeNull();
  });

  it('lists the input fields a template can use, nested ones included', () => {
    const definition = {
      requestedFields: {
        type: 'list',
        items: { type: 'object', fields: { key: { type: 'text' } } },
      },
      supplier: { type: 'object', required: false, fields: { name: { type: 'text' } } },
      language: { type: 'text' },
    };

    expect(inputFieldRows(definition)).toEqual([
      { path: 'requestedFields', type: 'list', required: true },
      { path: 'requestedFields[].key', type: 'text', required: true },
      { path: 'supplier', type: 'object', required: false },
      { path: 'supplier.name', type: 'text', required: true },
      { path: 'language', type: 'text', required: true },
    ]);
  });

  it('turns the descriptions into editable entries and back', () => {
    const descriptions = { header: 'The header', 'header.total': 'Total' };
    const entries = descriptionEntries(descriptions);

    expect(entries).toEqual([
      { path: 'header', text: 'The header' },
      { path: 'header.total', text: 'Total' },
    ]);
    expect(descriptionRecord(entries)).toEqual(descriptions);
  });

  it('starts the period at the first day of the current UTC month', () => {
    expect(defaultUsagePeriod(new Date('2026-12-23T23:30:00-02:00'))).toEqual({
      from: '2026-12-01',
      to: '2026-12-24',
    });
  });

  it('includes the whole last day of the period', () => {
    expect(usagePeriodBounds('2026-12-01', '2026-12-31')).toEqual({
      from: '2026-12-01T00:00:00.000Z',
      to: '2027-01-01T00:00:00.000Z',
    });
    expect(usagePeriodBounds('2026-12-02', '2026-12-01')).toBeNull();
    expect(usagePeriodBounds(null, '2026-12-01')).toBeNull();
  });

  it('reads the structured fields of a refusal of the API', () => {
    const error = new CombinedGraphQLErrors({
      errors: [
        {
          message: 'Bad Request Exception',
          extensions: {
            code: 'BAD_REQUEST',
            originalError: {
              statusCode: 400,
              message: 'These fields got worse than the threshold: cif. Write a reason',
              translation: 'tools.error.agentActivationRegression',
              placeholders: { fields: 'cif' },
              fields: ['cif'],
            },
          },
        },
      ],
    });

    expect(readAgentApiError(error)).toEqual({
      translation: 'tools.error.agentActivationRegression',
      message: 'These fields got worse than the threshold: cif. Write a reason',
      fields: ['cif'],
    });
  });

  it('keeps the message of an error that has no body of the API', () => {
    expect(readAgentApiError(new Error('Failed to fetch'))).toEqual({
      translation: null,
      message: 'Failed to fetch',
      fields: [],
    });
  });
});
