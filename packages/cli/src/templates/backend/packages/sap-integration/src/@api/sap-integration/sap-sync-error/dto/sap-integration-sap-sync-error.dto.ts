/**
 * @aurora-catalyst-generated
 * @source blueprint/sap-integration/sap-sync-error.module.yaml
 */
import {
  SapIntegrationSapSyncErrorSourceEnum,
  SapIntegrationSapSyncErrorStageEnum,
} from '@api/graphql.js';
import { ApiProperty } from '@nestjs/swagger';

export class SapIntegrationSapSyncErrorDto {
  @ApiProperty({
    type: String,
    description:
      'Identificador único del registro de error. UUID v4 generado automáticamente. Clave primaria del registro.',
  })
  id: string;

  @ApiProperty({
    type: Number,
    description:
      'Identificador secuencial autoincremental. Uso interno para ordenación cronológica. No expuesto en APIs externas.',
  })
  rowId: number;

  @ApiProperty({
    enum: SapIntegrationSapSyncErrorSourceEnum,
    description:
      'Origen del error: canal de integración que produjo el fallo. EVENT_MESH indica que el error proviene de la ruta basada en CloudEvents (BullMQ worker). POLLING indica que proviene de la extracción periódica OData por delta (ruta pull, SapPullWorker). Es el eje de unificación D1: permite al dashboard filtrar errores por canal y responder a la pregunta "¿qué canal está degradado?".',
  })
  source: SapIntegrationSapSyncErrorSourceEnum;

  @ApiProperty({
    type: String,
    description:
      'Tipo de entidad SAP afectada por el error. Ejemplo: "BusinessPartner", "SalesOrder". Junto con source, forma los dos ejes de diagnóstico del dashboard (D2): permite identificar qué entidad presenta problemas de sincronización independientemente del canal.',
  })
  entityType: string;

  @ApiProperty({
    type: String,
    description:
      'Clave de negocio de la entidad SAP concreta que causó el error. Puede ser null para errores a nivel de escaneo o fetch (sin clave individual disponible, p. ej. fallos de red o de autenticación en el poller). Cuando source=EVENT_MESH contiene el identificador del objeto SAP extraído del evento CloudEvents.',
  })
  entityKey?: string;

  @ApiProperty({
    enum: SapIntegrationSapSyncErrorStageEnum,
    description:
      'Fase del pipeline de sincronización donde ocurrió el error. FETCH: el error se produjo al obtener el dato de SAP (TLS, autenticación, HTTP 4xx/429, red). PROJECT: el error se produjo al mapear o persistir el dato en Aurora (validación ACL, constraint de base de datos, lógica del projector). Este eje independiente de source permite al dashboard responder a la pregunta "¿SAP es inaccesible o es nuestro mapping el que está roto?" (D2).',
  })
  stage: SapIntegrationSapSyncErrorStageEnum;

  @ApiProperty({
    type: String,
    description:
      'Mensaje de error normalizado. Proviene del mensaje de la excepción capturada, normalizado por SapClient para no incluir credenciales ni tokens. Es el campo principal para el diagnóstico rápido desde el dashboard. El campo payload almacena el contexto completo para análisis en profundidad.',
  })
  errorMessage: string;

  @ApiProperty({
    type: Object,
    description:
      'Contexto completo del error para depuración: el registro OData o el envelope CloudEvents que causó el fallo. Nullable para errores de fetch donde no hay payload (p. ej. un fallo de red previo a la obtención del dato). Puede contener datos de negocio (PII potencial); no se expone en la vista de listado del dashboard, solo en el detalle. Sujeto a revisión de retención futura.',
  })
  payload?: any;

  @ApiProperty({
    type: String,
    description:
      'Enlace lógico (no FK) al campo eventId de SapEventLog cuando source=EVENT_MESH. Permite correlacionar el error con el evento CloudEvents original y su estado de ciclo de vida (DEAD_LETTERED). NULL cuando source=POLLING (la ruta pull no genera registros en SapEventLog).',
  })
  eventId?: string;

  @ApiProperty({
    type: String,
    description:
      'Etiqueta de texto opcional que identifica el sistema SAP que originó el error. No es una FK: es el valor de la variable de entorno SAP_CONNECTION_ID en el momento del fallo. NULL si la variable no estaba configurada. Semántica idéntica a la de SapEventLog y SapSyncState, permite agrupar errores por sistema SAP en el dashboard.',
  })
  connectionId?: string;

  @ApiProperty({
    type: String,
    description:
      'Timestamp del momento en que ocurrió el error. Establecido por SapSyncErrorService.record() como new Date().toISOString() en el instante de captura. Usado para ordenar los errores cronológicamente y calcular la distribución temporal de fallos en el dashboard.',
  })
  occurredAt: string;

  @ApiProperty({
    type: String,
    description: 'Timestamp de creación del registro. Generado automáticamente.',
  })
  createdAt?: string;

  @ApiProperty({
    type: String,
    description: 'Timestamp de la última modificación del registro. Generado automáticamente.',
  })
  updatedAt?: string;

  @ApiProperty({
    type: String,
    description: 'Timestamp de borrado lógico. NULL indica registro activo.',
  })
  deletedAt?: string;
}
