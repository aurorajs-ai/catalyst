import {
  businessPartnerPortalChooseSupplierByName,
  businessPartnerPortalSupplierNameScore,
  businessPartnerPortalSupplierNameWords,
} from './business-partner-portal-supplier-name-match.function.js';

describe('businessPartnerPortalSupplierNameWords', () => {
  it('upper-cases, strips accents and punctuation and splits by words', () => {
    expect(businessPartnerPortalSupplierNameWords('Hotel Córvela, Madrid-Center')).toEqual([
      'HOTEL',
      'CORVELA',
      'MADRID',
      'CENTER',
    ]);
  });

  it.each(['S.A.', 'S.L.', 'SL', 'sa', 'S.L.U.', 'SLU', 'S.A.U.', 'SAU'])(
    'drops the legal form %s',
    (legalForm) => {
      expect(businessPartnerPortalSupplierNameWords(`Corvela Madrid ${legalForm}`)).toEqual([
        'CORVELA',
        'MADRID',
      ]);
    },
  );

  it('returns no words for null, empty or legal-form-only names', () => {
    expect(businessPartnerPortalSupplierNameWords(null)).toEqual([]);
    expect(businessPartnerPortalSupplierNameWords('  ')).toEqual([]);
    expect(businessPartnerPortalSupplierNameWords('S.L.')).toEqual([]);
  });

  it('keeps a word that only contains a legal form as a substring', () => {
    expect(businessPartnerPortalSupplierNameWords('Salas Slim')).toEqual(['SALAS', 'SLIM']);
  });
});

describe('businessPartnerPortalSupplierNameScore', () => {
  it('is the share of the words of the shorter name found in the other one', () => {
    expect(businessPartnerPortalSupplierNameScore('CORVELA MADRID', 'CORVELA MADRID CENTER')).toBe(
      1,
    );
    expect(
      businessPartnerPortalSupplierNameScore('CORVELA MADRID', 'APARTHOTEL CONVENCION ROBLEDA'),
    ).toBe(0);
    expect(businessPartnerPortalSupplierNameScore('CORVELA BARAJAS', 'CORVELA MADRID CENTER')).toBe(
      0.5,
    );
  });

  it('does not penalize an extra prefix or suffix', () => {
    expect(
      businessPartnerPortalSupplierNameScore(
        'HOTEL CORVELA MADRID CENTER',
        'CORVELA MADRID CENTER',
      ),
    ).toBe(1);
    expect(
      businessPartnerPortalSupplierNameScore(
        'CORVELA MADRID CENTER',
        'Hotel Corvela Madrid Center',
      ),
    ).toBe(1);
  });

  it('ignores accents, punctuation, case and legal forms', () => {
    expect(
      businessPartnerPortalSupplierNameScore(
        'Corvela Madrid Céntér, S.L.',
        'CORVELA MADRID CENTER',
      ),
    ).toBe(1);
  });

  it('is symmetric and counts repeated words once', () => {
    expect(businessPartnerPortalSupplierNameScore('MADRID MADRID', 'CORVELA MADRID')).toBe(1);
    expect(businessPartnerPortalSupplierNameScore('CORVELA MADRID', 'MADRID MADRID')).toBe(1);
  });

  it('is 0 when either name has no words', () => {
    expect(businessPartnerPortalSupplierNameScore(null, 'CORVELA')).toBe(0);
    expect(businessPartnerPortalSupplierNameScore('CORVELA', 'S.L.')).toBe(0);
  });
});

describe('businessPartnerPortalChooseSupplierByName', () => {
  const options = { threshold: 0.8, margin: 0.3 };
  const candidate = (id: string, name: string) => ({ id, name });

  it('picks the candidate that clears the threshold with enough margin and reports every score', () => {
    const result = businessPartnerPortalChooseSupplierByName({
      readName: 'CORVELA MADRID CENTER',
      candidates: [
        candidate('A', 'APARTHOTEL CONVENCION ROBLEDA'),
        candidate('N', 'CORVELA MADRID CENTER'),
      ],
      ...options,
    });

    expect(result.winnerId).toBe('N');
    expect(result.scores).toEqual([
      { id: 'A', name: 'APARTHOTEL CONVENCION ROBLEDA', score: 0 },
      { id: 'N', name: 'CORVELA MADRID CENTER', score: 1 },
    ]);
  });

  it('picks the right one among ten candidates', () => {
    const candidates = Array.from({ length: 10 }, (_, index) =>
      candidate(
        `C${index}`,
        `HOTEL ${['ALFA', 'BETA', 'GAMMA', 'DELTA', 'EPSILON'][index % 5]} ${index}`,
      ),
    );
    candidates[6] = candidate('TARGET', 'Corvela Madrid Center SL');

    const result = businessPartnerPortalChooseSupplierByName({
      readName: 'CORVELA MADRID CENTER',
      candidates,
      ...options,
    });

    expect(result.winnerId).toBe('TARGET');
    expect(result.scores).toHaveLength(10);
  });

  it('has no winner when the best score is below the threshold', () => {
    const result = businessPartnerPortalChooseSupplierByName({
      readName: 'CORVELA MADRID CENTER',
      candidates: [candidate('A', 'CORVELA BARCELONA'), candidate('B', 'IBIS SEVILLA')],
      ...options,
    });

    expect(result.winnerId).toBeNull();
  });

  it('has no winner when two candidates tie', () => {
    const result = businessPartnerPortalChooseSupplierByName({
      readName: 'CORVELA MADRID',
      candidates: [candidate('A', 'CORVELA MADRID CENTER'), candidate('B', 'CORVELA MADRID NORTE')],
      ...options,
    });

    expect(result.winnerId).toBeNull();
  });

  it('has no winner when the margin over the second best is too small', () => {
    const result = businessPartnerPortalChooseSupplierByName({
      readName: 'CORVELA MADRID CENTER HOTEL',
      candidates: [
        candidate('A', 'CORVELA MADRID CENTER HOTEL'),
        candidate('B', 'CORVELA MADRID BARAJAS HOTEL'),
        candidate('C', 'IBIS'),
      ],
      ...options,
    });

    // A scores 1 and B 0.75: above the threshold, but a lead of 0.25 is under the margin of 0.3.
    expect(result.scores.map(({ score }) => score)).toEqual([1, 0.75, 0]);
    expect(result.winnerId).toBeNull();
  });

  it('picks a winner whose lead equals the margin even when the float subtraction falls short', () => {
    const result = businessPartnerPortalChooseSupplierByName({
      readName: 'ALFA BETA GAMMA DELTA EPSILON ZETA ETA THETA IOTA KAPPA',
      candidates: [
        candidate('A', 'ALFA BETA GAMMA DELTA EPSILON ZETA ETA XI XI2 XI3'),
        candidate('B', 'ALFA BETA GAMMA DELTA OMEGA1 OMEGA2 OMEGA3 OMEGA4 OMEGA5 OMEGA6'),
      ],
      threshold: 0.5,
      margin: 0.3,
    });

    // 0.7 - 0.4 is 0.29999999999999993 in floats, yet the lead is exactly the margin of 0.3.
    expect(result.scores.map(({ score }) => score)).toEqual([0.7, 0.4]);
    expect(result.winnerId).toBe('A');
  });

  it('never picks a winner on a tie, even with a margin of 0', () => {
    const result = businessPartnerPortalChooseSupplierByName({
      readName: 'CORVELA MADRID',
      candidates: [candidate('A', 'CORVELA MADRID'), candidate('B', 'CORVELA MADRID')],
      threshold: 0.8,
      margin: 0,
    });

    expect(result.winnerId).toBeNull();
  });

  it('has no winner and zero scores when no name was read', () => {
    const result = businessPartnerPortalChooseSupplierByName({
      readName: null,
      candidates: [candidate('A', 'CORVELA MADRID'), candidate('B', 'IBIS')],
      ...options,
    });

    expect(result.winnerId).toBeNull();
    expect(result.scores.map(({ score }) => score)).toEqual([0, 0]);
  });
});
