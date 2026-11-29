import { reportViewerTableId } from './report-viewer-table-id';

describe('reportViewerTableId', () => {
  it('builds the id from the loaded report id', () => {
    expect(reportViewerTableId('r1')).toBe('reporting.report.viewer.r1');
  });

  it('gives two reports two different ids', () => {
    expect(reportViewerTableId('r1')).not.toBe(reportViewerTableId('r2'));
  });

  it.each([null, undefined, ''])('builds no id before the record has loaded (%s)', (id) => {
    expect(reportViewerTableId(id)).toBeNull();
  });
});
