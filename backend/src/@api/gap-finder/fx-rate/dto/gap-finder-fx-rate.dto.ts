/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/fx-rate.aurora.yaml
 */
import { ApiProperty } from '@nestjs/swagger';

export class GapFinderFxRateDto {
  @ApiProperty({
    type: String,
    description:
      'Identificador interno único de la tasa de cambio. UUID v4 generado automáticamente.',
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
      'Divisa de origen en formato ISO 4217 (p.ej. "EUR"), la divisa en la que la empresa reporta el ingreso que se va a convertir. Forma parte del índice único compuesto (baseCurrency, quoteCurrency, rateDate) declarado en el campo rateDate; no lleva índice propio porque el compuesto ya cubre las búsquedas por prefijo izquierdo.',
  })
  baseCurrency: string;

  @ApiProperty({
    type: String,
    description:
      'Divisa de comparación en formato ISO 4217 (p.ej. "USD", normalmente igual a COMPARISON_CURRENCY). La tasa expresa cuántas unidades de quoteCurrency equivalen a 1 unidad de baseCurrency.',
  })
  quoteCurrency: string;

  @ApiProperty({
    type: String,
    description:
      'Día hábil (según el calendario de publicación de FRED) al que corresponde la tasa. Junto con baseCurrency y quoteCurrency forma la clave natural que hace la persistencia idempotente (D6 del design) y sirve el lookup point-in-time: la tasa aplicable a una fecha d es la fila con rateDate ≤ d MÁS RECIENTE para el par pedido, nunca una fecha posterior a d. Fines de semana y festivos degradan hacia atrás porque FRED no publica esos días.',
  })
  rateDate: string;

  @ApiProperty({
    type: Number,
    description:
      'Tipo de cambio baseCurrency → quoteCurrency vigente en rateDate. 8 decimales porque un par de divisas es un factor de conversión, no una cifra monetaria, y exige más precisión que un decimal[X,2] de importes.',
  })
  rate: number;

  @ApiProperty({
    type: String,
    description:
      'Identificador del adaptador o proveedor que ingirió esta tasa (p.ej. "fred"). Referencia informativa a gap-finder/source-registry.code; deliberadamente NO es FK, mismo criterio que annual-financial.source: la fila debe sobrevivir aunque la fuente se dé de baja del registro.',
  })
  source?: string;

  @ApiProperty({
    type: String,
    description:
      'Timestamp en que esta fila fue escrita por el proceso de ingesta. Obligatorio: toda tasa persistida debe declarar cuándo se resolvió, para poder auditar su frescura frente a la fecha de publicación de FRED (rateDate).',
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
      'Timestamp de la última modificación del registro (p.ej. al refrescar rate/ingestedAt en un re-ingest idempotente del mismo par y día).',
  })
  updatedAt?: string;

  @ApiProperty({
    type: String,
    description:
      'Timestamp de borrado lógico. NULL indica fila activa en el store de tipos de cambio.',
  })
  deletedAt?: string;
}
