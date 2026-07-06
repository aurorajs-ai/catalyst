/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/study.aurora.yaml
 */
import { GapFinderCompanyDto } from '@api/gap-finder/company';
import { GapFinderStudyVerdictEnum } from '@api/graphql';
import { ApiProperty } from '@nestjs/swagger';

export class GapFinderStudyDto {
  @ApiProperty({
    type: String,
    description:
      'Identificador interno único del estudio. UUID v4 generado automáticamente. Referenciado por study-run (studyId, al completarse el pipeline) y, en fases posteriores, por decision (ancla point-in-time del juicio, FR-20).',
  })
  id: string;

  @ApiProperty({
    type: Number,
    description:
      'Identificador secuencial autoincremental. Uso interno para ordenación cronológica y referencias legibles. No se expone como clave de negocio.',
  })
  rowId: number;

  @ApiProperty({
    type: String,
    description:
      'FK a la empresa analizada. Indexado: la consulta de evolución (todos los estudios de una empresa ordenados por studyDate) es el acceso principal a esta tabla. Sin navegación inversa en company (D5): company es referenciada por ~10 módulos y solo declara la navegación composicional de tickerHistory.',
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
      'Fecha del estudio — el eje temporal del histórico de evolución. Dos estudios de la misma empresa se comparan por esta fecha para ver cómo se movió el gap. Es la fecha de análisis, no la de ningún dato contable subyacente (esas viven en annual-financial con su filingDate).',
  })
  studyDate: string;

  @ApiProperty({
    type: Number,
    description:
      'Precio de cotización de la acción en el momento del estudio (FMP). Base del seguimiento posterior: el upside y las decisiones se miden contra este precio. Deliberadamente NOT NULL — el único dato de mercado irrenunciable: sin cotización no hay estudio, por degradado que llegue el resto (FR-18 no aplica aquí). Familia precios (D4): decimal[12,4] cubre penny stocks con 4 decimales.',
  })
  price: number;

  @ApiProperty({
    type: Number,
    description:
      'Capitalización bursátil de la empresa en el momento del estudio, en la divisa de cotización. Foto de mercado de la cabecera del informe. NULL si la fuente no la sirvió en el momento del estudio (degradación FR-18: se persiste con lo disponible). Magnitud absoluta (D4): decimal[18,2].',
  })
  marketCap?: number;

  @ApiProperty({
    type: Number,
    description:
      'Enterprise value (marketCap + deuda neta) en el momento del estudio. Numerador de los múltiplos EV/EBITDA y EV/Sales. NULL si falta marketCap o la deuda neta del último ejercicio (degradación FR-18). Magnitud absoluta (D4): decimal[18,2].',
  })
  enterpriseValue?: number;

  @ApiProperty({
    type: Number,
    description:
      'PER trailing twelve months (precio / beneficio por acción de los últimos 12 meses) en el momento del estudio. NULL si el dato no pudo calcularse (beneficio negativo o fuente caída — estudio degradado, FR-18). Familia múltiplos/ratios (D4): decimal[10,4].',
  })
  peTtm?: number;

  @ApiProperty({
    type: Number,
    description:
      'PER forward (precio / BPA estimado del próximo ejercicio, según consenso vigente). Múltiplo con peso 30% en el score del baremo. NULL si no hay estimaciones o el BPA estimado es negativo (estudio degradado, FR-18).',
  })
  peFwd?: number;

  @ApiProperty({
    type: Number,
    description:
      'Múltiplo EV/EBITDA en el momento del estudio. El múltiplo de mayor peso en el baremo (35%): menos sensible a estructura de capital y política contable que el PER. NULL si EBITDA es negativo o falta el dato (FR-18).',
  })
  evEbitda?: number;

  @ApiProperty({
    type: Number,
    description:
      'Múltiplo EV/Ventas en el momento del estudio. Peso 10% en el baremo; el recurso para empresas sin beneficios donde PER y EV/EBITDA no aplican. NULL si falta el dato (FR-18).',
  })
  evSales?: number;

  @ApiProperty({
    type: Number,
    description:
      'Múltiplo precio / flujo de caja libre en el momento del estudio. Peso 25% en el baremo: el FCF es la métrica menos manipulable contablemente. NULL si el FCF es negativo o falta (FR-18).',
  })
  pFcf?: number;

  @ApiProperty({
    type: Number,
    description:
      'Ratio PEG (PER / crecimiento esperado del BPA). Contextualiza si un PER alto está justificado por crecimiento. NULL si falta el PER o la tasa de crecimiento estimada (FR-18).',
  })
  peg?: number;

  @ApiProperty({
    type: Number,
    description:
      'Rentabilidad del flujo de caja libre (FCF / marketCap), el inverso de pFcf. Comparable directamente con la rentabilidad de la renta fija para evaluar el atractivo relativo. NULL si falta el dato (FR-18).',
  })
  fcfYield?: number;

  @ApiProperty({
    type: Number,
    description:
      'Ratio deuda neta / EBITDA en el momento del estudio. Alimenta el semáforo de deuda del informe con doble vara: absoluta (umbrales) y relativa (vs peers). NULL si EBITDA es negativo o falta el dato (FR-18).',
  })
  netDebtEbitda?: number;

  @ApiProperty({
    type: Number,
    description:
      'Ratio deuda total / patrimonio neto. Segunda métrica del bloque de deuda: mide apalancamiento estructural con independencia del ciclo de beneficios. NULL si falta el dato (FR-18).',
  })
  debtEquity?: number;

  @ApiProperty({
    type: Number,
    description:
      'Cobertura de intereses (EBIT / gasto financiero). Mide cuántas veces el beneficio operativo cubre el coste de la deuda; el indicador de estrés financiero más inmediato. NULL si no hay gasto financiero o falta el dato (FR-18).',
  })
  interestCoverage?: number;

  @ApiProperty({
    type: Number,
    description:
      'Mediana del PER forward del peer group activo en el momento del estudio. Referencia contra la que se mide el gap del peFwd propio (la mediana resiste outliers mejor que la media). NULL si el peer group no tenía datos suficientes (FR-18).',
  })
  peerMedianPeFwd?: number;

  @ApiProperty({
    type: Number,
    description:
      'Mediana del EV/EBITDA del peer group activo en el momento del estudio. Referencia del gap del múltiplo de mayor peso en el baremo. NULL si el peer group no tenía datos suficientes (FR-18).',
  })
  peerMedianEvEbitda?: number;

  @ApiProperty({
    type: Number,
    description:
      'Mediana del ratio deuda neta / EBITDA del peer group. La vara relativa del semáforo de deuda: 3x puede ser normal en utilities y alarmante en software. NULL si el peer group no tenía datos suficientes (FR-18).',
  })
  peerMedianNetDebtEbitda?: number;

  @ApiProperty({
    type: Number,
    description:
      'PER medio del sector (referencia absoluta, p.ej. datasets de Damodaran) en el momento del estudio. Permite avisar cuando el peer group entero cotiza caro respecto a su historia — un gap contra peers puede ser espejismo si todo el grupo está inflado. NULL si la fuente no estaba disponible (FR-18).',
  })
  sectorAvgPe?: number;

  @ApiProperty({
    type: Number,
    description:
      'PER medio del índice de mercado de referencia (S&P 500 / Stoxx) en el momento del estudio. La segunda referencia absoluta del informe, el telón de fondo de todas las comparativas. NULL si la fuente no estaba disponible (FR-18).',
  })
  marketAvgPe?: number;

  @ApiProperty({
    type: Number,
    description:
      'Percentil 1 año del composite de sentimiento de MERCADO (sentiment-snapshot scope MARKET) el día del estudio. Contexto y timing, nunca ajusta el rango de valoración (ADR-005): fuera de extremos (P10-P90) no hay señal. NULL si no había snapshot de mercado ese día (FR-18).',
  })
  marketSentimentPct?: number;

  @ApiProperty({
    type: Number,
    description:
      'Percentil 1 año del composite de sentimiento de SECTOR (sentiment-snapshot scope SECTOR del ETF sectorial) el día del estudio. Mismo carácter contextual que marketSentimentPct (ADR-005). NULL si no había snapshot sectorial (FR-18).',
  })
  sectorSentimentPct?: number;

  @ApiProperty({
    type: Number,
    description:
      'Percentil 1 año del composite de sentimiento del ACTIVO (sentiment-snapshot scope ASSET del ticker) el día del estudio. La resta assetSentimentPct − sectorSentimentPct aísla el componente idiosincrático del sentimiento. NULL si no había snapshot del activo (FR-18).',
  })
  assetSentimentPct?: number;

  @ApiProperty({
    type: String,
    description:
      'Interpretación textual de la celda de la matriz valoración × sentimiento que aplica al estudio (p.ej. "infravalorada con sentimiento deprimido: contrarian, vigilar catalizadores"). Lectura cualitativa, no entra en el score. NULL si el bloque de sentimiento se degradó (FR-18).',
  })
  sentimentContext?: string;

  @ApiProperty({
    type: Number,
    description:
      'Score compuesto del baremo de valoración: gap ajustado por crecimiento y deuda, ponderado por múltiplo (EV/EBITDA 35%, PER fwd 30%, P/FCF 25%, EV/Sales 10%). Es el número del que se deriva el verdict; obligatorio — un estudio sin score no es un estudio, por degradado que llegue el resto.',
  })
  compositeScore: number;

  @ApiProperty({
    enum: GapFinderStudyVerdictEnum,
    description:
      "Veredicto del baremo en 5 niveles, derivado de compositeScore (prima/descuento ajustado vs peers y referencias, spec §4: positivo = caro, negativo = barato). HIGHLY_OVERVALUED: prima extrema (gap ajustado > +30%). OVERVALUED: prima positiva — cotiza por encima de su valor razonable. FAIRLY_VALUED: dentro del rango justo. UNDERVALUED: descuento — gap negativo vs peers/referencias. HIGHLY_UNDERVALUED: descuento extremo (candidata a revisión prioritaria). Valores UPPERCASE por convención (D3); los literales españoles del SQL original ('altamente_sobrevalorada'...'altamente_infravalorada') son contrato del webhook n8n y se mapean en esa frontera (Fase 5). Obligatorio: es la conclusión del estudio.",
  })
  verdict: GapFinderStudyVerdictEnum;

  @ApiProperty({
    type: Number,
    description:
      'Extremo bajo (escenario bear) del rango de valor razonable por acción calculado por el baremo. Junto con base y high forma el rango de la cabecera del informe. NULL si el rango no pudo calcularse (depende de estimaciones de consenso; un estudio degradado por falta de consenso se persiste igualmente, FR-18). Familia precios (D4): decimal[12,4].',
  })
  fairValueLow?: number;

  @ApiProperty({
    type: Number,
    description:
      'Escenario base del rango de valor razonable por acción. Es la referencia contra la que se calcula upsideBasePct y el precio objetivo implícito del estudio. NULL si el rango no pudo calcularse (degradación FR-18, misma condición que fairValueLow).',
  })
  fairValueBase?: number;

  @ApiProperty({
    type: Number,
    description:
      'Extremo alto (escenario bull) del rango de valor razonable por acción. Cierra el rango bear/base/bull de la cabecera del informe. NULL si el rango no pudo calcularse (degradación FR-18).',
  })
  fairValueHigh?: number;

  @ApiProperty({
    type: Number,
    description:
      'Potencial de revalorización del escenario base: (fairValueBase − price) / price, expresado como porcentaje. El número que se sigue en la serie de evolución junto a verdict y compositeScore. NULL cuando fairValueBase es NULL (degradación FR-18). Familia porcentajes/retornos (D4): decimal[8,4].',
  })
  upsideBasePct?: number;

  @ApiProperty({
    type: String,
    description:
      'Resumen ejecutivo narrativo del estudio (6-10 líneas, generado por la capa de IA en fases posteriores): qué explica el gap, riesgo dominante y qué tendría que pasar para que se cierre. Prohibido que introduzca cifras que no estén en fullReport — los números los produce el motor, la IA solo los interpreta. NULL si la capa de IA no corrió (Fase 1 o degradación FR-18).',
  })
  thesisSummary?: string;

  @ApiProperty({
    type: String,
    description:
      'Tesis sectorial a 5 años (generada por la capa de IA): CAGR estimado del sector con fuentes, drivers, riesgos y el posicionamiento del activo (¿gana o pierde cuota contra ese telón de fondo?). Contrastada con la serie de market-share — si se contradicen, el informe lo señala. NULL si la capa de IA no corrió.',
  })
  sectorOutlook?: string;

  @ApiProperty({
    type: Object,
    description:
      'Informe completo estructurado del estudio. Su contrato lo define plantilla-informe-estudio.md (secciones 0-12: cabecera de veredicto, gap descompuesto múltiplo a múltiplo, fundamentales 10 años, comparativa de peers con justificación de composición, deuda en detalle, crecimiento y cuota, track record de proyecciones, contexto de sentimiento, tesis sectorial, evaluación de tesis externa, evolución vs estudio anterior y apéndice de datos con versiones y coste). Es el INPUT del motor de reportes de Catalyst y del dashboard: cualquier número de la cabecera debe poder rastrearse hasta este JSON. NULL en estudios de Fase 1 (aún no hay motor que lo genere).',
  })
  fullReport?: any;

  @ApiProperty({
    type: String,
    description:
      'Timestamp de creación del snapshot (momento en que el pipeline lo persistió). Gestionado automáticamente por la auditoría del módulo.',
  })
  createdAt?: string;

  @ApiProperty({
    type: String,
    description:
      'Timestamp de última modificación. En un snapshot inmutable no debería cambiar tras la creación (convención de datos en Fase 1; enforcement con el motor); se mantiene por consistencia con la arquitectura Aurora.',
  })
  updatedAt?: string;

  @ApiProperty({
    type: String,
    description:
      'Timestamp de borrado lógico. NULL indica estudio activo. Se reserva para correcciones administrativas (estudio generado con datos corruptos); borrar estudios rompe la serie de evolución, así que no forma parte del flujo normal.',
  })
  deletedAt?: string;
}
