/**
 * Words that say what kind of company a supplier is, not which one: they appear in the read name or
 * in the master name by chance of how each was typed. Compared after the dots are removed, so
 * `S.L.U.` and `SLU` are the same entry.
 */
const SUPPLIER_NAME_LEGAL_FORMS = new Set(['SA', 'SL', 'SLU', 'SAU', 'SLL', 'SLNE', 'SC', 'CB']);

/** Scores are ratios like 7/10, so `0.7 - 0.4` lands under `0.3`: comparisons need a tolerance. */
const SCORE_EPSILON = 1e-9;

export interface BusinessPartnerPortalSupplierNameCandidate {
  id: string;
  name: string | null | undefined;
}

export interface BusinessPartnerPortalSupplierNameScore {
  id: string;
  name: string | null;
  score: number;
}

export interface BusinessPartnerPortalSupplierNameChoice {
  /** The candidate that wins clearly, or null when the invoice must go to review. */
  winnerId: string | null;
  /** One entry per candidate, in the order received. */
  scores: BusinessPartnerPortalSupplierNameScore[];
}

/**
 * Distinguishing words of a supplier name: upper-cased, without accents, dots or other punctuation,
 * without legal forms and without repeated words.
 */
export function businessPartnerPortalSupplierNameWords(name: string | null | undefined): string[] {
  const words = (name ?? '')
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toUpperCase()
    // Dots vanish instead of splitting, otherwise `S.L.` would become the words `S` and `L`.
    .replace(/\./g, '')
    .split(/[^A-Z0-9]+/)
    .filter((word) => word !== '' && !SUPPLIER_NAME_LEGAL_FORMS.has(word));

  return [...new Set(words)];
}

/**
 * Share of the words of the SHORTER name found in the other one, so an extra prefix or suffix on
 * either side does not penalize. 0 when either name has no distinguishing words.
 */
export function businessPartnerPortalSupplierNameScore(
  first: string | null | undefined,
  second: string | null | undefined,
): number {
  const firstWords = businessPartnerPortalSupplierNameWords(first);
  const secondWords = businessPartnerPortalSupplierNameWords(second);
  const shorter = firstWords.length <= secondWords.length ? firstWords : secondWords;
  const longer = shorter === firstWords ? secondWords : firstWords;

  if (shorter.length === 0) return 0;

  return shorter.filter((word) => longer.includes(word)).length / shorter.length;
}

/**
 * Tie-break among suppliers that already share the invoice CIF: the read name corrects no data, it
 * only chooses among valid suppliers. A winner needs `threshold` and a lead of at least `margin`
 * over the runner-up; a tie is never a win, whatever the margin.
 *
 * @rule BR-BPP-PURCHASE-INVOICE-HEADER-059
 */
export function businessPartnerPortalChooseSupplierByName({
  readName,
  candidates,
  threshold,
  margin,
}: {
  readName: string | null | undefined;
  candidates: BusinessPartnerPortalSupplierNameCandidate[];
  threshold: number;
  margin: number;
}): BusinessPartnerPortalSupplierNameChoice {
  const scores = candidates.map(({ id, name }) => ({
    id,
    name: name ?? null,
    score: businessPartnerPortalSupplierNameScore(readName, name),
  }));
  const [best, second] = [...scores].sort((a, b) => b.score - a.score);
  const lead = best.score - (second?.score ?? 0);
  const isClearWinner =
    best.score >= threshold - SCORE_EPSILON && lead > 0 && lead >= margin - SCORE_EPSILON;

  return { winnerId: isClearWinner ? best.id : null, scores };
}
