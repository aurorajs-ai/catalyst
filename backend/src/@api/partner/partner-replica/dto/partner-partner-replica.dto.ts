/**
 * @aurora-catalyst-generated
 * @source cliter/partner/partner-replica.aurora.yaml
 */
import { ApiProperty } from '@nestjs/swagger';

export class PartnerPartnerReplicaDto {
  @ApiProperty({
    type: String,
    description:
      'Identificador interno UUID de la réplica. Generado automáticamente en elupsert inicial. Clave primaria Aurora; no es la clave SAP (esa es el campobusinessPartner).',
  })
  id: string;

  @ApiProperty({
    type: Number,
    description:
      'Identificador secuencial autoincremental. Uso interno para ordenación yreferencias legibles. No expuesto en APIs externas.',
  })
  rowId: number;

  @ApiProperty({
    type: String,
    description:
      'Clave primaria del BusinessPartner en SAP S/4HANA (campo BusinessPartnerdel entitySet A_BusinessPartner, API_BUSINESS_PARTNER). Máximo 10caracteres (longitud estándar del número de BP en SAP). Declarado UNIQUEpara garantizar que cada BusinessPartner SAP tiene exactamente una fila enla réplica, habilitando el upsert idempotente en cada proyecciónCreated/Changed.',
  })
  businessPartner: string;

  @ApiProperty({
    type: String,
    description:
      'Nombre completo del BusinessPartner. Mapeado desde BusinessPartnerFullNameen la respuesta OData de A_BusinessPartner. Nullable porque SAP puededevolver el campo vacío en registros incompletos. Usado para mostrar elpartner en listas y búsquedas dentro de Aurora.',
  })
  name?: string;

  @ApiProperty({
    type: Boolean,
    description:
      'Indica si el BusinessPartner está activo en SAP. Se deriva de los flagsSAP: active = !BusinessPartnerIsBlocked && !IsMarkedForArchiving (D9).Los partners bloqueados o marcados para archivo en SAP se proyectan comoinactive=false. También se establece a false cuando el projector recibeun evento Deleted (política marcar-inactivo en lugar de borrar).',
  })
  active: boolean;

  @ApiProperty({
    type: String,
    description:
      'Ciudad principal del BusinessPartner. Mapeado desde el expandto_BusinessPartnerAddress (campo CityName del tipoA_BusinessPartnerAddressType). Nullable porque la dirección puede no estarregistrada en SAP o el expand puede devolver una colección vacía.',
  })
  addressCity?: string;

  @ApiProperty({
    type: String,
    description:
      'Código de país ISO 3166-1 alpha-2 o alpha-3 del BusinessPartner. Mapeadodesde to_BusinessPartnerAddress (campo Country). Máximo 3 caracteres(SAP usa alpha-3 internamente). Nullable por las mismas razones queaddressCity.',
  })
  addressCountry?: string;

  @ApiProperty({
    type: String,
    description:
      'Timestamp de la última proyección exitosa desde SAP para esta réplica.Actualizado por BusinessPartnerProjector.project() en cada upsert. NULLindica que el registro fue creado manualmente o la sincronización nuncacompletó. Usado para detectar réplicas desactualizadas y calcular el lagde sincronización por registro.',
  })
  syncedAt?: string;

  @ApiProperty({
    type: String,
    description:
      'Timestamp de creación del registro de réplica. Corresponde al primerevento Created o Changed procesado para este BusinessPartner.',
  })
  createdAt?: string;

  @ApiProperty({
    type: String,
    description:
      'Timestamp de la última modificación del registro. Actualizado en cadaproyección de evento Changed.',
  })
  updatedAt?: string;

  @ApiProperty({
    type: String,
    description:
      'Timestamp de borrado lógico. En la réplica de BusinessPartner, el borradofísico no se usa: los partners inactivos se marcan con active=false.Este campo se reserva para retención controlada de datos.',
  })
  deletedAt?: string;
}
