/**
 * @aurora-catalyst-generated
 * @source blueprint/sap-integration/sap-sync-state.module.yaml
 */
import { ApiProperty } from '@nestjs/swagger';

export class SapIntegrationSapSyncStateDto {
  @ApiProperty({
    type: String,
    description:
      'Identificador único del estado de sincronización. UUID v4 generado automáticamente. Clave primaria del registro.',
  })
  id: string;

  @ApiProperty({
    type: Number,
    description:
      'Identificador secuencial autoincremental. Uso interno. No expuesto en APIs externas.',
  })
  rowId: number;

  @ApiProperty({
    type: String,
    description:
      'Etiqueta de texto opcional que identifica el sistema SAP al que pertenece este estado de sincronización. No es una FK: es el valor de SAP_CONNECTION_ID tomado del entorno en el momento en que el worker actualiza el estado. NULL si la variable no estaba configurada. Junto con entityType forma la clave conceptual (connectionId, entityType); el UNIQUE compuesto se añadirá como migración manual cuando el schema YAML soporte índices compuestos.',
  })
  connectionId?: string;

  @ApiProperty({
    type: String,
    description:
      'Tipo de entidad SAP que se está sincronizando. Ejemplo: "BusinessPartner", "SalesOrder". Junto con connectionId forma la clave conceptual que identifica de forma única el canal de sincronización. Nota: el UNIQUE compuesto (connectionId, entityType) debe añadirse como migración manual hasta que el schema YAML soporte índices compuestos.',
  })
  entityType: string;

  @ApiProperty({
    type: String,
    description:
      'Timestamp de la última sincronización completada con éxito para este canal. NULL indica que nunca se ha completado una sincronización. Usado para calcular el lag (now - lastSyncAt) en el dashboard de monitorización.',
  })
  lastSyncAt?: string;

  @ApiProperty({
    type: Number,
    description:
      'Contador acumulado de eventos procesados con éxito para este canal desde el inicio o desde el último reset. Se incrementa en cada proyección exitosa del worker.',
  })
  processedCount: number;

  @ApiProperty({
    type: Number,
    description:
      'Contador acumulado de eventos que han terminado en dead-letter para este canal. Se incrementa cuando BullMQ agota los reintentos de un job. Usado como indicador de salud del canal de sincronización.',
  })
  failedCount: number;

  @ApiProperty({
    type: String,
    description: 'Timestamp de creación del registro de estado. Generado automáticamente.',
  })
  createdAt?: string;

  @ApiProperty({
    type: String,
    description:
      'Timestamp de la última modificación. Se actualiza cada vez que el worker actualiza los contadores o el lastSyncAt.',
  })
  updatedAt?: string;

  @ApiProperty({
    type: String,
    description:
      'Timestamp de borrado lógico. NULL indica registro activo. Permite retirar un canal de sincronización sin perder el historial de contadores.',
  })
  deletedAt?: string;
}
