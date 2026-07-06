/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/ai-price.aurora.yaml
 */
import { ApiProperty } from '@nestjs/swagger';

export class GapFinderAiPriceDto {
  @ApiProperty({
    type: String,
    description:
      'Identificador interno único de la fila de tarifa. UUID v4 generado automáticamente.',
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
      'Proveedor LLM al que aplica la tarifa (p.ej. "anthropic"). Forma parte del índice único compuesto (provider, model, validFrom) declarado en validFrom. Casa con ai-usage.provider en el cálculo de costes.',
  })
  provider: string;

  @ApiProperty({
    type: String,
    description:
      'Modelo concreto al que aplica la tarifa (p.ej. "claude-sonnet-4-5"). Los precios difieren por modelo dentro del mismo proveedor. Segunda componente del índice único compuesto.',
  })
  model: string;

  @ApiProperty({
    type: Number,
    description:
      'Precio en dólares por millón de tokens de entrada. Decimal[12,4]: los precios por Mtok son importes pequeños con fracciones (p.ej. 3.0000 USD/Mtok). NULL si el proveedor no tarifica la entrada por separado o el dato no se cargó.',
  })
  inputPerMtok?: number;

  @ApiProperty({
    type: Number,
    description:
      'Precio en dólares por millón de tokens de salida. Habitualmente varias veces el precio de entrada. NULL si no aplica o no se cargó.',
  })
  outputPerMtok?: number;

  @ApiProperty({
    type: Number,
    description:
      'Precio en dólares por millón de tokens servidos desde prompt cache (con descuento sobre inputPerMtok). NULL si el proveedor/modelo no soporta cache o no publica esta tarifa.',
  })
  cachedPerMtok?: number;

  @ApiProperty({
    type: String,
    description:
      'Fecha desde la que esta tarifa está vigente — la clave del versionado: una nueva fila con validFrom posterior sustituye FUNCIONALMENTE a la anterior sin borrarla, y las llamadas históricas siguen resolviendo su tarifa por fecha. Junto con provider y model forma el índice único compuesto (mejora sobre el DDL del PRD, ver descripción del módulo). OJO: la columna es timestamptz bajo el capó (el CLI mapea date→timestamptz): la unicidad "por fecha de vigencia" exige que el escritor normalice el valor a un instante canónico (medianoche UTC); dos horas distintas del mismo día serían tarifas distintas para la BD. Briefing CLI pendiente para emitir pg date nativo.',
  })
  validFrom: string;

  @ApiProperty({
    type: String,
    description:
      'Timestamp de creación de la fila de tarifa. Gestionado automáticamente por la auditoría del módulo.',
  })
  createdAt?: string;

  @ApiProperty({
    type: String,
    description:
      'Timestamp de última modificación (corrección de una tarifa mal cargada antes de que se use).',
  })
  updatedAt?: string;

  @ApiProperty({
    type: String,
    description:
      'Timestamp de borrado lógico. NULL indica tarifa activa en el histórico. Las tarifas antiguas no se borran: son necesarias para recomputar costes pasados.',
  })
  deletedAt?: string;
}
