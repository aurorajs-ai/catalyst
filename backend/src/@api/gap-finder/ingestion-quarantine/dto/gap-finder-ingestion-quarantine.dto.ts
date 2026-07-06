/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/ingestion-quarantine.aurora.yaml
 */
import { ApiProperty } from '@nestjs/swagger';

export class GapFinderIngestionQuarantineDto {
  @ApiProperty({
    type: String,
    description:
      'Identificador interno único del registro de cuarentena. UUID v4 generado automáticamente.',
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
      'Código de la fuente cuya ingesta produjo el rechazo (referencia informativa a source-registry.code, no FK: la cuarentena debe registrar el rechazo aunque la fuente se dé de baja después). Indexada: la agregación por fuente es la que revela errores sistemáticos de un proveedor concreto.',
  })
  source: string;

  @ApiProperty({
    type: Object,
    description:
      'El dato rechazado ÍNTEGRO, tal y como llegó de la fuente antes de la validación. Obligatorio: sin el payload original no hay diagnóstico posible ni re-ingesta tras corregir — la cuarentena existe precisamente para no perder el dato problemático.',
  })
  payload: any;

  @ApiProperty({
    type: String,
    description:
      'Identificador o descripción de la regla de validación que rechazó el dato (p.ej. "revenue must be >= 0", "fiscalYear out of range"). Obligatoria: el revisor necesita saber POR QUÉ se rechazó sin re-ejecutar la validación, y la agregación por regla revela qué validaciones saltan más.',
  })
  ruleViolated: string;

  @ApiProperty({
    type: Boolean,
    description:
      'Marca de resolución del registro. false: pendiente de revisión humana — el estado con el que nace toda cuarentena y el filtro de la bandeja (por eso está indexado). true: diagnosticado y cerrado (dato corregido y re-ingerido, o descarte confirmado como correcto). No se borra al resolver: el histórico de cuarentenas es la evidencia de la calidad de cada fuente.',
  })
  isResolved: boolean;

  @ApiProperty({
    type: String,
    description:
      'Timestamp de entrada en cuarentena (momento del rechazo en la ingesta). Gestionado automáticamente por la auditoría del módulo.',
  })
  createdAt?: string;

  @ApiProperty({
    type: String,
    description:
      'Timestamp de última modificación — en la práctica, el marcado de isResolved al cerrar la revisión.',
  })
  updatedAt?: string;

  @ApiProperty({
    type: String,
    description:
      'Timestamp de borrado lógico. NULL indica registro activo. Preferir isResolved true al borrado; la limpieza física se reserva a políticas de retención.',
  })
  deletedAt?: string;
}
