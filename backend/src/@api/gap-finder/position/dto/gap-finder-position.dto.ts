/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/position.aurora.yaml
 */
import { GapFinderCompanyDto } from '@api/gap-finder/company';
import { GapFinderDecisionDto } from '@api/gap-finder/decision';
import { GapFinderPositionEventDto } from '@api/gap-finder/position-event';
import { GapFinderPositionExitReasonEnum, GapFinderPositionStatusEnum } from '@api/graphql';
import { ApiProperty } from '@nestjs/swagger';

export class GapFinderPositionDto {
  @ApiProperty({
    type: String,
    description:
      'Identificador interno único de la posición. UUID v4 generado automáticamente. Referenciado por position-event (positionId).',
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
      'FK a la empresa de la posición. Denormalización deliberada respecto a decision.companyId: la cartera se lista por empresa sin pasar por la decisión. Indexada por ese acceso. Sin navegación inversa en company (D5).',
    example: '34bb5859-977a-571c-a589-77e1bbfe8d7b',
  })
  companyId: string;

  @ApiProperty({
    type: () => GapFinderCompanyDto,
    description: 'GapFinderCompany [input here api field description]',
  })
  company?: GapFinderCompanyDto;

  @ApiProperty({
    type: String,
    description:
      'FK a la decisión ENTER que abrió la posición. Cierra el ciclo juicio→ejecución (D5): desde la posición se llega al estudio que la motivó (position→decision→study) y a los benchmarks fijados al decidir, que son los que alimentan el alfa dual del cierre. Sin navegación inversa en decision.',
    example: 'fa57d602-ec9d-571f-8823-8a5f89defdb0',
  })
  decisionId: string;

  @ApiProperty({
    type: () => GapFinderDecisionDto,
    description: 'GapFinderDecision [input here api field description]',
  })
  decision?: GapFinderDecisionDto;

  @ApiProperty({
    enum: GapFinderPositionStatusEnum,
    description:
      'Estado de la posición. OPEN: en cartera, con vigilancia operativa activa (kill criteria, earnings). CLOSED: cerrada — los campos de salida (exitReason, realizedPnl, benchmarks y alfas) deben estar rellenados. Valores UPPERCASE (D3); literales lowercase del PRD en la frontera n8n (Fase 5). Indexado: el panel de cartera filtra por posiciones vivas.',
  })
  status: GapFinderPositionStatusEnum;

  @ApiProperty({
    type: String,
    description:
      'Fecha de apertura de la posición (fecha del evento ENTRY). NULL solo en el intervalo administrativo entre crear la ficha y registrar la entrada; el período del alfa dual se mide desde aquí.',
  })
  openedAt?: string;

  @ApiProperty({
    type: String,
    description:
      'Fecha de cierre de la posición (fecha del evento EXIT). NULL mientras la posición está OPEN. El período closedAt − openedAt es el mismo que se aplica a los retornos de los benchmarks para el alfa dual (FR-25).',
  })
  closedAt?: string;

  @ApiProperty({
    enum: GapFinderPositionExitReasonEnum,
    description:
      'Taxonomía del motivo de salida (FR-20.3); NULL mientras la posición está OPEN. THESIS_FULFILLED: el precio alcanzó el valor razonable — la tesis se cumplió. KILL_CRITERION: se activó un criterio de invalidación (ver exitKillCriterion). STOP: salida por gestión de riesgo/pérdida máxima. BETTER_OPPORTUNITY: rotación hacia una oportunidad superior. MISTAKE_ADMITTED: reconocimiento de error de análisis. LIQUIDITY_NEED: necesidad de liquidez ajena a la tesis. El post-mortem agrega P/L y alfa POR MOTIVO: la calidad de las salidas por disciplina vs las forzadas. Valores UPPERCASE (D3), mapeo lowercase en la frontera n8n.',
  })
  exitReason?: GapFinderPositionExitReasonEnum;

  @ApiProperty({
    type: String,
    description:
      'Cuál de los kill criteria de la decisión se activó, cuando exitReason es KILL_CRITERION. Texto libre que referencia el criterio (copiado o citado de decision.killCriteria) para que el post-mortem no tenga que reconstruirlo. NULL si la salida no fue por kill criterion.',
  })
  exitKillCriterion?: string;

  @ApiProperty({
    type: Number,
    description:
      'Pérdida o ganancia realizada al cierre, en valor absoluto (divisa de la cuenta). NULL mientras la posición está OPEN. Magnitud absoluta (D4): decimal[18,2].',
  })
  realizedPnl?: number;

  @ApiProperty({
    type: Number,
    description:
      'Pérdida o ganancia realizada al cierre, como porcentaje sobre el capital invertido. NULL mientras OPEN. Familia porcentajes/retornos (D4): decimal[8,4].',
  })
  realizedPnlPct?: number;

  @ApiProperty({
    type: Number,
    description:
      'Retorno del benchmark sectorial (decision.benchmarkSector) durante el período exacto de la posición (openedAt→closedAt). Rellenado al cierre. NULL mientras OPEN o si la decisión no fijó benchmark sectorial.',
  })
  benchmarkSectorReturnPct?: number;

  @ApiProperty({
    type: Number,
    description:
      'Retorno del benchmark de mercado (decision.benchmarkMarket) en el mismo período. Rellenado al cierre. NULL mientras OPEN o sin benchmark fijado.',
  })
  benchmarkMarketReturnPct?: number;

  @ApiProperty({
    type: Number,
    description:
      'Alfa realizada contra el sector: realizedPnlPct − benchmarkSectorReturnPct (FR-25). La primera vara del alfa dual: ¿la posición ganó por selección o porque todo el sector subió? NULL hasta el cierre.',
  })
  alphaVsSectorPct?: number;

  @ApiProperty({
    type: Number,
    description:
      'Alfa realizada contra el mercado: realizedPnlPct − benchmarkMarketReturnPct (FR-25). La segunda vara del alfa dual. NULL hasta el cierre.',
  })
  alphaVsMarketPct?: number;

  @ApiProperty({
    type: () => [GapFinderPositionEventDto],
    description:
      'Navegación inversa hacia los eventos de la posición (D5: composición real — el detalle de la posición muestra su historial de operaciones). Serie append-only (ADR-011): la posición se reconstruye de sus eventos; v1 opera con ENTRY y EXIT únicos, pero el modelo ya soporta parciales (ADD/TRIM) sin migración.',
  })
  positionEvents?: GapFinderPositionEventDto[];

  @ApiProperty({
    type: String,
    description:
      'Timestamp de creación del registro de posición. Gestionado automáticamente por la auditoría del módulo.',
  })
  createdAt?: string;

  @ApiProperty({
    type: String,
    description:
      'Timestamp de la última modificación (transición OPEN→CLOSED y relleno de los campos de cierre).',
  })
  updatedAt?: string;

  @ApiProperty({
    type: String,
    description:
      'Timestamp de borrado lógico. NULL indica posición activa en el histórico. Las posiciones cerradas NO se borran: son el corazón del post-mortem de FR-25.',
  })
  deletedAt?: string;
}
