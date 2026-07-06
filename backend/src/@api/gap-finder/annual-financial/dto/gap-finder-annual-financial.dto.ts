/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/annual-financial.aurora.yaml
 */
import { GapFinderCompanyDto } from '@api/gap-finder/company';
import { ApiProperty } from '@nestjs/swagger';

export class GapFinderAnnualFinancialDto {
  @ApiProperty({
    type: String,
    description:
      'Identificador interno único de la fila de fundamentales anuales. UUID v4 generado automáticamente (la tabla original del PRD usa PK compuesta companyId+fiscalYear; D2 traduce esto a id uuid + índice único compuesto, primer uso de indexFields en el proyecto).',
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
      'FK a la empresa dueña de esta serie de fundamentales. Forma parte del índice único compuesto (companyId, fiscalYear) declarado en el campo fiscalYear; no lleva índice propio adicional porque el compuesto ya cubre las búsquedas por sola empresa (prefijo izquierdo del índice).',
    example: '34bb5859-977a-571c-a589-77e1bbfe8d7b',
  })
  companyId: string;

  @ApiProperty({
    type: () => GapFinderCompanyDto,
    description: 'GapFinderCompany [input here api field description]',
  })
  company?: GapFinderCompanyDto;

  @ApiProperty({
    type: Number,
    description:
      'Año fiscal (según fiscalYearEnd de la empresa, no necesariamente año natural) al que corresponden estos fundamentales. Junto con companyId forma la clave natural de la serie: la base de datos rechaza una segunda fila para el mismo (companyId, fiscalYear), reflejando que financials_annual se refresca (una fila por año-empresa) y no es un snapshot append-only.',
  })
  fiscalYear: number;

  @ApiProperty({
    type: Number,
    description:
      'Ingresos totales del ejercicio, en la divisa de reporte de la empresa (company.reportingCurrency). NULL si el dato aún no se ha ingerido para este año. Magnitud financiera absoluta (D4): decimal[18,2] cubre cifras de hasta billones con céntimos.',
  })
  revenue?: number;

  @ApiProperty({
    type: Number,
    description:
      'Beneficio antes de intereses, impuestos, depreciación y amortización del ejercicio. Base habitual del múltiplo EV/EBITDA usado en study. NULL si no se ha ingerido.',
  })
  ebitda?: number;

  @ApiProperty({
    type: Number,
    description:
      'Beneficio operativo (antes de intereses e impuestos, después de depreciación y amortización) del ejercicio. Complementa a ebitda para evaluar la carga real de amortización del negocio. NULL si no se ha ingerido.',
  })
  ebit?: number;

  @ApiProperty({
    type: Number,
    description:
      'Beneficio neto atribuible del ejercicio. Base de netMargin y de comparativas de rentabilidad final. NULL si no se ha ingerido.',
  })
  netIncome?: number;

  @ApiProperty({
    type: Number,
    description:
      'Flujo de caja libre (free cash flow) del ejercicio. Métrica central del baremo de valoración (p_fcf, fcf_yield en study): mide caja generada tras capex, menos manipulable contablemente que el beneficio neto. NULL si no se ha ingerido.',
  })
  fcf?: number;

  @ApiProperty({
    type: Number,
    description:
      'Deuda financiera total (corto + largo plazo) al cierre del ejercicio. Base de debt_equity y de la evaluación de apalancamiento en el baremo. NULL si no se ha ingerido.',
  })
  totalDebt?: number;

  @ApiProperty({
    type: Number,
    description:
      'Deuda financiera neta (deuda total menos caja y equivalentes) al cierre del ejercicio. Base de net_debt_ebitda, el ratio de apalancamiento más usado en el baremo de valoración. NULL si no se ha ingerido.',
  })
  netDebt?: number;

  @ApiProperty({
    type: Number,
    description:
      'Caja y equivalentes de caja al cierre del ejercicio. Usado para calcular netDebt y para evaluar la liquidez de la empresa. NULL si no se ha ingerido.',
  })
  cash?: number;

  @ApiProperty({
    type: Number,
    description:
      'Patrimonio neto (equity) al cierre del ejercicio. Base de debt_equity y de roe. NULL si no se ha ingerido.',
  })
  equity?: number;

  @ApiProperty({
    type: Number,
    description:
      'Número de acciones en circulación al cierre del ejercicio. Base para calcular market_cap y eps a partir de netIncome. Se modela como decimal (no int) porque algunas fuentes reportan cifras diluidas con fracciones. NULL si no se ha ingerido.',
  })
  sharesOutstanding?: number;

  @ApiProperty({
    type: Number,
    description:
      'Margen bruto del ejercicio (gross profit / revenue), expresado como ratio. Familia de múltiplos/ratios (D4): decimal[10,4]. NULL si no se ha ingerido o no es aplicable al modelo de negocio.',
  })
  grossMargin?: number;

  @ApiProperty({
    type: Number,
    description:
      'Margen EBITDA del ejercicio (ebitda / revenue), expresado como ratio. NULL si no se ha ingerido.',
  })
  ebitdaMargin?: number;

  @ApiProperty({
    type: Number,
    description:
      'Margen neto del ejercicio (netIncome / revenue), expresado como ratio. NULL si no se ha ingerido.',
  })
  netMargin?: number;

  @ApiProperty({
    type: Number,
    description:
      'Retorno sobre el capital invertido (return on invested capital) del ejercicio. Métrica de calidad del negocio usada en el baremo para distinguir crecimiento rentable de crecimiento destructor de valor. NULL si no se ha ingerido.',
  })
  roic?: number;

  @ApiProperty({
    type: Number,
    description:
      'Retorno sobre el patrimonio neto (return on equity) del ejercicio. Complementa a roic con una vista apalancada de la rentabilidad. NULL si no se ha ingerido.',
  })
  roe?: number;

  @ApiProperty({
    type: String,
    description:
      'Fecha en que la empresa publicó públicamente estos fundamentales (fecha del 10-K/20-F ante el regulador), no la fecha en que gap-finder los ingirió. Es el dato "point-in-time" que exige FR-31 para el backtesting (gap G9): sin esta fecha no se puede saber si, en una fecha pasada dada, este fundamental ya era público o todavía no (look-ahead bias). NULL si el dato se cargó sin metadato de publicación (p.ej. carga manual inicial); el motor de backtesting (fase posterior) debe tratar NULL como "fecha de publicación desconocida", no como "publicado inmediatamente". OJO: la columna es timestamptz bajo el capó (el CLI mapea date→timestamptz): las comparaciones point-in-time (filingDate ≤ asOf) exigen que el escritor normalice a un instante canónico (medianoche UTC). Briefing CLI pendiente para emitir pg date nativo. NOTA sobre el typo del PRD: ver descripción del módulo.',
  })
  filingDate?: string;

  @ApiProperty({
    type: String,
    description:
      'Fecha de cierre del periodo fiscal al que corresponden estos fundamentales (p.ej. "2023-09-30"), capturada del campo `date` del statement de origen (FMP). Distinta de filingDate (fecha de PUBLICACIÓN del 10-K/20-F, normalmente meses después del cierre) y de fiscalYear (el año fiscal como entero, clave natural de la serie): fiscalPeriodEnd es el día exacto de cierre, no el año ni la publicación. Es la fecha contra la que se resuelve el tipo de cambio point-in-time (gap-finder-fx-normalization, Fase 2b): la tasa aplicable a un ejercicio es la del día hábil inmediatamente anterior o igual a este cierre, nunca la tasa de hoy sobre un dato histórico. NULL si el dato se cargó sin metadato de cierre (p.ej. carga manual inicial); el motor de normalización de divisa debe tratar NULL como "cierre fiscal desconocido" y degradar ese punto en vez de inventar una fecha. OJO: la columna es timestamptz bajo el capó (el CLI mapea date→timestamptz): las comparaciones point-in-time exigen que el escritor normalice a un instante canónico (medianoche UTC), mismo gotcha ya documentado en filingDate. Briefing CLI pendiente para emitir pg date nativo (compartido con filingDate).',
  })
  fiscalPeriodEnd?: string;

  @ApiProperty({
    type: String,
    description:
      'Divisa del ESTADO FINANCIERO de este ejercicio (código ISO 4217, p.ej. "JPY", "USD"), capturada del campo reportedCurrency del statement de origen (FMP income-statement). ENMIENDA D10 (gap-finder-fx-normalization, hallazgo del smoke): es la divisa AUTORITATIVA para la conversión de FX de este ejercicio — distinta de company.reportingCurrency, que se toma del profile de FMP y para ADRs (empresas extranjeras cotizadas en NYSE/NASDAQ, p.ej. Sony o TSMC) es la divisa de COTIZACIÓN del valor (USD), no la divisa en la que la empresa realmente reporta sus cuentas. El ensamblador del motor (engine-input.assembler.ts) hila la divisa de cada punto anual desde ESTE campo, usando company.reportingCurrency solo como fallback cuando esta fila no lo tenga capturado (backfills antiguos). NULL si el dato se cargó sin metadato de divisa (p.ej. carga manual inicial o ingesta previa a esta enmienda).',
  })
  reportedCurrency?: string;

  @ApiProperty({
    type: String,
    description:
      'Identificador del adaptador o proveedor de datos que ingirió esta fila (p.ej. "fmp", "manual", "sec-edgar"). Referencia informativa a gap-finder/source-registry.code; deliberadamente NO es FK: la fila debe sobrevivir aunque la fuente se dé de baja del registro.',
  })
  source?: string;

  @ApiProperty({
    type: String,
    description:
      'Timestamp en que esta fila fue escrita por el proceso de ingesta (distinto de filingDate: aquí es cuándo gap-finder se enteró del dato, no cuándo la empresa lo publicó). Obligatorio: toda ingesta debe declarar cuándo ocurrió, para poder auditar la frescura de los datos usados en cada study.',
  })
  ingestedAt: string;

  @ApiProperty({
    type: String,
    description:
      'Timestamp de creación del registro. Gestionado automáticamente por la auditoría del módulo (distinto de ingestedAt, que es un dato de dominio).',
  })
  createdAt?: string;

  @ApiProperty({
    type: String,
    description:
      'Timestamp de la última modificación del registro (p.ej. al refrescar los fundamentales de un año ya cargado).',
  })
  updatedAt?: string;

  @ApiProperty({
    type: String,
    description:
      'Timestamp de borrado lógico. NULL indica fila activa. Se conserva por defecto para no perder el histórico de revisiones de un mismo año fiscal.',
  })
  deletedAt?: string;
}
