import type { ToolsAssistantModelUsage } from '../../domain/tools-assistant-model.port.js';

export type ToolsAssistantModelHosting = 'HOSTED' | 'SELF_HOSTED';

export interface ToolsAssistantModelCost {
  hosting: ToolsAssistantModelHosting | null;
  /** In the currency of the price table; `null` when the model is not in the table. */
  estimatedCost: number | null;
}

const TOKENS_PER_PRICE_UNIT = 1_000_000;

const isHosting = (value: unknown): value is ToolsAssistantModelHosting =>
  value === 'HOSTED' || value === 'SELF_HOSTED';

/**
 * Hosting and estimated cost of one answer, read only from the `tools.assistant.models` table
 * (a map by model id). A model absent from the table, or an entry that is malformed, gives `null`
 * for both: an unknown price is not a free one. A listed model priced at 0 gives cost 0.
 */
export function toolsAssistantEstimateModelCost(
  table: unknown,
  model: string,
  usage: ToolsAssistantModelUsage,
): ToolsAssistantModelCost {
  const unknownModel: ToolsAssistantModelCost = { hosting: null, estimatedCost: null };

  if (typeof table !== 'object' || table === null || Array.isArray(table)) return unknownModel;
  if (!Object.hasOwn(table, model)) return unknownModel;

  const entry: unknown = (table as Record<string, unknown>)[model];
  if (typeof entry !== 'object' || entry === null) return unknownModel;

  const { hosting, inputPricePerMTok, outputPricePerMTok } = entry as Record<string, unknown>;
  if (
    !isHosting(hosting) ||
    typeof inputPricePerMTok !== 'number' ||
    typeof outputPricePerMTok !== 'number'
  ) {
    return unknownModel;
  }

  return {
    hosting,
    estimatedCost:
      (usage.inputTokens * inputPricePerMTok) / TOKENS_PER_PRICE_UNIT +
      (usage.outputTokens * outputPricePerMTok) / TOKENS_PER_PRICE_UNIT,
  };
}
