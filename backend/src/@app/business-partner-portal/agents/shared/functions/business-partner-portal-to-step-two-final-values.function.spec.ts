import {
  businessPartnerPortalToStepTwoFinalValues,
  type BusinessPartnerPortalStepTwoFinalValuesInput,
} from './business-partner-portal-to-step-two-final-values.function.js';

const position = { positionNumber: 1, description: 'Widget', quantity: 2, positionTotal: 100 };
const asked = (scope: 'HEADER' | 'LINE', code: string, origin: 'FIXED' | 'CUSTOM' = 'FIXED') => ({
  scope,
  origin,
  code,
});
const reading = (replacedFields: string[]) => ({
  step: 'STEP_TWO',
  agent: 'invoice-fields',
  runId: 'run-2',
  replacedFields,
});

interface Scenario {
  requested?: ReturnType<typeof asked>[];
  replacedFields?: string[];
  readings?: unknown[];
  header?: Record<string, unknown>;
  positions?: Record<string, unknown>[];
  snapshotHeader?: Record<string, unknown>;
}

function input({
  requested = [asked('HEADER', 'dueDate'), asked('LINE', 'quantity')],
  replacedFields = ['dueDate', 'positions[1].quantity'],
  readings,
  header = {},
  positions = [position],
  snapshotHeader = {},
}: Scenario = {}) {
  return {
    snapshot: {
      header: { dueDate: '2026-06-01', supplierTin: 'X1', totalAmount: 121, ...snapshotHeader },
      positions: [{ position, taxes: [] }],
      stepTwo: { requested },
      readings: readings ?? [reading(replacedFields)],
    },
    invoice: {
      header: { dueDate: '2026-06-01', supplierTin: 'X1', totalAmount: '121.00', ...header },
      positions,
    },
    customFieldKeys: { all: ['costCenter', 'iban'], encrypted: ['iban'] },
  } as unknown as BusinessPartnerPortalStepTwoFinalValuesInput;
}

const map = (scenario?: Scenario) => businessPartnerPortalToStepTwoFinalValues(input(scenario));

describe('businessPartnerPortalToStepTwoFinalValues', () => {
  it('names every asked field and gives no value while nobody changed what the run wrote', () => {
    expect(map()).toEqual({
      header: [{ code: 'dueDate' }],
      lines: [{ positionNumber: 1, fields: [{ code: 'quantity' }] }],
    });
  });

  it('gives, as text, the value a person put over the one the run wrote', () => {
    const values = map({
      header: { dueDate: '2026-07-01' },
      positions: [{ ...position, quantity: '3.0000' }],
    });

    expect(values).toEqual({
      header: [{ code: 'dueDate', value: '2026-07-01' }],
      lines: [{ positionNumber: 1, fields: [{ code: 'quantity', value: '3' }] }],
    });
  });

  it('gives no value for a field the run did not write', () => {
    const values = map({ replacedFields: [], header: { dueDate: '2026-07-01' } });

    expect(values!.header).toEqual([{ code: 'dueDate' }]);
  });

  it('gives no value for a column the supplier master or a save writes', () => {
    const values = map({
      requested: [asked('HEADER', 'supplierTin'), asked('HEADER', 'totalAmount')],
      replacedFields: ['supplierTin', 'totalAmount'],
      header: { supplierTin: 'MASTER', totalAmount: '200.00' },
    });

    expect(values).toEqual({ header: [{ code: 'supplierTin' }, { code: 'totalAmount' }] });
  });

  it('never names an ENCRYPTED field, which no model was asked', () => {
    const values = map({
      requested: [asked('HEADER', 'iban', 'CUSTOM'), asked('HEADER', 'costCenter', 'CUSTOM')],
      replacedFields: ['costCenter'],
    });

    expect(values).toEqual({ header: [{ code: 'costCenter' }] });
  });

  it('sends no list when an asked custom field has no definition anymore', () => {
    expect(map({ requested: [asked('HEADER', 'gone', 'CUSTOM')] })).toBeNull();
  });

  it('sends nothing when two step 2 readings share the list of asked fields', () => {
    expect(map({ readings: [reading([]), reading(['dueDate'])] })).toBeNull();
  });

  it('sends no line when the positions are no longer the ones the run listed', () => {
    const values = map({ positions: [position, { ...position, positionNumber: 2 }] });

    expect(values).toEqual({ header: [{ code: 'dueDate' }] });
  });

  it('sends nothing for a run that was asked no field', () => {
    expect(map({ requested: [] })).toBeNull();
  });
});
