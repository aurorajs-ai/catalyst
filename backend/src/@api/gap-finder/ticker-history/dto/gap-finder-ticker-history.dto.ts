/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/ticker-history.aurora.yaml
 */
import { GapFinderCompanyDto } from '@api/gap-finder/company';
import { ApiProperty } from '@nestjs/swagger';

export class GapFinderTickerHistoryDto {
  @ApiProperty({
    type: String,
    description:
      'Identificador interno único de la fila de historial. UUID v4 generado automáticamente.',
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
      'FK a la empresa cuyo ticker cambió. Cada fila cuelga de exactamente una empresa (D5); company ya existe en el momento de generar este módulo (orden de dependencia del lote), por lo que se mantiene la restricción de integridad referencial real (avoidConstraint: false).',
    example: '34bb5859-977a-571c-a589-77e1bbfe8d7b',
  })
  companyId: string;

  @ApiProperty({
    type: () => GapFinderCompanyDto,
    description: 'GapFinderCompany [input here api field description]',
  })
  company?: GapFinderCompanyDto;

  @ApiProperty({
    type: String,
    description:
      'Símbolo bursátil que tuvo la empresa durante el periodo [validFrom, validTo). No es único a nivel de tabla: distintas empresas pueden haber usado el mismo símbolo en épocas distintas (reciclado de tickers tras un delisting).',
  })
  ticker: string;

  @ApiProperty({
    type: String,
    description:
      'Fecha desde la que este ticker estuvo (o está) vigente para la empresa. Obligatoria: toda fila de historial representa un periodo con inicio conocido.',
  })
  validFrom: string;

  @ApiProperty({
    type: String,
    description:
      'Fecha hasta la que este ticker estuvo vigente. NULL indica que el ticker sigue vigente (fila abierta, coincide normalmente con el valor actual de company.ticker). Se rellena en el momento en que se registra el siguiente cambio.',
  })
  validTo?: string;

  @ApiProperty({
    type: String,
    description:
      'Timestamp de creación del registro de historial. Gestionado automáticamente por la auditoría del módulo.',
  })
  createdAt?: string;

  @ApiProperty({
    type: String,
    description: 'Timestamp de la última modificación del registro (p.ej. al cerrar validTo).',
  })
  updatedAt?: string;

  @ApiProperty({
    type: String,
    description:
      'Timestamp de borrado lógico. NULL indica registro activo. Se conserva por defecto: es historial, no debería borrarse salvo corrección de un error de captura.',
  })
  deletedAt?: string;
}
