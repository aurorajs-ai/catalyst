/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/decision.aurora.yaml
 */
import { GapFinderCompanyDto } from '@api/gap-finder/company';
import { GapFinderDecisionReviewDto } from '@api/gap-finder/decision-review';
import { GapFinderStudyDto } from '@api/gap-finder/study';
import {
  GapFinderDecisionDiscardCategoryEnum,
  GapFinderDecisionOutcomeEnum,
  GapFinderDecisionWaitKindEnum,
} from '@api/graphql';
import { ApiProperty } from '@nestjs/swagger';

export class GapFinderDecisionDto {
  @ApiProperty({
    type: String,
    description:
      'Identificador interno único de la decisión. UUID v4 generado automáticamente. Referenciado por watchlist-item, position y decision-review — el hilo que une el juicio con su seguimiento.',
  })
  id: string;

  @ApiProperty({
    type: Number,
    description:
      'Identificador secuencial autoincremental para ordenación cronológica interna y referencias legibles.',
  })
  rowId: number;

  @ApiProperty({
    type: String,
    description:
      'FK obligatoria al estudio que motivó la decisión — el ancla point-in-time del juicio (FR-20). NOT NULL a propósito: no existe decisión sin estudio previo; esta restricción es la que permite el post-mortem honesto ("¿qué decía el análisis cuando decidí?") sin sesgo retrospectivo. Sin navegación inversa en study (D5): la relación se consulta desde la decisión.',
    example: '1a2678a4-b8d6-5b17-bf03-b8278d3bce60',
  })
  studyId: string;

  @ApiProperty({
    type: () => GapFinderStudyDto,
    description: 'GapFinderStudy [input here api field description]',
  })
  study?: GapFinderStudyDto;

  @ApiProperty({
    type: String,
    description:
      'FK a la empresa sobre la que se decide. Denormalización deliberada respecto a study.companyId: permite listar el historial de decisiones de una empresa sin pasar por study. Indexada por ese acceso. Sin navegación inversa en company (D5).',
    example: '34bb5859-977a-571c-a589-77e1bbfe8d7b',
  })
  companyId: string;

  @ApiProperty({
    type: () => GapFinderCompanyDto,
    description: 'GapFinderCompany [input here api field description]',
  })
  company?: GapFinderCompanyDto;

  @ApiProperty({
    enum: GapFinderDecisionOutcomeEnum,
    description:
      "Desenlace de la decisión (FR-20). DISCARD: no encaja la tesis — motivo estructurado en discardCategory + comment; entra en seguimiento sombra (¿cuánto costó descartarla?). WAIT: encaja pero se espera — subtipo en waitKind; pasa a watchlist. ENTER: encaja y es el momento — abre una position. Valores UPPERCASE por convención (D3); los literales lowercase del PRD ('discard' | 'wait' | 'enter') son contrato del webhook n8n y se mapean en esa frontera (Fase 5).",
  })
  outcome: GapFinderDecisionOutcomeEnum;

  @ApiProperty({
    type: String,
    description:
      'Motivo escrito de la decisión. SIEMPRE obligatorio (regla de negocio declarada, FR-20): el post-mortem solo funciona si cada decisión dejó registrado su porqué en el momento, con las palabras de entonces. La validación generada rechaza mutaciones sin comment antes de persistir.',
  })
  comment: string;

  @ApiProperty({
    enum: GapFinderDecisionDiscardCategoryEnum,
    description:
      'Categoría estructurada del motivo de descarte; solo aplica cuando outcome es DISCARD (NULL en el resto — la coherencia outcome↔categoría es convención de datos en Fase 1, el enforcement llega con el motor). DEBT: apalancamiento inasumible. MOAT: sin ventaja competitiva defendible. VALUATION: buena empresa, precio sin margen. COMPLEXITY: fuera del círculo de competencia. SECTOR: tesis sectorial adversa. OTHER: motivo no tipificado (detallado en comment). Permite al post-mortem medir el coste de omisión POR CATEGORÍA (FR-25): ¿qué tipo de descarte sale más caro? Valores UPPERCASE (D3), mapeo lowercase en la frontera n8n.',
  })
  discardCategory?: GapFinderDecisionDiscardCategoryEnum;

  @ApiProperty({
    enum: GapFinderDecisionWaitKindEnum,
    description:
      'Subtipo de la espera; solo aplica cuando outcome es WAIT (NULL en el resto). VALUATION: la empresa gusta pero está cara — se registra el rango de interés (interestPriceLow/High) que disparará alerta al alcanzarse (FR-22, fase posterior). TIMING: no es su momento (catalizador pendiente, ciclo adverso) — el qué se espera va en comment. Valores UPPERCASE (D3), mapeo lowercase en la frontera n8n.',
  })
  waitKind?: GapFinderDecisionWaitKindEnum;

  @ApiProperty({
    type: Number,
    description:
      'Extremo bajo del rango de precio de interés para esperas de valoración (waitKind VALUATION). Cuando el precio entre en [low, high], la watchlist dispara alerta y la decisión se REABRE — nunca se auto-ejecuta (FR-22, fase posterior). NULL si la decisión no es un wait de valoración. Familia precios (D4): decimal[12,4].',
  })
  interestPriceLow?: number;

  @ApiProperty({
    type: Number,
    description:
      'Extremo alto del rango de precio de interés (par de interestPriceLow). El post-mortem de esperas evalúa además si un rango demasiado avaro dejó escapar la oportunidad (FR-25). NULL si no aplica.',
  })
  interestPriceHigh?: number;

  @ApiProperty({
    type: String,
    description:
      'Tesis propia del analista sobre la empresa, en sus términos: qué tiene que pasar para que la inversión funcione. Distinta de comment (el motivo puntual del desenlace) y de study.thesisSummary (la narrativa del motor): esta es la convicción personal contra la que se contrastará el resultado. NULL si no se redactó.',
  })
  ownThesis?: string;

  @ApiProperty({
    type: Object,
    description:
      'Criterios de invalidación de la tesis (FR-23), como array JSON de objetos {criterion, metric?, threshold?, direction?, auto: boolean, triggeredAt?}. Los criterios medibles (metric + threshold + direction, auto true) se vigilan automáticamente contra los datos del sistema en fases posteriores; los no medibles quedan como texto en criterion con auto false (vigilancia manual). triggeredAt se rellena si el criterio llegó a activarse. NULL si no se definieron. Ejemplo: [{"criterion": "ND/EBITDA supera 4x", "metric": "netDebtEbitda", "threshold": 4, "direction": "above", "auto": true}].',
  })
  killCriteria?: any;

  @ApiProperty({
    type: Number,
    description:
      'Precio de la acción en el momento exacto de decidir. Obligatorio (regla de negocio declarada): es la base del seguimiento sombra (FR-24) — los retornos a 6/12/24 meses de decision-review se miden desde este precio, para TODA decisión, incluidos los descartes. Familia precios (D4): decimal[12,4].',
  })
  priceAtDecision: number;

  @ApiProperty({
    type: String,
    description:
      'Ticker del ETF sectorial fijado como benchmark AL DECIDIR (ADR-012), p.ej. "XLK". Fijarlo en el momento de la decisión (y no al evaluar) evita el sesgo de elegir a posteriori el benchmark que más favorezca al alfa. NULL si no se fijó (el seguimiento sombra solo podrá medir retorno absoluto y vs mercado).',
  })
  benchmarkSector?: string;

  @ApiProperty({
    type: String,
    description:
      'Ticker del índice de mercado fijado como benchmark al decidir (par de benchmarkSector, ADR-012), p.ej. "SPY". Completa el alfa dual del post-mortem: vs sector y vs mercado, mismo período. NULL si no se fijó.',
  })
  benchmarkMarket?: string;

  @ApiProperty({
    type: () => [GapFinderDecisionReviewDto],
    description:
      'Navegación inversa hacia las revisiones de seguimiento sombra (D5: composición real — la pantalla de detalle de la decisión muestra sus 6/12/24 meses). Cada review registra retorno del activo y alfa dual contra los benchmarks fijados aquí.',
  })
  decisionReviews?: GapFinderDecisionReviewDto[];

  @ApiProperty({
    type: String,
    description:
      'Timestamp de creación de la decisión — el instante desde el que corren los horizontes del seguimiento sombra. Gestionado automáticamente por la auditoría del módulo.',
  })
  createdAt?: string;

  @ApiProperty({
    type: String,
    description:
      'Timestamp de la última modificación (p.ej. reapertura por alerta de watchlist, FR-22, o activación de un kill criterion en triggeredAt).',
  })
  updatedAt?: string;

  @ApiProperty({
    type: String,
    description:
      'Timestamp de borrado lógico. NULL indica decisión activa. Las decisiones no se borran en el flujo normal: son la materia prima del post-mortem.',
  })
  deletedAt?: string;
}
