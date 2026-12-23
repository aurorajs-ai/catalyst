export interface ToolsAgentBatteryHitsRow {
  agentCaseId: string;
  versionId: string;
  /** Hit or miss per checked field. Null when the execution ended in error. */
  hits?: Record<string, boolean> | null;
  error?: string | null;
}

export interface ToolsAgentBatteryFieldComparison {
  field: string;
  /** Cases that check the field and ran without errors on both versions. */
  cases: number;
  candidateHits: number;
  activeHits: number;
  /** The repetitions of a version differ in some case. */
  isUnstable: boolean;
}

export interface ToolsAgentBatteryComparison {
  fields: ToolsAgentBatteryFieldComparison[];
  comparedCases: number;
  errorCases: number;
  errorCaseIds: string[];
  /** Cases whose verdict differs between the versions in some field. */
  differingCases: { agentCaseId: string; fields: string[] }[];
  /** Fields that lost more cases than the threshold. */
  worseFields: string[];
  hasPassed: boolean;
}

/**
 * Compares the hits of a candidate version with those of the active one, over the results of one
 * battery. A field of a case counts once, by the majority of its repetitions. A case with an error
 * in any repetition of either version is neither a hit nor a miss.
 */
export function toolsCompareAgentBatteryHits({
  results,
  candidateVersionId,
  activeVersionId,
  threshold,
}: {
  results: ToolsAgentBatteryHitsRow[];
  candidateVersionId: string;
  activeVersionId: string;
  threshold: number;
}): ToolsAgentBatteryComparison {
  const byCase = new Map<string, ToolsAgentBatteryHitsRow[]>();
  for (const row of results) {
    byCase.set(row.agentCaseId, [...(byCase.get(row.agentCaseId) ?? []), row]);
  }
  const fields = new Map<string, ToolsAgentBatteryFieldComparison>();
  let comparedCases = 0;
  const errorCaseIds: string[] = [];
  const differingCases: ToolsAgentBatteryComparison['differingCases'] = [];

  for (const [agentCaseId, rows] of byCase) {
    const candidate = rows.filter((row) => row.versionId === candidateVersionId);
    const active = rows.filter((row) => row.versionId === activeVersionId);

    if ([...candidate, ...active].some((row) => row.error || !row.hits)) {
      errorCaseIds.push(agentCaseId);
      continue;
    }
    if (candidate.length === 0 || active.length === 0) continue;
    comparedCases++;
    const differing: string[] = [];

    for (const field of Object.keys(candidate[0].hits!)) {
      const total = fields.get(field) ?? {
        field,
        cases: 0,
        candidateHits: 0,
        activeHits: 0,
        isUnstable: false,
      };
      const candidateVerdict = verdict(candidate, field);
      const activeVerdict = verdict(active, field);

      total.cases++;
      total.candidateHits += candidateVerdict.isHit ? 1 : 0;
      total.activeHits += activeVerdict.isHit ? 1 : 0;
      total.isUnstable ||= candidateVerdict.isUnstable || activeVerdict.isUnstable;
      fields.set(field, total);
      if (candidateVerdict.isHit !== activeVerdict.isHit) differing.push(field);
    }
    if (differing.length > 0) differingCases.push({ agentCaseId, fields: differing });
  }

  const worseFields = [...fields.values()]
    .filter((total) => total.activeHits - total.candidateHits > threshold)
    .map((total) => total.field);

  return {
    fields: [...fields.values()],
    comparedCases,
    errorCases: errorCaseIds.length,
    errorCaseIds,
    differingCases,
    worseFields,
    hasPassed: comparedCases > 0 && errorCaseIds.length === 0 && worseFields.length === 0,
  };
}

// The repetitions are 1, 3 or 5, so a majority always exists.
function verdict(
  rows: ToolsAgentBatteryHitsRow[],
  field: string,
): { isHit: boolean; isUnstable: boolean } {
  const hits = rows.filter((row) => row.hits![field]).length;

  return { isHit: hits * 2 > rows.length, isUnstable: hits > 0 && hits < rows.length };
}
