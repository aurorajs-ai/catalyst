import type { TableId } from '@aurora';

/**
 * The viewer's table identity depends on the report, and the report comes from the loaded record,
 * never from the URL: before the record loads there is no id (the viewer renders no column toggle).
 */
export function reportViewerTableId(reportId: string | null | undefined): TableId | null {
  return reportId ? `reporting.report.viewer.${reportId}` : null;
}
