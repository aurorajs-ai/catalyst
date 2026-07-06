/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/company.aurora.yaml
 */
import { GapFinderTickerHistoryDto } from '@api/gap-finder/ticker-history';
import { ApiProperty } from '@nestjs/swagger';

export class GapFinderCompanyDto {
  @ApiProperty({
    type: String,
    description:
      'Identificador interno único de la empresa. UUID v4 generado automáticamente. Es la clave primaria estable que referencian todos los demás módulos del BC (ticker-history, peer-group, annual-financial, analyst-estimate, market-share, decision, position...); nunca cambia aunque el ticker sí lo haga.',
  })
  id: string;

  @ApiProperty({
    type: Number,
    description:
      'Identificador secuencial autoincremental. Uso interno para ordenación cronológica de altas y referencias legibles en depuración. No se expone como clave de negocio.',
  })
  rowId: number;

  @ApiProperty({
    type: String,
    description:
      'Símbolo bursátil vigente de la empresa (p.ej. "ONDS"). Único a nivel de base de datos: es el punto de entrada habitual del usuario (crea/busca un estudio por ticker), pero al ser mutable en el tiempo su historial de cambios se registra en ticker-history en vez de sobrescribirse sin rastro.',
  })
  ticker: string;

  @ApiProperty({
    type: String,
    description:
      'Razón social o nombre comercial de la empresa. NULL indica que la ficha se creó a partir del ticker y aún no se ha enriquecido con datos de identidad (la ingesta puede completar este campo en una segunda pasada).',
  })
  name?: string;

  @ApiProperty({
    type: String,
    description:
      'Sector económico (GICS o equivalente) al que pertenece la empresa. Usado para calcular el sentimiento de sector (sentiment-snapshot con scope SECTOR) y para comparativas de múltiplos sectoriales en el estudio. NULL si aún no se ha clasificado.',
  })
  sector?: string;

  @ApiProperty({
    type: String,
    description:
      'Industria específica dentro del sector (nivel de detalle mayor que sector, p.ej. sector "Technology" / industria "Semiconductors"). Afina la selección de peers cuando el sector es demasiado amplio para ser comparable. NULL si no se ha clasificado.',
  })
  industry?: string;

  @ApiProperty({
    type: String,
    description:
      'País de domicilio fiscal o de cotización principal de la empresa (texto libre, no es una FK a common/country: el dominio de análisis financiero no necesita la jerarquía administrativa completa de ese módulo, solo una etiqueta para filtrar y agrupar). NULL si no se ha determinado.',
  })
  country?: string;

  @ApiProperty({
    type: String,
    description:
      'Central Index Key asignado por la SEC (EDGAR) a la empresa emisora. Identificador regulatorio estable que sobrevive a cambios de ticker y de nombre; permite reconciliar la empresa con filings SEC incluso tras un delisting o relisting (gap G1). NULL si la empresa no cotiza en un mercado bajo jurisdicción SEC.',
  })
  cik?: string;

  @ApiProperty({
    type: String,
    description:
      'International Securities Identification Number (ISO 6166) del valor. Identificador global independiente del exchange o del ticker local, útil para empresas que cotizan en varias plazas con tickers distintos. NULL si no se ha capturado todavía.',
  })
  isin?: string;

  @ApiProperty({
    type: String,
    description:
      'Mes (y opcionalmente día) de cierre del ejercicio fiscal de la empresa, en formato corto (p.ej. "12-31", "03-31"). Necesario porque no todas las empresas cierran en diciembre; sin este dato, comparar fiscalYear entre empresas de financials_annual podría alinear periodos que en realidad no son comparables. NULL si no se ha determinado.',
  })
  fiscalYearEnd?: string;

  @ApiProperty({
    type: String,
    description:
      'Código de divisa (ISO 4217, p.ej. "USD", "EUR") en que la empresa reporta sus estados financieros. Determina cómo se interpretan los importes absolutos de annual-financial y evita comparar cifras de empresas que reportan en divisas distintas sin conversión. NULL si no se ha determinado.',
  })
  reportingCurrency?: string;

  @ApiProperty({
    type: () => [GapFinderTickerHistoryDto],
    description:
      'Navegación inversa hacia el historial de tickers de la empresa (D5: única navegación inversa declarada para company; el resto de ~10 módulos que referencian companyId no la necesitan y engordarían el tipo GraphQL sin un consumidor real). La pantalla de detalle de company la usa para mostrar la traza completa de cambios de símbolo.',
  })
  tickerHistory?: GapFinderTickerHistoryDto[];

  @ApiProperty({
    type: String,
    description:
      'Timestamp de creación del registro de empresa. Gestionado automáticamente por la auditoría del módulo.',
  })
  createdAt?: string;

  @ApiProperty({
    type: String,
    description:
      'Timestamp de la última modificación del registro. Se actualiza cuando se enriquece la ficha (nombre, sector, identificadores regulatorios...).',
  })
  updatedAt?: string;

  @ApiProperty({
    type: String,
    description:
      'Timestamp de borrado lógico. NULL indica empresa activa. Preserva el histórico aunque la empresa deje de seguirse activamente (delisting), ya que sigue siendo el ancla de estudios y decisiones pasadas.',
  })
  deletedAt?: string;
}
