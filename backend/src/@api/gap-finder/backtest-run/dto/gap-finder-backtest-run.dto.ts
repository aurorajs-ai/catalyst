/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/backtest-run.aurora.yaml
 */
import { GapFinderBacktestResultDto } from '@api/gap-finder/backtest-result';
import { GapFinderBacktestRunStatusEnum } from '@api/graphql';
import { ApiProperty } from '@nestjs/swagger';

export class GapFinderBacktestRunDto {
  @ApiProperty({
    type: String,
    description:
      'Identificador interno único del run de backtest. UUID v4 generado automáticamente. Referenciado por backtest-result (backtestRunId).',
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
      'Versión del motor de cálculo (baremo) con la que se ejecutó la simulación, en formato semver (p.ej. "1.0.0"). Obligatoria e indexada: es la clave de comparabilidad de FR-34 — los resultados de dos runs solo se comparan entre sí si comparten engineVersion, porque un cambio en pesos o umbrales del baremo altera los scores de forma no comparable. El listado filtra por versión para agrupar simulaciones equivalentes.',
  })
  engineVersion: string;

  @ApiProperty({
    type: String,
    description:
      'Descripción del universo de empresas simulado (p.ej. "S&P 500 constituyentes históricos 2016-2024, incluidas deslistadas"). Debe incluir las empresas DESLISTADAS durante el período: excluirlas introduce sesgo de supervivencia (solo sobreviven las que fueron bien) y infla artificialmente los retornos del backtest.',
  })
  universe: string;

  @ApiProperty({
    type: String,
    description:
      'Fecha de inicio del período simulado. Obligatoria: define, junto a periodEnd, la ventana walk-forward sobre la que el runner itera trimestre a trimestre.',
  })
  periodStart: string;

  @ApiProperty({
    type: String,
    description:
      'Fecha de fin del período simulado. Debe dejar margen para que maduren los retornos forward de los últimos asOf (un resultado con asOf a 6 meses del final solo podrá rellenar fwdReturn6m).',
  })
  periodEnd: string;

  @ApiProperty({
    type: String,
    description:
      'Frecuencia de re-evaluación del universo durante la simulación (p.ej. "QUARTERLY": el runner recalcula veredictos cada trimestre). Deliberadamente varchar y no enum: el PRD solo declara el default trimestral sin cerrar el dominio de frecuencias — se promoverá a enum cuando la Fase 3b defina las cadencias soportadas (mismo criterio que special-situation.status).',
  })
  rebalance: string;

  @ApiProperty({
    type: Object,
    description:
      'Parámetros adicionales de la simulación (pesos del baremo si se sobreescriben, filtros de liquidez, tamaño mínimo de peer group...). JSON libre porque el espacio de parámetros lo definirá el runner en Fase 3b; registrarlos aquí hace cada run reproducible. NULL si el run usó la configuración por defecto del motor.',
  })
  params?: any;

  @ApiProperty({
    enum: GapFinderBacktestRunStatusEnum,
    description:
      'Estado de la ejecución del backtest walk-forward. QUEUED: encolado, pendiente de arrancar. RUNNING: en ejecución (ver currentStep). DONE: completado con éxito (backtestResults poblados). FAILED: abortado por un error de infraestructura (ver error) — un run con corte(s) sin veredicto por falta de datos NO es FAILED, es un skip normal del runner (design D2). Espeja el bloque de estado de study-run (design D8) para que la ejecución sea observable y gestionable. Indexado para los filtros del panel de monitorización (runs en curso, fallos pendientes).',
  })
  status: GapFinderBacktestRunStatusEnum;

  @ApiProperty({
    type: String,
    description:
      'Cursor de progreso del walk-forward en curso cuando status es RUNNING (p.ej. "2018-Q1 · 12/320"). Deliberadamente varchar y NO enum como study-run.currentStep: study-run tiene un pipeline de pasos FIJOS y enumerables (INGESTION, PEERS, CALCULATION...), pero un backtest no tiene una secuencia de pasos cerrada — su progreso es un cursor libre (trimestre, empresa) que avanza sobre el producto cartesiano asOf × universo, cuyo tamaño y orden dependen de los parámetros del run (periodStart/periodEnd/rebalance/universe). Un enum forzaría a enumerar de antemano algo que varía por run. NULL cuando el run no está en ejecución (QUEUED, DONE, FAILED).',
  })
  currentStep?: string;

  @ApiProperty({
    type: String,
    description:
      'Mensaje o traza del error de infraestructura que abortó la ejecución (BD caída, excepción no controlada). NULL salvo en status FAILED. Un corte (asOf, empresa) que el motor no puede computar (NOT_RATED) no aterriza aquí: el runner lo salta y continúa (design D2), este campo es solo para el fallo del run completo.',
  })
  error?: string;

  @ApiProperty({
    type: String,
    description:
      'Timestamp de arranque del run. Obligatorio como en study-run: todo run nace con su marca temporal de inicio, base para medir la duración total del walk-forward.',
  })
  startedAt: string;

  @ApiProperty({
    type: String,
    description:
      'Timestamp de finalización (transición a DONE o FAILED). NULL mientras el run sigue en QUEUED o RUNNING. La diferencia finishedAt − startedAt mide la duración total de la simulación walk-forward.',
  })
  finishedAt?: string;

  @ApiProperty({
    type: () => [GapFinderBacktestResultDto],
    description:
      'Navegación inversa hacia los resultados del run (D5: composición real — el detalle del run muestra su matriz de veredictos por trimestre y empresa, base del análisis de monotonía y spread de fases posteriores).',
  })
  backtestResults?: GapFinderBacktestResultDto[];

  @ApiProperty({
    type: String,
    description:
      'Timestamp de creación del run. Gestionado automáticamente por la auditoría del módulo.',
  })
  createdAt?: string;

  @ApiProperty({
    type: String,
    description: 'Timestamp de la última modificación del registro.',
  })
  updatedAt?: string;

  @ApiProperty({
    type: String,
    description:
      'Timestamp de borrado lógico. NULL indica run activo. Los runs históricos se conservan: son la evidencia de la calibración del baremo a lo largo de sus versiones.',
  })
  deletedAt?: string;
}
