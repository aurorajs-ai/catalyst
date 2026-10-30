export interface RetrievalCheck {
  isHit: boolean;
  /** Expected sections that were not among the candidates sent. */
  missing: string[];
}

/** Reported apart from the answer, so retrieval and generation fail separately (design D13). */
export function retrievalCheck(
  expectedSectionIds: string[],
  sentSectionIds: string[],
): RetrievalCheck {
  const sent = new Set(sentSectionIds);
  const missing = expectedSectionIds.filter((id) => !sent.has(id));

  return { isHit: missing.length === 0, missing };
}
