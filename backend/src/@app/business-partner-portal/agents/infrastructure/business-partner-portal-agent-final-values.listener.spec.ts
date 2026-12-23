import { ToolsAgentRunError } from '@bridges/tools/agent/index.js';
import { Logger } from '@nestjs/common';

import { BusinessPartnerPortalAgentFinalValuesListener } from './business-partner-portal-agent-final-values.listener.js';

const stepOne = {
  step: 'STEP_ONE',
  agent: 'invoice-step-one',
  version: '1.0',
  runId: 'run-1',
  model: 'm',
  replacedFields: [],
};
const stepTwo = {
  step: 'STEP_TWO',
  agent: 'invoice-fields',
  version: '1.0',
  runId: 'run-2',
  model: 'm',
  replacedFields: ['dueDate'],
};
const answer = {
  classification: { isInvoice: true },
  header: { invoiceDate: '2026-05-03' },
  lines: [],
  taxes: [],
};
const extractedData = (readings: unknown[]) => ({
  header: { invoiceDate: '2026-05-03', dueDate: '2026-06-01' },
  positions: [],
  taxBreakdowns: [],
  stepTwo: { requested: [{ scope: 'HEADER', origin: 'FIXED', code: 'dueDate' }] },
  readings,
});

describe('BusinessPartnerPortalAgentFinalValuesListener', () => {
  const findInvoice = { main: vi.fn() };
  const getPositions = { main: vi.fn() };
  const getPositionTaxes = { main: vi.fn() };
  const getBreakdowns = { main: vi.fn() };
  const findDocument = { main: vi.fn() };
  const definitions = { listActiveDefinitions: vi.fn() };
  const runner = { recordFinal: vi.fn() };
  let warn: ReturnType<typeof vi.spyOn>;
  let listener: BusinessPartnerPortalAgentFinalValuesListener;

  const approve = () => listener.onApproved({ invoiceId: 'inv-1' });
  const invoiceReadBy = (readings: unknown[]) =>
    findInvoice.main.mockResolvedValue({
      id: 'inv-1',
      invoiceDate: '2026-03-05',
      dueDate: '2026-07-01',
      extractedData: extractedData(readings),
    });

  beforeEach(() => {
    vi.clearAllMocks();
    warn = vi.spyOn(Logger.prototype, 'warn').mockImplementation(() => {});
    invoiceReadBy([stepOne, stepTwo]);
    getPositions.main.mockResolvedValue([]);
    getPositionTaxes.main.mockResolvedValue([]);
    getBreakdowns.main.mockResolvedValue([]);
    findDocument.main.mockResolvedValue({ ocrData: answer });
    definitions.listActiveDefinitions.mockResolvedValue([]);
    runner.recordFinal.mockResolvedValue(undefined);
    listener = new BusinessPartnerPortalAgentFinalValuesListener(
      findInvoice as never,
      getPositions as never,
      getPositionTaxes as never,
      getBreakdowns as never,
      findDocument as never,
      definitions as never,
      runner as never,
    );
  });

  it('records the accepted values of each run with the definition of its agent', async () => {
    await approve();

    expect(findDocument.main).toHaveBeenCalledWith({
      where: { purchaseInvoiceHeaderId: { eq: 'inv-1' } },
    });
    expect(
      runner.recordFinal.mock.calls.map(([definition, runId, values]) => [
        definition.code,
        runId,
        values.header,
      ]),
    ).toEqual([
      ['invoice-step-one', 'run-1', { invoiceDate: '2026-03-05' }],
      ['invoice-fields', 'run-2', [{ code: 'dueDate', value: '2026-07-01' }]],
    ]);
  });

  it('leaves out the ENCRYPTED custom fields the definitions name', async () => {
    findInvoice.main.mockResolvedValue({
      id: 'inv-1',
      extractedData: {
        ...extractedData([stepTwo]),
        stepTwo: {
          requested: [
            { scope: 'HEADER', origin: 'CUSTOM', code: 'costCenter' },
            { scope: 'HEADER', origin: 'CUSTOM', code: 'iban' },
          ],
        },
      },
    });
    definitions.listActiveDefinitions.mockResolvedValueOnce([
      { key: 'costCenter', type: 'TEXT' },
      { key: 'iban', type: 'ENCRYPTED' },
    ]);

    await approve();

    expect(runner.recordFinal.mock.calls[0]![2]).toEqual({ header: [{ code: 'costCenter' }] });
  });

  it('skips a reading that names only a prompt version', async () => {
    invoiceReadBy([{ step: 'STEP_ONE', model: 'm', promptVersion: 'v1', replacedFields: [] }]);

    await approve();

    expect(runner.recordFinal).not.toHaveBeenCalled();
    expect(findDocument.main).not.toHaveBeenCalled();
    expect(getPositions.main).not.toHaveBeenCalled();
  });

  it('records nothing for the first reading of an invoice without the stored answer', async () => {
    findDocument.main.mockResolvedValue(null);

    await approve();

    expect(runner.recordFinal.mock.calls.map(([, runId]) => runId)).toEqual(['run-2']);
    expect(warn).not.toHaveBeenCalled();
  });

  it('logs the agent and the error name of a failure and goes on with the next run', async () => {
    runner.recordFinal.mockRejectedValueOnce(new TypeError('secret 2026-03-05'));

    await expect(approve()).resolves.toBeUndefined();

    expect(runner.recordFinal).toHaveBeenCalledTimes(2);
    expect(warn.mock.calls).toEqual([
      ['The final values of a run of the agent invoice-step-one were not recorded: TypeError'],
    ]);
  });

  it('says nothing when a person is already classifying the differences of a run', async () => {
    runner.recordFinal.mockRejectedValue(
      new ToolsAgentRunError('RUN_ALREADY_REVIEWED', 'reviewed'),
    );

    await approve();

    expect(warn).not.toHaveBeenCalled();
  });

  it('never throws when the invoice cannot be read', async () => {
    findInvoice.main.mockRejectedValue(new RangeError('down'));

    await expect(approve()).resolves.toBeUndefined();

    expect(warn.mock.calls).toEqual([
      ['The final values of an approved invoice were not recorded: RangeError'],
    ]);
  });
});
