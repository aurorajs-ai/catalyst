/**
 * Default fiscal catalog: tax groups, fiscal positions, taxes and the tax↔position pivot for
 * Spain, Portugal and Italy (purchases and sales), including their fiscal territories (Canary
 * Islands, Madeira, Azores). Owner decision — see `blueprint/fiscal/CONTEXT.md` for what this
 * catalog includes, what it deliberately leaves out, and why.
 *
 * Consumed exclusively by `FiscalCatalogSeeder`, which seeds this catalog ONLY on an empty
 * installation (no `FiscalTaxGroup` row exists yet) — see that file's class comment.
 * `externalId` is intentionally left empty everywhere: the SAP tax code mapping is an
 * installation-time decision, not part of the default catalog.
 *
 * Every id below is a FIXED LITERAL, never generated at runtime (owner decision): `uuidv5` of
 * `fiscal.<module>.<code>` (`taxGroup` | `position` | `tax`) under this project's namespace
 * `3eb6ecd7-2f06-4d41-934c-3f813c96982a` — the same namespace and convention `fiscal.seed.ts`'s
 * `boundedContexts`/`permissions` and `reporting.seed.ts`'s `reportCategories` already use.
 * Computed once with a throwaway script (not a runtime dependency of this file) and pasted here.
 */
import { FiscalTaxCategoryEnum, FiscalTaxScopeEnum } from '@api/graphql.js';

export interface FiscalCatalogTaxGroupSeed {
  id: string;
  code: string;
  name: string;
}

export interface FiscalCatalogPositionSeed {
  id: string;
  code: string;
  name: string;
  description?: string;
}

export interface FiscalCatalogTaxSeed {
  id: string;
  code: string;
  name: string;
  percentage: number;
  groupCode: string;
  category: FiscalTaxCategoryEnum;
  scope: FiscalTaxScopeEnum;
  countryIso3166Alpha2: string;
  administrativeAreaLevel1Code?: string;
  positionCodes: string[];
}

/** `uuidv5('fiscal.taxGroup.<code>', '3eb6ecd7-2f06-4d41-934c-3f813c96982a')` per code. */
export const FISCAL_CATALOG_TAX_GROUP_IDS: Readonly<Record<string, string>> = {
  VAT: 'baca9718-fd27-5b7f-867c-a700cedb8fdf',
  VAT_RE: '81e52290-c681-5602-8b8c-e8ff10187b65',
  IGIC: 'f36b1d93-2ec3-5cfb-84d4-2d00dc999112',
  WITHHOLDING: 'b5c6261a-f98a-54d5-9d0e-a1f99f29f827',
  OTHER: '9216099a-5f70-5558-b39e-c9a134652fc6',
};

/** `uuidv5('fiscal.position.<code>', '3eb6ecd7-2f06-4d41-934c-3f813c96982a')` per code. */
export const FISCAL_CATALOG_POSITION_IDS: Readonly<Record<string, string>> = {
  NATIONAL_COMPANY: 'e812d429-b7b4-542f-83ba-e754ebe2b644',
  NATIONAL_COMPANY_REVERSE_CHARGE: '85fe9328-2ba2-5618-b394-947f782640f7',
  INTRA_COMMUNITY_COMPANY: 'fb04a1ae-d8d9-5047-b5e2-d45e91bd105e',
  EXTRA_COMMUNITY_COMPANY: '4bda59b3-3915-5414-834e-5732a02b45c2',
  PROFESSIONAL_WITH_WITHHOLDING: '7dda3056-3c8c-571f-a1f3-e6031191f89e',
  LANDLORD_WITH_WITHHOLDING: '51c5cdc2-b387-5d4c-b414-cc744ecd4362',
  NATIONAL_CONSUMER: '65632a56-e174-5102-9fdf-766ffb09e702',
  EXTRA_COMMUNITY_CONSUMER: '8d6d9f82-08aa-57cd-bd25-d4d4cb75114e',
  RETAILER_EQUIVALENCE_SURCHARGE: 'cff36e6d-f33c-5da4-836c-063db0c6481b',
};

/**
 * `uuidv5('fiscal.tax.<code>', '3eb6ecd7-2f06-4d41-934c-3f813c96982a')` per code — one entry per
 * `FiscalTax` row `expandRateGroup` below produces. Kept as an explicit lookup (rather than
 * computed inline) so every tax id is a literal, visible, greppable string tied to its own
 * `code` — a rate/side combination cannot silently drift to a different id.
 */
export const FISCAL_CATALOG_TAX_IDS: Readonly<Record<string, string>> = {
  ES_VAT_21_P: 'ace5fa08-02df-530e-8e05-f91a78d68af0',
  ES_VAT_10_P: 'becfe213-97b3-5af9-a144-013a99166485',
  ES_VAT_4_P: '458cec1f-9076-5a1b-a0e0-f022458abc7f',
  ES_VAT_21_S: '894a7df2-cba2-5ee4-8ec6-e98148cc26ab',
  ES_VAT_10_S: '76ca0cd3-742d-58b4-8635-013b09f37f1b',
  ES_VAT_4_S: '136bf489-e60d-5269-8945-09d3b02290ec',
  ES_VAT_EXEMPT_P: 'c96923b9-37d6-5b46-870c-ee97a62af099',
  ES_VAT_EXEMPT_S: 'd411e424-8676-502b-b828-858d68ffe0d7',
  ES_VAT_INTRACOM_P: '3f0b0e32-59ab-5ec7-8e7f-c6cde520233b',
  ES_VAT_INTRACOM_S: 'd440f28f-ab27-522d-aca5-fd7eafae15d4',
  ES_VAT_REVCHARGE_P: '85cf62ca-bfa3-5a47-9cf1-3f355febe00a',
  ES_VAT_REVCHARGE_S: '4a91916e-7167-542d-9d1c-752ab9700b52',
  ES_VAT_EXPORT_S: 'a104b164-8ad2-5ed0-be72-fcd475074297',
  ES_VAT_IMPSERV_P: '2b916a98-66aa-56b2-8b8b-81ff77672c7c',
  ES_EQSUR_5_2_S: '4a379bd2-a381-5289-844d-0502f8a68325',
  ES_EQSUR_1_4_S: 'eb1539a7-f4a3-51d1-97d3-8cad1af74388',
  ES_EQSUR_0_5_S: '000b8eb9-1028-5a5b-9e99-35c33d412119',
  ES_IRPF_15_P: '5a7ba31e-b155-57d0-a517-7f742756453e',
  ES_IRPF_7_P: 'bce69a28-ccf4-5be0-b218-2c0ca01a0b6b',
  ES_IRPF_1_P: '3e302c4c-c5fb-5544-ad7d-8ed3c8ef28da',
  ES_IRPF_2_P: 'c01f1b5d-8bbf-5a7a-87b7-4b1cf230a730',
  ES_RENTAL_19_P: '6baea72f-11d7-56a4-a9e5-649b43d6619c',
  ES_PASSTHROUGH_PASSTHROUGH_P: '4585ad61-c214-5027-8407-78f6958ebce1',
  ES_PASSTHROUGH_PASSTHROUGH_S: 'bb0a17db-26d4-555d-b534-ab9e55352e1f',
  ES_CN_IGIC_7_P: '4c8ee3ed-3062-5adf-801e-09a9bdba976b',
  ES_CN_IGIC_3_P: 'a425ef24-ff4d-582d-bd8e-72f63e6308e9',
  ES_CN_IGIC_0_P: '7795c585-35f5-5459-ade1-9c233b53b257',
  ES_CN_IGIC_7_S: 'e13f8e65-bcc3-5b48-b698-e4aeafc31b61',
  ES_CN_IGIC_3_S: '916df6f8-a56b-5dad-8ccd-702ea995442a',
  ES_CN_IGIC_0_S: '5fc6e7d2-ff44-5c81-8cbd-d823319682f9',
  ES_CN_IGIC_EXEMPT_P: '629feab3-b1a3-538f-bb85-377677d65b98',
  ES_CN_IGIC_EXEMPT_S: 'd1e9cd20-b1a9-5baf-ae8c-085dd21ee618',
  ES_CN_IGIC_REVCHARGE_P: '6c078951-f7fc-5a47-a56f-d05ad5325731',
  ES_CN_IGIC_REVCHARGE_S: '09a985cb-837f-5ecc-a529-78626a699e80',
  PT_VAT_23_P: 'abc0a701-c768-5018-b7cd-bb0f1b54cb2b',
  PT_VAT_13_P: '5711d6a7-d07e-551e-969e-237798df4197',
  PT_VAT_6_P: '50ffac97-e6b9-5b2a-8b99-d1d797eeab12',
  PT_VAT_23_S: '707e87ae-be0d-566f-897e-4d6155571d3a',
  PT_VAT_13_S: 'a7b6b4fd-3958-58be-9e39-736573f5f724',
  PT_VAT_6_S: '018b844a-6af9-56ec-a430-d9b10b9c8000',
  PT_VAT_EXEMPT_P: '29fdcc2b-cbfc-5574-984d-0f8f2a9564a6',
  PT_VAT_EXEMPT_S: '1098e81e-dbec-5d62-881b-f7ad55c9ca87',
  PT_VAT_INTRACOM_P: 'f0f7ba73-1ef6-5f41-831a-137258beeb0e',
  PT_VAT_INTRACOM_S: 'bfc0b552-0a24-54c1-b02c-75fcab4c6991',
  PT_VAT_REVCHARGE_P: '571770c4-312b-5bb5-ad7e-7782851f66e1',
  PT_VAT_REVCHARGE_S: '41745e22-bc97-5018-a839-df2d948c05ac',
  PT_VAT_EXPORT_S: '1a7db7a6-923c-5152-a4d1-310d433de917',
  PT_VAT_IMPSERV_P: '57bec86a-6209-57c0-85d5-01a41d1049c0',
  PT_RENTAL_25_P: 'cfdd5d11-a3ff-5064-93e1-2bfd5e1c6c68',
  PT_PASSTHROUGH_PASSTHROUGH_P: '73a4536d-b35e-541d-941e-7c8bbc2d9a87',
  PT_PASSTHROUGH_PASSTHROUGH_S: '12d4ef77-ae9c-5fb4-907e-11ba4f0a71b7',
  PT_MA_VAT_22_P: '23fb8d46-51a8-58b9-b30f-c4ec22c91654',
  PT_MA_VAT_12_P: '4b3b0d18-f533-57a4-b2db-f272d2a7550f',
  PT_MA_VAT_22_S: '66367702-c340-556a-b199-b19d271edbeb',
  PT_MA_VAT_12_S: '92f94b8a-faa1-51b5-8692-91a22d2c9f12',
  PT_MA_VAT_EXEMPT_P: '1c61cc80-f350-5fc6-87b6-e8d761aa178c',
  PT_MA_VAT_EXEMPT_S: '69e95812-cb18-5a8d-9096-d294c763a3dd',
  PT_AC_VAT_16_P: 'd8a3bbf8-0ee3-5f5f-8707-2945c478344d',
  PT_AC_VAT_9_P: 'b647f811-591b-5512-b9e8-abae3a637018',
  PT_AC_VAT_4_P: 'b07e4a65-462a-5876-b0ce-5408a09e8c2e',
  PT_AC_VAT_16_S: 'f0a2d4d8-c46a-5459-be86-055c3a0bd535',
  PT_AC_VAT_9_S: '99bd0929-c8fe-5b34-922e-d9b0612adf73',
  PT_AC_VAT_4_S: '0c65ba26-1deb-5ef7-a71e-3314347f8d2e',
  PT_AC_VAT_EXEMPT_P: 'd77f94a0-0fcd-52bf-91b0-2243715634aa',
  PT_AC_VAT_EXEMPT_S: '1d967dbc-69f7-523b-98d1-ba07dac93dee',
  IT_VAT_22_P: '6960255e-cbd9-56ff-b28e-67123a4b0bec',
  IT_VAT_10_P: '45fdf9dc-827c-500b-8411-d54e51591e70',
  IT_VAT_5_P: '1e4bb499-e9dd-512f-894a-d1774c321995',
  IT_VAT_4_P: '2c373afa-ad18-53f8-9316-dfcf2d2eea96',
  IT_VAT_22_S: 'a830d666-0c4a-5ff2-ac99-ef430e8a0769',
  IT_VAT_10_S: '445513db-c85f-5153-8eaa-97438eb9103e',
  IT_VAT_5_S: 'da5ece71-8939-55e8-9400-c4adb7fd74b3',
  IT_VAT_4_S: '94d3543e-93b5-5dcf-b7f2-3aec723f6a46',
  IT_VAT_EXEMPT_P: 'c095934f-c3f8-5efa-8644-3d44d75a0696',
  IT_VAT_EXEMPT_S: '1289d57e-24a0-519b-8aeb-ab4ea2b6288c',
  IT_VAT_INTRACOM_P: '8e27d8ef-f72e-52ff-a2d9-04d3a228778a',
  IT_VAT_INTRACOM_S: '16c0c204-fcd6-5c38-babc-34a630aa6c20',
  IT_VAT_REVCHARGE_P: '89e8aa8a-04bd-5fe1-8343-5ed50ccc77d9',
  IT_VAT_REVCHARGE_S: '56498515-613c-5d15-bde2-e37ffa7538bf',
  IT_VAT_EXPORT_S: '2816d291-a277-5119-a570-1487efa536b0',
  IT_VAT_IMPSERV_P: '161a0441-3f4d-5daf-b237-64def6ea490a',
  IT_RITENUTA_20_P: '4e4500da-d9c5-50b3-9f4a-a843f1193b2b',
  IT_PASSTHROUGH_PASSTHROUGH_P: 'b98f6698-e6a5-5033-a3bc-9bb692ffe5a2',
  IT_PASSTHROUGH_PASSTHROUGH_S: 'b0b11788-503e-5b5c-9b5b-836a67b7afe5',
};

export const FISCAL_CATALOG_TAX_GROUPS: readonly FiscalCatalogTaxGroupSeed[] = [
  { id: FISCAL_CATALOG_TAX_GROUP_IDS.VAT, code: 'VAT', name: 'VAT' },
  { id: FISCAL_CATALOG_TAX_GROUP_IDS.VAT_RE, code: 'VAT_RE', name: 'Equivalence surcharge' },
  { id: FISCAL_CATALOG_TAX_GROUP_IDS.IGIC, code: 'IGIC', name: 'IGIC' },
  {
    id: FISCAL_CATALOG_TAX_GROUP_IDS.WITHHOLDING,
    code: 'WITHHOLDING',
    name: 'Withholdings',
  },
  { id: FISCAL_CATALOG_TAX_GROUP_IDS.OTHER, code: 'OTHER', name: 'Other' },
];

export const FISCAL_CATALOG_POSITIONS: readonly FiscalCatalogPositionSeed[] = [
  {
    id: FISCAL_CATALOG_POSITION_IDS.NATIONAL_COMPANY,
    code: 'NATIONAL_COMPANY',
    name: 'National company',
    description: 'The other party is a company in the same country, under the general regime.',
  },
  {
    id: FISCAL_CATALOG_POSITION_IDS.NATIONAL_COMPANY_REVERSE_CHARGE,
    code: 'NATIONAL_COMPANY_REVERSE_CHARGE',
    name: 'National company (reverse charge)',
    description:
      'The other party is a company in the same country, but the buyer self-assesses the tax instead of the seller.',
  },
  {
    id: FISCAL_CATALOG_POSITION_IDS.INTRA_COMMUNITY_COMPANY,
    code: 'INTRA_COMMUNITY_COMPANY',
    name: 'Intra-community company',
    description: 'The other party is a company in another EU member state.',
  },
  {
    id: FISCAL_CATALOG_POSITION_IDS.EXTRA_COMMUNITY_COMPANY,
    code: 'EXTRA_COMMUNITY_COMPANY',
    name: 'Extra-community company',
    description: 'The other party is a company outside the EU.',
  },
  {
    id: FISCAL_CATALOG_POSITION_IDS.PROFESSIONAL_WITH_WITHHOLDING,
    code: 'PROFESSIONAL_WITH_WITHHOLDING',
    name: 'Professional with withholding',
    description:
      'The other party is a self-employed professional whose invoice carries a personal income tax withholding.',
  },
  {
    id: FISCAL_CATALOG_POSITION_IDS.LANDLORD_WITH_WITHHOLDING,
    code: 'LANDLORD_WITH_WITHHOLDING',
    name: 'Landlord with withholding',
    description:
      'The other party is a landlord renting urban property to the company, subject to withholding on the rent.',
  },
  {
    id: FISCAL_CATALOG_POSITION_IDS.NATIONAL_CONSUMER,
    code: 'NATIONAL_CONSUMER',
    name: 'National consumer',
    description: 'The other party is a final consumer in the same country.',
  },
  {
    id: FISCAL_CATALOG_POSITION_IDS.EXTRA_COMMUNITY_CONSUMER,
    code: 'EXTRA_COMMUNITY_CONSUMER',
    name: 'Extra-community consumer',
    description: 'The other party is a final consumer outside the EU.',
  },
  {
    id: FISCAL_CATALOG_POSITION_IDS.RETAILER_EQUIVALENCE_SURCHARGE,
    code: 'RETAILER_EQUIVALENCE_SURCHARGE',
    name: 'Retailer under equivalence surcharge',
    description: 'The other party is a retailer under the special equivalence surcharge regime.',
  },
];

/**
 * Category → eligible fiscal positions, the SAME in every country (owner decision). Inverted
 * from the per-position pivot rule the task describes, so a tax row only needs to declare its
 * own category to know every position it must be linked to.
 */
const CATEGORY_TO_POSITION_CODES: Readonly<Record<FiscalTaxCategoryEnum, readonly string[]>> = {
  [FiscalTaxCategoryEnum.STANDARD_VAT]: [
    'NATIONAL_COMPANY',
    'PROFESSIONAL_WITH_WITHHOLDING',
    'LANDLORD_WITH_WITHHOLDING',
    'NATIONAL_CONSUMER',
    'RETAILER_EQUIVALENCE_SURCHARGE',
  ],
  [FiscalTaxCategoryEnum.EXEMPT_VAT]: [
    'NATIONAL_COMPANY',
    'PROFESSIONAL_WITH_WITHHOLDING',
    'NATIONAL_CONSUMER',
  ],
  [FiscalTaxCategoryEnum.INTRA_COMMUNITY]: ['INTRA_COMMUNITY_COMPANY'],
  [FiscalTaxCategoryEnum.REVERSE_CHARGE]: ['NATIONAL_COMPANY_REVERSE_CHARGE'],
  [FiscalTaxCategoryEnum.EQUIVALENCE_SURCHARGE]: ['RETAILER_EQUIVALENCE_SURCHARGE'],
  [FiscalTaxCategoryEnum.WITHHOLDING]: ['PROFESSIONAL_WITH_WITHHOLDING'],
  [FiscalTaxCategoryEnum.RENTAL_WITHHOLDING]: ['LANDLORD_WITH_WITHHOLDING'],
  [FiscalTaxCategoryEnum.PASS_THROUGH]: [
    'NATIONAL_COMPANY',
    'NATIONAL_COMPANY_REVERSE_CHARGE',
    'INTRA_COMMUNITY_COMPANY',
    'EXTRA_COMMUNITY_COMPANY',
    'PROFESSIONAL_WITH_WITHHOLDING',
  ],
  [FiscalTaxCategoryEnum.EXPORT]: ['EXTRA_COMMUNITY_COMPANY', 'EXTRA_COMMUNITY_CONSUMER'],
  [FiscalTaxCategoryEnum.EU_CONSUMER_VAT]: [],
  [FiscalTaxCategoryEnum.IMPORT_CUSTOMS]: [],
  [FiscalTaxCategoryEnum.IMPORT_SERVICES]: ['EXTRA_COMMUNITY_COMPANY'],
  [FiscalTaxCategoryEnum.IMPORT_PENDING_CUSTOMS]: [],
  [FiscalTaxCategoryEnum.AGRICULTURE]: [],
};

/** A group of tax rows sharing everything except their rate — expanded by `expandRateGroup`. */
interface RateGroupSeed {
  country: string;
  territory?: string;
  territoryLabel?: string;
  groupCode: string;
  category: FiscalTaxCategoryEnum;
  /** One rate per generated row. An empty-classification row (exempt, intra-community, reverse
   * charge, export, import of services...) still needs a rate — always 0, per the domain rule
   * spelled out in `position.module.yaml`: "the same 0% can be exempt, intra-community or
   * reverse charge". */
  rates: number[];
  sides: readonly ('P' | 'S')[];
  /** Short label used to build the tax code (e.g. 'VAT', 'IGIC', 'IRPF') and its display name. */
  label: string;
  /** Suffix appended to the code right after the label, for a non-rated classification row
   * (e.g. 'EXEMPT', 'INTRACOM', 'REVCHARGE'). Omitted for a rated row (the rate itself is the
   * suffix). */
  classifier?: string;
}

const SIDE_TO_SCOPE: Record<'P' | 'S', FiscalTaxScopeEnum> = {
  P: FiscalTaxScopeEnum.PURCHASES,
  S: FiscalTaxScopeEnum.SALES,
};

const SIDE_TO_LABEL: Record<'P' | 'S', string> = {
  P: 'purchases',
  S: 'sales',
};

function formatRate(rate: number): string {
  // '5.2' -> '5_2' (a '.' is not a safe code separator alongside '_').
  return rate.toString().replace('.', '_');
}

function expandRateGroup(group: RateGroupSeed): FiscalCatalogTaxSeed[] {
  const territoryPrefix = group.territory ? `${group.territory}_` : '';
  const positionCodes = CATEGORY_TO_POSITION_CODES[group.category];

  return group.sides.flatMap((side) =>
    group.rates.map((rate) => {
      const rateSuffix = group.classifier ?? formatRate(rate);
      const code = `${group.country}_${territoryPrefix}${group.label}_${rateSuffix}_${side}`;
      const territoryName = group.territoryLabel ? ` (${group.territoryLabel})` : '';
      const rateName = group.classifier
        ? `${rate}% ${group.classifier.replace(/_/g, ' ').toLowerCase()}`
        : `${rate}%`;

      const id = FISCAL_CATALOG_TAX_IDS[code];
      if (!id) {
        // A data-authoring invariant, not a runtime/installation concern: every code this
        // generator can produce must have a literal id computed and pasted above.
        throw new Error(
          `fiscal-catalog-seed.data.ts: no literal id in FISCAL_CATALOG_TAX_IDS for code "${code}".`,
        );
      }

      return {
        id,
        code,
        name: `${group.country}${territoryName} — ${group.label} ${rateName} (${SIDE_TO_LABEL[side]})`,
        percentage: rate,
        groupCode: group.groupCode,
        category: group.category,
        scope: SIDE_TO_SCOPE[side],
        countryIso3166Alpha2: group.country,
        administrativeAreaLevel1Code: group.territory
          ? `${group.country}-${group.territory}`
          : undefined,
        positionCodes: [...positionCodes],
      };
    }),
  );
}

const BOTH_SIDES = ['P', 'S'] as const;

/** Spain — mainland (no territory) + Canary Islands (ES-CN, IGIC). */
const SPAIN: RateGroupSeed[] = [
  {
    country: 'ES',
    groupCode: 'VAT',
    category: FiscalTaxCategoryEnum.STANDARD_VAT,
    rates: [21, 10, 4],
    sides: BOTH_SIDES,
    label: 'VAT',
  },
  {
    country: 'ES',
    groupCode: 'VAT',
    category: FiscalTaxCategoryEnum.EXEMPT_VAT,
    rates: [0],
    sides: BOTH_SIDES,
    label: 'VAT',
    classifier: 'EXEMPT',
  },
  {
    country: 'ES',
    groupCode: 'VAT',
    category: FiscalTaxCategoryEnum.INTRA_COMMUNITY,
    rates: [0],
    sides: BOTH_SIDES,
    label: 'VAT',
    classifier: 'INTRACOM',
  },
  {
    country: 'ES',
    groupCode: 'VAT',
    category: FiscalTaxCategoryEnum.REVERSE_CHARGE,
    rates: [0],
    sides: BOTH_SIDES,
    label: 'VAT',
    classifier: 'REVCHARGE',
  },
  {
    country: 'ES',
    groupCode: 'VAT',
    category: FiscalTaxCategoryEnum.EXPORT,
    rates: [0],
    sides: ['S'],
    label: 'VAT',
    classifier: 'EXPORT',
  },
  {
    country: 'ES',
    groupCode: 'VAT',
    category: FiscalTaxCategoryEnum.IMPORT_SERVICES,
    rates: [0],
    sides: ['P'],
    label: 'VAT',
    classifier: 'IMPSERV',
  },
  {
    country: 'ES',
    groupCode: 'VAT_RE',
    category: FiscalTaxCategoryEnum.EQUIVALENCE_SURCHARGE,
    rates: [5.2, 1.4, 0.5],
    sides: ['S'],
    label: 'EQSUR',
  },
  {
    country: 'ES',
    groupCode: 'WITHHOLDING',
    category: FiscalTaxCategoryEnum.WITHHOLDING,
    rates: [15, 7, 1, 2],
    sides: ['P'],
    label: 'IRPF',
  },
  {
    country: 'ES',
    groupCode: 'WITHHOLDING',
    category: FiscalTaxCategoryEnum.RENTAL_WITHHOLDING,
    rates: [19],
    sides: ['P'],
    label: 'RENTAL',
  },
  {
    country: 'ES',
    groupCode: 'OTHER',
    category: FiscalTaxCategoryEnum.PASS_THROUGH,
    rates: [0],
    sides: BOTH_SIDES,
    label: 'PASSTHROUGH',
    classifier: 'PASSTHROUGH',
  },
  // Canary Islands — IGIC replaces VAT; zero-rate vs exempt is the documented known
  // duplicate-percentage exception (both 0%, same country/territory/scope).
  {
    country: 'ES',
    territory: 'CN',
    territoryLabel: 'Canary Islands',
    groupCode: 'IGIC',
    category: FiscalTaxCategoryEnum.STANDARD_VAT,
    rates: [7, 3, 0],
    sides: BOTH_SIDES,
    label: 'IGIC',
  },
  {
    country: 'ES',
    territory: 'CN',
    territoryLabel: 'Canary Islands',
    groupCode: 'IGIC',
    category: FiscalTaxCategoryEnum.EXEMPT_VAT,
    rates: [0],
    sides: BOTH_SIDES,
    label: 'IGIC',
    classifier: 'EXEMPT',
  },
  {
    country: 'ES',
    territory: 'CN',
    territoryLabel: 'Canary Islands',
    groupCode: 'IGIC',
    category: FiscalTaxCategoryEnum.REVERSE_CHARGE,
    rates: [0],
    sides: BOTH_SIDES,
    label: 'IGIC',
    classifier: 'REVCHARGE',
  },
];

/** Portugal — mainland (no territory) + Madeira (PT-MA) + Azores (PT-AC). */
const PORTUGAL: RateGroupSeed[] = [
  {
    country: 'PT',
    groupCode: 'VAT',
    category: FiscalTaxCategoryEnum.STANDARD_VAT,
    rates: [23, 13, 6],
    sides: BOTH_SIDES,
    label: 'VAT',
  },
  {
    country: 'PT',
    groupCode: 'VAT',
    category: FiscalTaxCategoryEnum.EXEMPT_VAT,
    rates: [0],
    sides: BOTH_SIDES,
    label: 'VAT',
    classifier: 'EXEMPT',
  },
  {
    country: 'PT',
    groupCode: 'VAT',
    category: FiscalTaxCategoryEnum.INTRA_COMMUNITY,
    rates: [0],
    sides: BOTH_SIDES,
    label: 'VAT',
    classifier: 'INTRACOM',
  },
  {
    country: 'PT',
    groupCode: 'VAT',
    category: FiscalTaxCategoryEnum.REVERSE_CHARGE,
    rates: [0],
    sides: BOTH_SIDES,
    label: 'VAT',
    classifier: 'REVCHARGE',
  },
  {
    country: 'PT',
    groupCode: 'VAT',
    category: FiscalTaxCategoryEnum.EXPORT,
    rates: [0],
    sides: ['S'],
    label: 'VAT',
    classifier: 'EXPORT',
  },
  {
    country: 'PT',
    groupCode: 'VAT',
    category: FiscalTaxCategoryEnum.IMPORT_SERVICES,
    rates: [0],
    sides: ['P'],
    label: 'VAT',
    classifier: 'IMPSERV',
  },
  {
    country: 'PT',
    groupCode: 'WITHHOLDING',
    category: FiscalTaxCategoryEnum.RENTAL_WITHHOLDING,
    rates: [25],
    sides: ['P'],
    label: 'RENTAL',
  },
  {
    country: 'PT',
    groupCode: 'OTHER',
    category: FiscalTaxCategoryEnum.PASS_THROUGH,
    rates: [0],
    sides: BOTH_SIDES,
    label: 'PASSTHROUGH',
    classifier: 'PASSTHROUGH',
  },
  // Madeira — regional VAT rates. No reduced rate: removed by owner decision (unvalidated).
  {
    country: 'PT',
    territory: 'MA',
    territoryLabel: 'Madeira',
    groupCode: 'VAT',
    category: FiscalTaxCategoryEnum.STANDARD_VAT,
    rates: [22, 12],
    sides: BOTH_SIDES,
    label: 'VAT',
  },
  {
    country: 'PT',
    territory: 'MA',
    territoryLabel: 'Madeira',
    groupCode: 'VAT',
    category: FiscalTaxCategoryEnum.EXEMPT_VAT,
    rates: [0],
    sides: BOTH_SIDES,
    label: 'VAT',
    classifier: 'EXEMPT',
  },
  // Azores — regional VAT rates.
  {
    country: 'PT',
    territory: 'AC',
    territoryLabel: 'Azores',
    groupCode: 'VAT',
    category: FiscalTaxCategoryEnum.STANDARD_VAT,
    rates: [16, 9, 4],
    sides: BOTH_SIDES,
    label: 'VAT',
  },
  {
    country: 'PT',
    territory: 'AC',
    territoryLabel: 'Azores',
    groupCode: 'VAT',
    category: FiscalTaxCategoryEnum.EXEMPT_VAT,
    rates: [0],
    sides: BOTH_SIDES,
    label: 'VAT',
    classifier: 'EXEMPT',
  },
];

/** Italy — mainland only (no fiscal territory declared for this catalog). */
const ITALY: RateGroupSeed[] = [
  {
    country: 'IT',
    groupCode: 'VAT',
    category: FiscalTaxCategoryEnum.STANDARD_VAT,
    rates: [22, 10, 5, 4],
    sides: BOTH_SIDES,
    label: 'VAT',
  },
  {
    country: 'IT',
    groupCode: 'VAT',
    category: FiscalTaxCategoryEnum.EXEMPT_VAT,
    rates: [0],
    sides: BOTH_SIDES,
    label: 'VAT',
    classifier: 'EXEMPT',
  },
  {
    country: 'IT',
    groupCode: 'VAT',
    category: FiscalTaxCategoryEnum.INTRA_COMMUNITY,
    rates: [0],
    sides: BOTH_SIDES,
    label: 'VAT',
    classifier: 'INTRACOM',
  },
  {
    country: 'IT',
    groupCode: 'VAT',
    category: FiscalTaxCategoryEnum.REVERSE_CHARGE,
    rates: [0],
    sides: BOTH_SIDES,
    label: 'VAT',
    classifier: 'REVCHARGE',
  },
  {
    country: 'IT',
    groupCode: 'VAT',
    category: FiscalTaxCategoryEnum.EXPORT,
    rates: [0],
    sides: ['S'],
    label: 'VAT',
    classifier: 'EXPORT',
  },
  {
    country: 'IT',
    groupCode: 'VAT',
    category: FiscalTaxCategoryEnum.IMPORT_SERVICES,
    rates: [0],
    sides: ['P'],
    label: 'VAT',
    classifier: 'IMPSERV',
  },
  {
    country: 'IT',
    groupCode: 'WITHHOLDING',
    category: FiscalTaxCategoryEnum.WITHHOLDING,
    rates: [20],
    sides: ['P'],
    label: 'RITENUTA',
  },
  {
    country: 'IT',
    groupCode: 'OTHER',
    category: FiscalTaxCategoryEnum.PASS_THROUGH,
    rates: [0],
    sides: BOTH_SIDES,
    label: 'PASSTHROUGH',
    classifier: 'PASSTHROUGH',
  },
];

export const FISCAL_CATALOG_TAXES: readonly FiscalCatalogTaxSeed[] = [
  ...SPAIN,
  ...PORTUGAL,
  ...ITALY,
].flatMap(expandRateGroup);
