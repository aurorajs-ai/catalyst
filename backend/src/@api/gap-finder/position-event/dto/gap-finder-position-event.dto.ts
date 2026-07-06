/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/position-event.aurora.yaml
 */
import { GapFinderPositionDto } from '@api/gap-finder/position';
import { GapFinderPositionEventKindEnum } from '@api/graphql';
import { ApiProperty } from '@nestjs/swagger';

export class GapFinderPositionEventDto {
  @ApiProperty({
    type: String,
    description: 'Identificador interno único del evento. UUID v4 generado automáticamente.',
  })
  id: string;

  @ApiProperty({
    type: Number,
    description:
      'Identificador secuencial autoincremental. En una serie de eventos da además el orden total de registro cuando dos eventos comparten eventDate.',
  })
  rowId: number;

  @ApiProperty({
    type: String,
    description:
      'FK a la posición a la que pertenece el evento. Indexada: la reconstrucción de una posición lee todos sus eventos en orden cronológico. Expuesta en el detalle de position vía la navegación inversa positionEvents (D5).',
    example: '40a45e96-eb22-5fcc-ae0d-24ca91aae9db',
  })
  positionId: string;

  @ApiProperty({
    type: () => GapFinderPositionDto,
    description: 'GapFinderPosition [input here api field description]',
  })
  position?: GapFinderPositionDto;

  @ApiProperty({
    enum: GapFinderPositionEventKindEnum,
    description:
      "Tipo de operación. ENTRY: apertura de la posición (primera compra). ADD: ampliación de una posición existente. TRIM: reducción parcial. EXIT: cierre total. v1 usa solo ENTRY y EXIT; ADD y TRIM están listos para operaciones parciales futuras sin migración (ADR-011). Valores UPPERCASE (D3); los literales lowercase del PRD ('entry' | 'add' | 'trim' | 'exit') son contrato del webhook n8n y se mapean en esa frontera (Fase 5).",
  })
  kind: GapFinderPositionEventKindEnum;

  @ApiProperty({
    type: String,
    description:
      'Fecha de ejecución de la operación. Obligatoria: el período de la posición (y por tanto el alfa dual del cierre) se deriva de las fechas de sus eventos ENTRY y EXIT.',
  })
  eventDate: string;

  @ApiProperty({
    type: Number,
    description:
      'Precio por acción al que se ejecutó la operación. Obligatorio: sin precio no hay P/L reconstruible. Familia precios (D4): decimal[12,4] cubre penny stocks con 4 decimales.',
  })
  price: number;

  @ApiProperty({
    type: Number,
    description:
      'Número de acciones de la operación. Decimal con 4 decimales (no int) a propósito: los brokers modernos permiten acciones fraccionables, y un TRIM parcial puede dejar restos fraccionarios. Obligatorio: junto a price permite reconstruir el capital invertido y el P/L de la posición evento a evento.',
  })
  quantity: number;

  @ApiProperty({
    type: String,
    description:
      'Timestamp de registro del evento en el sistema (distinto de eventDate: se puede registrar hoy una operación de ayer). Gestionado automáticamente por la auditoría del módulo.',
  })
  createdAt?: string;

  @ApiProperty({
    type: String,
    description:
      'Timestamp de última modificación. En una serie append-only no debería cambiar tras la creación; se mantiene por consistencia con la arquitectura Aurora.',
  })
  updatedAt?: string;

  @ApiProperty({
    type: String,
    description:
      'Timestamp de borrado lógico. NULL indica evento activo. El borrado se reserva a la corrección administrativa de un evento mal registrado (borrar y re-registrar), no al flujo normal (D6).',
  })
  deletedAt?: string;
}
