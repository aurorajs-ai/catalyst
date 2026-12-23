import { CombinedGraphQLErrors } from '@apollo/client/errors';
import {
  defaultUsagePeriod,
  descriptionEntries,
  descriptionRecord,
  formatJson,
  groupCorrections,
  inputFieldRows,
  median,
  newestMajor,
  readAgentApiError,
  rowValue,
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
              params: { fields: 'cif' },
              fields: ['cif'],
            },
          },
        },
      ],
    });

    expect(readAgentApiError(error)).toEqual({
      translation: 'tools.error.agentActivationRegression',
      message: 'These fields got worse than the threshold: cif. Write a reason',
      params: { fields: 'cif' },
      fields: ['cif'],
    });
  });

  it('keeps the message of an error that has no body of the API', () => {
    expect(readAgentApiError(new Error('Failed to fetch'))).toEqual({
      translation: null,
      message: 'Failed to fetch',
      params: {},
      fields: [],
    });
  });

  it('finds the value of a field row of a battery inside an answer', () => {
    const answer = {
      total: 1210,
      header: [
        { key: 'invoiceDate', value: '2026-03-05' },
        { key: 'cif', value: 'B1' },
      ],
      lines: [{ fields: [{ key: 'vat', value: 21 }] }, { fields: [{ key: 'vat', value: 10 }] }],
    };
    const listKeys = { header: ['key'], 'lines[].fields': ['key'] };

    expect(rowValue(answer, 'total', listKeys)).toBe(1210);
    expect(rowValue(answer, 'header[invoiceDate]', listKeys)).toEqual({
      key: 'invoiceDate',
      value: '2026-03-05',
    });
    expect(rowValue(answer, 'lines[].fields[vat]', listKeys)).toEqual([
      { key: 'vat', value: 21 },
      { key: 'vat', value: 10 },
    ]);
    expect(rowValue(answer, 'header[missing]', listKeys)).toBeUndefined();
    expect(rowValue(null, 'total', listKeys)).toBeUndefined();
  });

  it('writes a value as readable text, and a dash for none', () => {
    expect(formatJson('2026-03-05')).toBe('2026-03-05');
    expect(formatJson({ a: 1 })).toBe('{\n  "a": 1\n}');
    expect(formatJson(0)).toBe('0');
    expect(formatJson(false)).toBe('false');
    expect(formatJson(null)).toBe('—');
    expect(formatJson(undefined)).toBe('—');
  });

  it('takes the median of the durations that there are', () => {
    expect(median([30, null, 10, 20])).toBe(20);
    expect(median([10, 20, 40, 30])).toBe(25);
    expect(median([null])).toBeNull();
  });

  it('groups the corrections by run, the newest run first', () => {
    const rows = [
      { id: 'a', runId: 'run-1', status: 'AGENT_ERROR', createdAt: '2026-12-20T10:00:00.000Z' },
      { id: 'b', runId: 'run-2', status: 'PENDING', createdAt: '2026-12-21T10:00:00.000Z' },
      { id: 'c', runId: 'run-1', status: 'DISCARDED', createdAt: '2026-12-20T10:00:00.000Z' },
    ];

    expect(groupCorrections(rows)).toEqual([
      {
        runId: 'run-2',
        createdAt: '2026-12-21T10:00:00.000Z',
        isPending: true,
        corrections: [rows[1]],
      },
      {
        runId: 'run-1',
        createdAt: '2026-12-20T10:00:00.000Z',
        isPending: false,
        corrections: [rows[0], rows[2]],
      },
    ]);
  });
});
