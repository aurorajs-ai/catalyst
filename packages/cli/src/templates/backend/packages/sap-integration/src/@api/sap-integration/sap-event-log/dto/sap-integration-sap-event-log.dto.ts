/**
 * @aurora-catalyst-generated
 * @source blueprint/sap-integration/sap-event-log.module.yaml
 */
import { SapIntegrationSapEventLogStatusEnum } from '@api/graphql.js';
import { ApiProperty } from '@nestjs/swagger';

export class SapIntegrationSapEventLogDto {
  @ApiProperty({
    type: String,
    description:
      'Identificador interno único del registro de log. UUID v4 generado automáticamente. Clave primaria interna del log; no es el id del evento SAP (ese es eventId).',
  })
  id: string;

  @ApiProperty({
    type: Number,
    description:
      'Identificador secuencial autoincremental. Uso interno para ordenación cronológica y referencias legibles. No se expone en APIs externas.',
  })
  rowId: number;

  @ApiProperty({
    type: String,
    description:
      'Identificador del evento CloudEvents (campo "id" del envelope). Declarado UNIQUE para garantizar la idempotencia ante entregas repetidas de SAP Event Mesh (at-least-once). Un intento de inserción con un eventId ya existente lanza una violación de constraint que el handler captura para descartar el duplicado sin error (D3).',
  })
  eventId: string;

  @ApiProperty({
    type: String,
    description:
      'Tipo del evento CloudEvents (campo "type"). Ejemplo: "sap.s4.beh.businesspartner.v1.BusinessPartner.Changed.v1". Usado por el worker para resolver el projector correspondiente mediante el KeyedHandlerRegistry (D5).',
  })
  type: string;

  @ApiProperty({
    type: String,
    description:
      'Timestamp del evento según el envelope CloudEvents (campo "time"). Usado para last-write-wins cuando varios eventos del mismo objeto llegan fuera de orden (D3). Representa el instante en que SAP S/4 generó el evento.',
  })
  time: string;

  @ApiProperty({
    type: String,
    description:
      'URI de origen del evento CloudEvents (campo "source"). Identifica el sistema SAP que emitió el evento, por ejemplo el tenant S/4 o la instancia de SAP Event Mesh. Usado para trazabilidad y diagnóstico.',
  })
  source: string;

  @ApiProperty({
    type: Object,
    description:
      'Cuerpo completo del envelope CloudEvents tal y como se recibió de SAP Event Mesh. Los eventos de SAP S/4 son notification-only: el "data" contiene solo la clave del objeto (no el objeto completo). Se almacena para diagnóstico y replay. NULL indica que el payload no se preservó o era vacío.',
  })
  payload?: any;

  @ApiProperty({
    enum: SapIntegrationSapEventLogStatusEnum,
    description:
      'Estado del ciclo de vida del evento en la tubería de integración. RECEIVED: almacenado en el log, pendiente de procesar por el worker. PROCESSED: el projector completó la proyección a la réplica local con éxito. DEAD_LETTERED: BullMQ agotó los reintentos; requiere intervención manual o replay.',
  })
  status: SapIntegrationSapEventLogStatusEnum;

  @ApiProperty({
    type: Number,
    description:
      'Número de intentos de procesamiento realizados por el worker BullMQ. Se incrementa en cada reintento. Cuando alcanza el máximo configurado, el evento pasa a DEAD_LETTERED.',
  })
  attempts: number;

  @ApiProperty({
    type: String,
    description:
      'Timestamp del último intento de procesamiento. NULL indica que aún no se ha intentado procesar. Usado para calcular el lag de procesamiento y para diagnóstico de eventos atascados.',
  })
  lastAttemptAt?: string;

  @ApiProperty({
    type: String,
    description:
      'Etiqueta de texto opcional que identifica el sistema SAP que originó el evento. No es una FK: es un valor de monitorización tomado de la variable de entorno SAP_CONNECTION_ID en el momento de recibir el evento. NULL si la variable no estaba configurada. Permite agrupar eventos por sistema SAP en el dashboard sin depender de un agregado SapConnection en base de datos.',
  })
  connectionId?: string;

  @ApiProperty({
    type: String,
    description:
      'Timestamp de creación del registro en el log. Equivale al momento de recepción del evento desde SAP Event Mesh.',
  })
  createdAt?: string;

  @ApiProperty({
    type: String,
    description:
      'Timestamp de la última modificación del registro. Se actualiza cuando cambia el status o el contador de intentos.',
  })
  updatedAt?: string;

  @ApiProperty({
    type: String,
    description:
      'Timestamp de borrado lógico. En un log de eventos append-only rara vez se usa, pero se incluye para consistencia con la arquitectura Aurora y para permitir la retención controlada de registros antiguos.',
  })
  deletedAt?: string;
}
