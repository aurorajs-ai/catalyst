/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/historical-price.aurora.yaml
 */
import { GapFinderCompanyDto } from '@api/gap-finder/company';
import { ApiProperty } from '@nestjs/swagger';

export class GapFinderHistoricalPriceDto {
  @ApiProperty({
    type: String,
    description:
      'Identificador interno único de la fila de precio histórico. UUID v4 generado automáticamente.',
  })
  id: string;

  @ApiProperty({
    type: Number,
    description:
      'Identificador secuencial autoincremental para ordenación interna y referencias legibles.',
  })
  rowId: number;

  @ApiProperty({
    type: String,
    description:
      'FK a la empresa dueña de esta fila de precio. Identidad POR EMPRESA, no por ticker(consistente con annual-financial: el ticker puede cambiar — ver ticker-history — la empresano), así que la serie sobrevive a un rename de ticker. Forma parte del índice único compuesto(companyId, priceDate) declarado en el campo priceDate; no lleva índice propio adicionalporque el compuesto ya cubre las búsquedas por sola empresa (prefijo izquierdo del índice).',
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
      'Día hábil de cotización al que corresponde el cierre (según el calendario de publicación deFMP). Junto con companyId forma la clave natural que hace la persistencia idempotente (unasola fila por empresa y día) y sirve el lookup point-in-time del ensamblador: el snapshotaplicable a una fecha asOf es la fila con priceDate ≤ asOf MÁS RECIENTE para esa empresa,nunca una fecha posterior (un asOf en sábado usa el cierre del viernes, no el del lunes —misma disciplina que rateDate en fx-rate y filingDate en annual-financial). OJO: la columna estimestamptz bajo el capó (el CLI mapea date→timestamptz): las comparaciones point-in-time(priceDate ≤ asOf) exigen que el escritor normalice a un instante canónico (medianoche UTC),mismo gotcha ya documentado en filingDate/fiscalPeriodEnd. Briefing CLI pendiente para emitirpg date nativo (compartido con esos campos).',
  })
  priceDate: string;

  @ApiProperty({
    type: Number,
    description:
      'Precio de cierre de la acción en priceDate (FMP, endpoint historical-price-eod). FamiliaPRECIO (D4 del BC), misma escala que study.price: decimal[12,4] cubre penny stocks con 4decimales. Es el dato irrenunciable de la fila — sin cierre no hay observación que persistir.',
  })
  close: number;

  @ApiProperty({
    type: Number,
    description:
      'Capitalización bursátil de la empresa en priceDate (FMP, endpoint dedicadohistorical-market-capitalization; ver design D7). Familia MAGNITUD absoluta (D4), comorevenue: decimal[18,2]. NULL cuando FMP no cubre market cap histórico para esaempresa/fecha — degrada honestamente las cifras EV de ese punto (FR-18) sin afectar alprecio, que es real.',
  })
  marketCap?: number;

  @ApiProperty({
    type: String,
    description:
      'Identificador del adaptador o proveedor que ingirió esta fila (p.ej. "fmp"). Referenciainformativa a gap-finder/source-registry.code; deliberadamente NO es FK, mismo criterio queannual-financial.source y fx-rate.source: la fila debe sobrevivir aunque la fuente se dé debaja del registro.',
  })
  source?: string;

  @ApiProperty({
    type: String,
    description:
      'Timestamp en que esta fila fue escrita por el proceso de ingesta (distinto de priceDate: aquíes cuándo gap-finder se enteró del dato, no el día de cotización). Obligatorio: toda filapersistida debe declarar cuándo se resolvió, para poder auditar su frescura frente a laventana de backfill.',
  })
  ingestedAt: string;

  @ApiProperty({
    type: String,
    description:
      'Timestamp de creación del registro. Gestionado automáticamente por la auditoría del módulo.',
  })
  createdAt?: string;

  @ApiProperty({
    type: String,
    description:
      'Timestamp de la última modificación del registro (p.ej. al refrescar close/marketCap en unre-ingest idempotente del mismo día).',
  })
  updatedAt?: string;

  @ApiProperty({
    type: String,
    description:
      'Timestamp de borrado lógico. NULL indica fila activa en la serie de precios históricos.',
  })
  deletedAt?: string;
}
