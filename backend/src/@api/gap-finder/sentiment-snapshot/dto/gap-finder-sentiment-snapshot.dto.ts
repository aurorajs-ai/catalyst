/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/sentiment-snapshot.aurora.yaml
 */
import { GapFinderSentimentSnapshotScopeEnum } from '@api/graphql';
import { ApiProperty } from '@nestjs/swagger';

export class GapFinderSentimentSnapshotDto {
  @ApiProperty({
    type: String,
    description:
      'Identificador interno único del snapshot de sentimiento. UUID v4 generado automáticamente (la tabla original del PRD usa PK autoincremental con UNIQUE compuesto scope+scopeKey+snapshotDate; D2 traduce esto a id uuid + índice único compuesto).',
  })
  id: string;

  @ApiProperty({
    type: Number,
    description:
      'Identificador secuencial autoincremental para ordenación cronológica interna y referencias legibles.',
  })
  rowId: number;

  @ApiProperty({
    enum: GapFinderSentimentSnapshotScopeEnum,
    description:
      "Nivel de análisis del snapshot. MARKET: sentimiento agregado del mercado general (VIX, AAII, put/call de índice...). SECTOR: sentimiento de un sector o ETF sectorial concreto. ASSET: sentimiento específico de una empresa (ticker). Valores UPPERCASE por convención del proyecto (D3); el contrato lowercase original del PRD ('market' | 'sector' | 'asset') se mapea en la frontera del webhook n8n (Fase 5), no aquí.",
  })
  scope: GapFinderSentimentSnapshotScopeEnum;

  @ApiProperty({
    type: String,
    description:
      'Clave del elemento concreto dentro del scope. Para MARKET suele ser un índice de referencia ("SP500"); para SECTOR, el ticker del ETF sectorial; para ASSET, el ticker de la empresa. Es texto libre, no una FK a company (ver descripción del módulo): un mismo ticker puede aparecer aquí como scopeKey de ASSET sin que exista garantía de que ya haya una fila en company para él.',
  })
  scopeKey: string;

  @ApiProperty({
    type: String,
    description:
      'Fecha del snapshot. Junto con scope y scopeKey forma la clave natural de la serie: la base de datos rechaza un segundo snapshot para la misma terna (scope, scopeKey, snapshotDate). OJO: la columna es timestamptz bajo el capó (el CLI mapea date→timestamptz), así que la unicidad "por día" solo se cumple si el escritor normaliza el valor a un instante canónico (medianoche UTC) — dos timestamps distintos del mismo día serían filas distintas para la BD. Briefing CLI pendiente para emitir pg date nativo.',
  })
  snapshotDate: string;

  @ApiProperty({
    type: Number,
    description:
      'Índice VIX (volatilidad implícita del S&P 500, CBOE) del día. Solo aplica a scope MARKET; NULL en SECTOR/ASSET o si la fuente no respondió ese día.',
  })
  vix?: number;

  @ApiProperty({
    type: Number,
    description:
      'Ratio de estructura temporal del VIX (VIX spot / VIX3M). Valores por debajo de 1 (backwardation) suelen señalar estrés de mercado a corto plazo. Solo aplica a scope MARKET; NULL si no aplica o no se capturó.',
  })
  vixTermRatio?: number;

  @ApiProperty({
    type: Number,
    description:
      'Ratio put/call (CBOE) del día, de mercado o del ticker según el scope. Ratios altos indican mayor cobertura bajista/miedo. NULL si no aplica al scope o no se capturó.',
  })
  putCall?: number;

  @ApiProperty({
    type: Number,
    description:
      'Spread alcistas menos bajistas de la encuesta semanal AAII Sentiment Survey. Indicador contrarian de sentimiento minorista: extremos suelen preceder giros de mercado. Solo aplica a scope MARKET; NULL en otros scopes o semanas sin encuesta.',
  })
  aaiiSpread?: number;

  @ApiProperty({
    type: Number,
    description:
      'Spread de crédito high yield (FRED BAMLH0A0HYM2) del día. Sentimiento del dinero institucional: spreads amplios señalan aversión al riesgo. Solo aplica a scope MARKET; NULL en otros scopes o si la fuente no respondió.',
  })
  hySpread?: number;

  @ApiProperty({
    type: Number,
    description:
      'Porcentaje de valores del universo (mercado o sector) cotizando por encima de su media móvil de 200 sesiones. Mide amplitud de la tendencia, no solo su nivel. NULL si no aplica al scope (ASSET) o no se capturó.',
  })
  breadthPctAbove200Ma?: number;

  @ApiProperty({
    type: Number,
    description:
      'Fuerza relativa a 3 meses del ETF sectorial frente al S&P 500 (o del activo frente a su sector/mercado, según scope). Mide si el elemento está ganando o perdiendo momentum relativo. NULL si no se capturó.',
  })
  relStrength3M?: number;

  @ApiProperty({
    type: Number,
    description:
      'Flujos netos de entrada/salida del ETF sectorial en el último mes (normalizado). Solo aplica a scope SECTOR; NULL en otros scopes o si la fuente no reporta flujos para ese sector.',
  })
  etfFlows1M?: number;

  @ApiProperty({
    type: Number,
    description:
      'Score de sentimiento de noticias (Marketaux u otro proveedor agregable por sector o ticker), normalizado. Aplica a SECTOR y ASSET; NULL en MARKET o si no hay cobertura de noticias suficiente ese día.',
  })
  newsSentiment?: number;

  @ApiProperty({
    type: Number,
    description:
      'Ratio bull/bear nativo de redes sociales orientadas a mercados (StockTwits) para el ticker. Solo aplica a scope ASSET; NULL en otros scopes o si el ticker no tiene volumen suficiente de menciones.',
  })
  socialBullRatio?: number;

  @ApiProperty({
    type: Number,
    description:
      'Volumen de menciones del ticker en redes sociales (Reddit, StockTwits) durante el día. Contextualiza socialBullRatio: un ratio extremo con pocas menciones es menos fiable que uno con volumen alto. Solo aplica a scope ASSET; NULL en otros scopes.',
  })
  mentionVolume?: number;

  @ApiProperty({
    type: Number,
    description:
      'Porcentaje del float en corto (short interest), publicación quincenal de FINRA. Solo aplica a scope ASSET; NULL en otros scopes o entre publicaciones.',
  })
  shortInterestPct?: number;

  @ApiProperty({
    type: Number,
    description:
      'Días necesarios para cubrir todas las posiciones cortas al volumen medio de negociación (short interest / volumen medio diario). Complementa shortInterestPct: mide cuánto tardaría un short squeeze en agotar la cobertura. Solo aplica a scope ASSET; NULL en otros scopes.',
  })
  daysToCover?: number;

  @ApiProperty({
    type: Number,
    description:
      'Rango percentil de la volatilidad implícita del activo respecto a su propio histórico (0-100). Indica si las opciones están "caras" o "baratas" en términos relativos, no absolutos. Solo aplica a scope ASSET; NULL en otros scopes.',
  })
  ivRank?: number;

  @ApiProperty({
    type: Number,
    description:
      'Ratio de revisiones de estimaciones al alza sobre el total (alza / (alza + baja)), derivado de FMP analyst-estimates/price-target. Momentum de revisiones: mide si el consenso de analistas está mejorando o empeorando sus proyecciones. Solo aplica a scope ASSET; NULL en otros scopes.',
  })
  revisionRatio?: number;

  @ApiProperty({
    type: Number,
    description:
      'Compras netas de insiders (compras menos ventas, en número de transacciones) según SEC Form 4 / openinsider.com. Puede ser negativo (predominan ventas); no se marca unsigned porque el signo es información relevante (compras en pánico del mercado = señal contraria potente). Solo aplica a scope ASSET; NULL en otros scopes o sin actividad reportada.',
  })
  insiderNetBuys?: number;

  @ApiProperty({
    type: Number,
    description:
      'Score compuesto de sentimiento del nivel (combinación ponderada de los indicadores crudos anteriores aplicables a este scope). Es la salida normalizada que consume study para calcular market/sector/assetSentimentPct. NULL hasta que el motor de cálculo (fase posterior) lo compute.',
  })
  compositeScore?: number;

  @ApiProperty({
    type: Number,
    description:
      'Percentil de compositeScore respecto a su propio histórico de 1 año (0-100). Contextualiza si el sentimiento actual es extremo o normal para ese scope/scopeKey concreto, no en términos absolutos. NULL hasta que el motor de cálculo lo compute.',
  })
  percentile1Y?: number;

  @ApiProperty({
    type: Object,
    description:
      'Payload crudo de los indicadores tal y como se recibieron de las fuentes externas antes de normalizar, conservado para diagnóstico y recálculo del baremo sin volver a llamar a las APIs de origen. NULL si no se preservó el payload.',
  })
  raw?: any;

  @ApiProperty({
    type: String,
    description:
      'Timestamp de creación del registro. Gestionado automáticamente por la auditoría del módulo; en una serie append-only equivale de facto al momento de captura del snapshot.',
  })
  createdAt?: string;

  @ApiProperty({
    type: String,
    description:
      'Timestamp de última modificación del registro. En la práctica no debería cambiar tras la creación (append-only), pero se mantiene por consistencia con la arquitectura Aurora.',
  })
  updatedAt?: string;

  @ApiProperty({
    type: String,
    description:
      'Timestamp de borrado lógico. NULL indica snapshot activo. El borrado (delete/deleteById) se mantiene disponible como corrección administrativa ante una captura errónea (D6); no forma parte del flujo normal de la serie.',
  })
  deletedAt?: string;
}
