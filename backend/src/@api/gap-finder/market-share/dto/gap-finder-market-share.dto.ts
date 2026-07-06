/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/market-share.aurora.yaml
 */
import { GapFinderCompanyDto } from '@api/gap-finder/company';
import { ApiProperty } from '@nestjs/swagger';

export class GapFinderMarketShareDto {
  @ApiProperty({
    type: String,
    description:
      'Identificador interno único de la fila de cuota de mercado. UUID v4 generado automáticamente (la tabla original del PRD usa PK compuesta companyId+peerGroupHash+fiscalYear; D2 traduce esto a id uuid + índice único compuesto).',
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
      'FK a la empresa cuya cuota de mercado se calcula. Forma parte del índice único compuesto declarado en el campo fiscalYear; no lleva índice propio adicional porque el compuesto ya cubre las búsquedas que empiezan por empresa (prefijo izquierdo del índice).',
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
      'Hash que identifica de forma estable la composición concreta de peers (conjunto de peerCompanyId activos en peer-group) usada para calcular revenueSharePct. Permite detectar si dos filas son comparables (mismo hash = mismo conjunto de competidores) sin tener que serializar la lista completa de peers en cada fila.',
  })
  peerGroupHash: string;

  @ApiProperty({
    type: Number,
    description:
      'Año fiscal al que corresponde esta medición de cuota de mercado. Junto con companyId, peerGroupHash y engineVersion forma la clave natural de la fila: la base de datos rechaza una segunda fila para la misma cuaterna, pero permite conservar mediciones del mismo año bajo distintas composiciones de peer group o distintas versiones del motor.',
  })
  fiscalYear: number;

  @ApiProperty({
    type: String,
    description:
      'La versión del motor (ENGINE_VERSION) que produjo esta fila — parte de la clave de comparabilidad junto a peerGroupHash, de modo que un cambio de metodología/versión escribe filas nuevas y no pisa el histórico (BR-GAPFINDER-010/011). El índice único compuesto pasa de (companyId, peerGroupHash, fiscalYear) a (companyId, peerGroupHash, fiscalYear, engineVersion): tras un bump de ENGINE_VERSION, un recompute siempre crea fila nueva y las filas de versiones anteriores sobreviven como histórico versionado (nunca se sobrescriben ni se borran).',
  })
  engineVersion: string;

  @ApiProperty({
    type: Number,
    description:
      'Cuota de ingresos de la empresa respecto al total de ingresos del peer group (companyId.revenue / suma de revenue de los peers activos), expresada como porcentaje. Familia porcentajes/retornos (D4): decimal[8,4]. NULL si no se ha podido calcular (falta annual-financial de algún peer para ese fiscalYear).',
  })
  revenueSharePct?: number;

  @ApiProperty({
    type: String,
    description:
      'Timestamp de creación del registro. Gestionado automáticamente por la auditoría del módulo.',
  })
  createdAt?: string;

  @ApiProperty({
    type: String,
    description:
      'Timestamp de la última modificación del registro (p.ej. al recalcular la cuota tras una revisión de fundamentales).',
  })
  updatedAt?: string;

  @ApiProperty({
    type: String,
    description: 'Timestamp de borrado lógico. NULL indica fila activa.',
  })
  deletedAt?: string;
}
