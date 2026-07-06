/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/backtest-result.aurora.yaml
 */
import { GapFinderBacktestRunDto } from '@api/gap-finder/backtest-run';
import { GapFinderCompanyDto } from '@api/gap-finder/company';
import { GapFinderBacktestResultVerdictEnum } from '@api/graphql';
import { ApiProperty } from '@nestjs/swagger';

export class GapFinderBacktestResultDto {
  @ApiProperty({
    type: String,
    description:
      'Identificador interno único del resultado. UUID v4 generado automáticamente (el PRD usa PK compuesta runId+asOf+companyId; D2 la traduce a id uuid + índice único compuesto).',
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
      'FK al run de backtest al que pertenece el resultado. Forma parte del índice único compuesto (backtestRunId, asOf, companyId) declarado en companyId; no lleva índice propio adicional porque el compuesto ya cubre las consultas por run (prefijo izquierdo). Expuesto en el detalle del run vía la navegación inversa backtestResults (D5).',
    example: '1b8595f9-294e-573b-86e7-85031fbb7a84',
  })
  backtestRunId: string;

  @ApiProperty({
    type: () => GapFinderBacktestRunDto,
    description: 'GapFinderBacktestRun [input here api field description]',
  })
  backtestRun?: GapFinderBacktestRunDto;

  @ApiProperty({
    type: String,
    description:
      'Fecha de corte de la simulación — la "fecha de conocimiento" del walk-forward: el veredicto de esta fila se calculó usando exclusivamente datos que eran públicos en asOf (filingDate ≤ asOf, FR-31), nunca información posterior (look-ahead bias). El runner avanza asOf trimestre a trimestre según backtest-run.rebalance. OJO: la columna es timestamptz bajo el capó (el CLI mapea date→timestamptz): el runner debe normalizar asOf a un instante canónico (medianoche UTC) para que la unicidad "por corte" del índice compuesto se cumpla de verdad. Briefing CLI pendiente para emitir pg date nativo.',
  })
  asOf: string;

  @ApiProperty({
    type: String,
    description:
      'FK a la empresa evaluada en esta fecha de corte. Cierra la clave natural del resultado: junto con backtestRunId y asOf forma el índice único compuesto — la base de datos rechaza un segundo resultado para la misma terna (un run no evalúa dos veces la misma empresa en el mismo corte). Sin navegación inversa en company (D5).',
    example: '34bb5859-977a-571c-a589-77e1bbfe8d7b',
  })
  companyId: string;

  @ApiProperty({
    type: () => GapFinderCompanyDto,
    description: 'GapFinderCompany [input here api field description]',
  })
  company?: GapFinderCompanyDto;

  @ApiProperty({
    enum: GapFinderBacktestResultVerdictEnum,
    description:
      'Veredicto que el baremo habría emitido en asOf, con los mismos 5 niveles que study.verdict (es literalmente el mismo baremo ejecutado retrospectivamente; los dominios deben mantenerse en lockstep). El análisis de calibración cruza este veredicto con los retornos forward: ¿las HIGHLY_UNDERVALUED de hace 5 años batieron de verdad al resto? Valores UPPERCASE (D3), mapeo lowercase en la frontera n8n (Fase 5).',
  })
  verdict: GapFinderBacktestResultVerdictEnum;

  @ApiProperty({
    type: Number,
    description:
      'Score compuesto del baremo en asOf, el valor continuo del que se deriva verdict. Obligatorio: sin score no hay resultado. Es la variable de los análisis de monotonía por quintiles (el veredicto discreto pierde granularidad). Familia múltiplos/ratios/scores (D4): decimal[10,4].',
  })
  compositeScore: number;

  @ApiProperty({
    type: Number,
    description:
      'Retorno del activo en los 6 meses POSTERIORES a asOf, como porcentaje. NULL hasta que el horizonte madura (asOf + 6 meses aún no ha llegado o los precios no se han computado). La "respuesta corta" del backtest al veredicto. Familia porcentajes/retornos (D4): decimal[8,4].',
  })
  fwdReturn6M?: number;

  @ApiProperty({
    type: Number,
    description:
      'Retorno del activo a 12 meses desde asOf. NULL hasta que el horizonte madura. El horizonte de referencia (coincide con las referencias de sector y mercado).',
  })
  fwdReturn12M?: number;

  @ApiProperty({
    type: Number,
    description:
      'Retorno del activo a 24 meses desde asOf. NULL hasta que el horizonte madura. El horizonte largo: las tesis de infravaloración suelen tardar más de un año en cerrarse (ventana coherente con ADR-012).',
  })
  fwdReturn24M?: number;

  @ApiProperty({
    type: Number,
    description:
      'Retorno del sector del activo en los 12 meses posteriores a asOf. Contextualiza fwdReturn12m: un +30% cuando el sector hizo +40% es alfa negativa. NULL hasta que madura el horizonte o si no hay referencia sectorial disponible para el período histórico.',
  })
  sectorReturn12M?: number;

  @ApiProperty({
    type: Number,
    description:
      'Retorno del índice de mercado en los 12 meses posteriores a asOf. La segunda referencia del análisis (par de sectorReturn12m). NULL hasta que madura el horizonte.',
  })
  marketReturn12M?: number;

  @ApiProperty({
    type: String,
    description:
      'Timestamp de creación del resultado (cuando el runner evaluó el corte). Gestionado automáticamente por la auditoría del módulo.',
  })
  createdAt?: string;

  @ApiProperty({
    type: String,
    description:
      'Timestamp de última modificación — en la práctica, el relleno de los retornos forward al madurar cada horizonte.',
  })
  updatedAt?: string;

  @ApiProperty({
    type: String,
    description:
      'Timestamp de borrado lógico. NULL indica resultado activo. El borrado se reserva a la invalidación administrativa de un run defectuoso completo (D6).',
  })
  deletedAt?: string;
}
