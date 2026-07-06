/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/ai-usage.aurora.yaml
 */
import { GapFinderStudyRunDto } from '@api/gap-finder/study-run';
import { ApiProperty } from '@nestjs/swagger';

export class GapFinderAiUsageDto {
  @ApiProperty({
    type: String,
    description:
      'Identificador interno único del apunte de consumo. UUID v4 generado automáticamente.',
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
      'Timestamp de la llamada al proveedor LLM. Obligatorio: es el eje temporal de la agregación mensual de gasto y determina qué fila del tarifario versionado (ai-price.validFrom) aplica al cálculo del coste.',
  })
  calledAt: string;

  @ApiProperty({
    type: String,
    description:
      'Proveedor LLM llamado (p.ej. "anthropic", "openai"). Obligatorio: primera dimensión de la agregación de gasto y clave (junto a model) contra el tarifario ai-price.',
  })
  provider: string;

  @ApiProperty({
    type: String,
    description:
      'Modelo concreto usado en la llamada (p.ej. "claude-sonnet-4-5"). Obligatorio: los precios varían por modelo dentro del mismo proveedor, y la config de tareas (ai-task-config) puede cambiar el modelo de una tarea con el tiempo — este campo conserva cuál se usó realmente.',
  })
  model: string;

  @ApiProperty({
    type: String,
    description:
      'Tarea de IA que originó la llamada (p.ej. "narrative", "peer-curation", "sector-thesis"). Referencia informativa a ai-task-config.task (no FK: el apunte contable debe sobrevivir aunque la tarea se renombre o borre del catálogo). Indexada: es el eje principal de la vista de gasto mensual de FR-28 — ¿qué tarea se está comiendo el presupuesto?',
  })
  task: string;

  @ApiProperty({
    type: Number,
    description:
      'Tokens de entrada consumidos por la llamada. NULL si el proveedor no los reportó (llamada fallida o API sin métricas). Base del cálculo de coste junto al tarifario.',
  })
  inputTokens?: number;

  @ApiProperty({
    type: Number,
    description:
      'Tokens de salida generados por la llamada. NULL si el proveedor no los reportó. Los tokens de salida suelen costar varias veces más que los de entrada — de ahí la separación.',
  })
  outputTokens?: number;

  @ApiProperty({
    type: Number,
    description:
      'Tokens servidos desde prompt cache, tarificados con descuento (ai-price.cachedPerMtok). NULL si el proveedor no soporta cache o no los reportó. Medir el ahorro real del cacheo es parte de la optimización de coste de FR-28.',
  })
  cachedTokens?: number;

  @ApiProperty({
    type: Number,
    description:
      'Coste de la llamada en dólares, calculado por el middleware con el tarifario vigente. Decimal[12,6] — desviación deliberada de las familias D4: el coste de una llamada individual es del orden de fracciones de céntimo (p.ej. 0.000450 USD) y con 2 decimales casi todos los apuntes serían 0.00, haciendo inútil la agregación; 6 decimales preservan el detalle por llamada sin perder capacidad para agregados grandes. NULL si el coste no pudo calcularse (sin tarifa vigente para el par provider/model).',
  })
  costUsd?: number;

  @ApiProperty({
    type: String,
    description:
      'FK opcional a la ejecución de estudio que originó la llamada. NULLABLE a propósito: no todo consumo de IA ocurre dentro de un estudio — los crons de sentimiento, la curación periódica de peers o el triaje de ideas llaman al LLM sin study-run asociado. Cuando existe, permite atribuir el coste total de un estudio concreto (apéndice de datos del informe). Sin navegación inversa en study-run (D5).',
    example: 'eac288da-6d1c-521d-8ebc-db56d4cd08d5',
  })
  studyRunId?: string;

  @ApiProperty({
    type: () => GapFinderStudyRunDto,
    description: 'GapFinderStudyRun [input here api field description]',
  })
  studyRun?: GapFinderStudyRunDto;

  @ApiProperty({
    type: String,
    description:
      'Versión del prompt usado en la llamada (los prompts viven versionados en contracts/prompts/, PRD §4.6). Permite correlacionar cambios de prompt con cambios de coste o de calidad de salida, y reproduce el contexto exacto de una llamada pasada. NULL si la llamada no usó un prompt versionado.',
  })
  promptVersion?: string;

  @ApiProperty({
    type: String,
    description:
      'Timestamp de creación del apunte. Gestionado automáticamente por la auditoría del módulo; en la práctica coincide con calledAt.',
  })
  createdAt?: string;

  @ApiProperty({
    type: String,
    description:
      'Timestamp de última modificación. En un log contable append-only no debería cambiar tras la creación; se mantiene por consistencia con la arquitectura Aurora.',
  })
  updatedAt?: string;

  @ApiProperty({
    type: String,
    description:
      'Timestamp de borrado lógico. NULL indica apunte activo. Un apunte contable no se borra en el flujo normal; solo retención administrativa (D6).',
  })
  deletedAt?: string;
}
