/**
 * Reads a `blueprint/<bc>/processes.yaml` for the consumers that need the processes themselves (the manual
 * dossier and the manual compile). Schema and reference errors are `validate.ts`'s job: a shape this
 * reader cannot use is skipped instead of reported.
 */
import { parse as parseYaml } from 'yaml';

export type ProcessStatus = 'planned' | 'active' | 'retired';

export interface CatalogProcessStep {
  screen: string;
  optional?: boolean;
}

export interface CatalogProcess {
  id: string;
  goal: string;
  status: ProcessStatus;
  steps: CatalogProcessStep[];
  rules: string[];
}

export const STATUSES: readonly string[] = ['planned', 'active', 'retired'];

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

export const parseProcesses = (text: string): CatalogProcess[] => {
  let document: unknown;
  try {
    document = parseYaml(text);
  } catch {
    return [];
  }
  if (!isRecord(document) || !Array.isArray(document['processes'])) return [];

  return document['processes'].flatMap((entry: unknown): CatalogProcess[] => {
    if (!isRecord(entry) || typeof entry['id'] !== 'string' || !STATUSES.includes(entry['status'] as string)) return [];
    const steps = (Array.isArray(entry['steps']) ? entry['steps'] : []).flatMap((step: unknown): CatalogProcessStep[] =>
      isRecord(step) && typeof step['screen'] === 'string'
        ? [step['optional'] === true ? { screen: step['screen'], optional: true } : { screen: step['screen'] }]
        : [],
    );
    const rules = (Array.isArray(entry['rules']) ? entry['rules'] : []).filter(
      (rule: unknown): rule is string => typeof rule === 'string',
    );
    return [
      { id: entry['id'], goal: String(entry['goal'] ?? ''), status: entry['status'] as ProcessStatus, steps, rules },
    ];
  });
};
