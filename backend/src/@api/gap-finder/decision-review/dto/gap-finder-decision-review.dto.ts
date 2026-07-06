/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/decision-review.aurora.yaml
 */
import { GapFinderDecisionDto } from '@api/gap-finder/decision';
import { ApiProperty } from '@nestjs/swagger';

export class GapFinderDecisionReviewDto {
  @ApiProperty({
    type: String,
    description:
      'Identificador interno único de la revisión. UUID v4 generado automáticamente (el PRD usa PK compuesta decisionId+horizonMonths; D2 la traduce a id uuid + índice único compuesto).',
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
      'FK a la decisión evaluada. Forma parte del índice único compuesto (decisionId, horizonMonths) declarado en horizonMonths; no lleva índice propio adicional porque el compuesto ya cubre las búsquedas por decisión (prefijo izquierdo). Expuesta en el detalle de decision vía la navegación inversa decisionReviews (D5).',
    example: 'fa57d602-ec9d-571f-8823-8a5f89defdb0',
  })
  decisionId: string;

  @ApiProperty({
    type: () => GapFinderDecisionDto,
    description: 'GapFinderDecision [input here api field description]',
  })
  decision?: GapFinderDecisionDto;

  @ApiProperty({
    type: Number,
    description:
      'Horizonte de la evaluación en meses: 6, 12 o 24 (ventana máxima de 24 meses, ADR-012). Deliberadamente int y no enum (D3): es un valor cuantitativo, no una categoría — el motor calcula con él (fechas objetivo) y podría ampliarse sin migración de enum. Junto con decisionId forma la clave natural: la base de datos rechaza una segunda review para el mismo (decisionId, horizonMonths).',
  })
  horizonMonths: number;

  @ApiProperty({
    type: Number,
    description:
      'Retorno del activo desde priceAtDecision hasta el horizonte, como porcentaje. Para un descarte, mide el coste de omisión; para una entrada, la calidad del timing. NULL si aún no se pudo computar (activo deslistado, datos no disponibles). Familia porcentajes/retornos (D4): decimal[8,4].',
  })
  assetReturnPct?: number;

  @ApiProperty({
    type: Number,
    description:
      'Retorno del benchmark sectorial (decision.benchmarkSector) en el mismo período exacto. NULL si la decisión no fijó benchmark sectorial o el dato no estaba disponible.',
  })
  sectorReturnPct?: number;

  @ApiProperty({
    type: Number,
    description:
      'Retorno del benchmark de mercado (decision.benchmarkMarket) en el mismo período. La segunda vara del alfa dual (FR-25). NULL si no se fijó benchmark de mercado o falta el dato.',
  })
  marketReturnPct?: number;

  @ApiProperty({
    type: Number,
    description:
      'Alfa contra el sector: assetReturnPct − sectorReturnPct. Aísla si el acierto/error fue selección de valor o simplemente exposición al sector. NULL si falta alguno de los dos componentes.',
  })
  alphaVsSectorPct?: number;

  @ApiProperty({
    type: Number,
    description:
      'Alfa contra el mercado: assetReturnPct − marketReturnPct. Completa el alfa dual: batir al sector pero no al mercado cuenta una historia distinta que batir a ambos. NULL si falta algún componente.',
  })
  alphaVsMarketPct?: number;

  @ApiProperty({
    type: Boolean,
    description:
      'Solo para decisiones WAIT de valoración: ¿el precio llegó a tocar el rango de interés [interestPriceLow, interestPriceHigh] dentro del horizonte? Mide la eficacia de las esperas y detecta rangos avaros que dejaron escapar la oportunidad (FR-25). NULL cuando la decisión no era un wait de valoración (no aplica).',
  })
  rangeReached?: boolean;

  @ApiProperty({
    type: String,
    description:
      'Timestamp en que el cron computó esta revisión. Obligatorio: la review nace computada (no hay filas "pendientes" — la fila se inserta con sus resultados); distingue además recomputaciones administrativas del cómputo original.',
  })
  computedAt: string;

  @ApiProperty({
    type: String,
    description:
      'Timestamp de creación del registro. Gestionado automáticamente por la auditoría del módulo; en la práctica coincide con computedAt.',
  })
  createdAt?: string;

  @ApiProperty({
    type: String,
    description:
      'Timestamp de última modificación. En una serie append-only no debería cambiar tras la creación; se mantiene por consistencia con la arquitectura Aurora.',
  })
  updatedAt?: string;

  @ApiProperty({
    type: String,
    description:
      'Timestamp de borrado lógico. NULL indica review activa. El borrado se reserva a la corrección administrativa (recomputar un horizonte con datos corregidos), no al flujo normal (D6).',
  })
  deletedAt?: string;
}
