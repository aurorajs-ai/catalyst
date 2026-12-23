import type { BusinessPartnerPortalInvoiceOcrReading } from '@app/business-partner-portal/shared/invoice-ocr/index.js';
import type { ToolsAgentRunResult } from '@bridges/tools/agent/index.js';

/** @rule BR-BPP-PURCHASE-INVOICE-HEADER-069 */
export function businessPartnerPortalToAgentReading(
  agent: string,
  { version, runId, model }: ToolsAgentRunResult<unknown>,
): BusinessPartnerPortalInvoiceOcrReading {
  return { agent, version: version.number, runId, model };
}
