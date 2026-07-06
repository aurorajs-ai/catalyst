/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/special-situation.aurora.yaml
 */
import { GapFinderCompanyDto } from '@api/gap-finder/company';
import { GapFinderSpecialSituationTypeEnum } from '@api/graphql';
import { ApiProperty } from '@nestjs/swagger';

export class GapFinderSpecialSituationDto {
  @ApiProperty({
    type: String,
    description:
      'Identificador interno único de la situación especial. UUID v4 generado automáticamente.',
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
      'FK a la empresa afectada por el evento corporativo. Indexado para listar las situaciones de una empresa. Sin navegación inversa en company (D5).',
    example: '34bb5859-977a-571c-a589-77e1bbfe8d7b',
  })
  companyId: string;

  @ApiProperty({
    type: () => GapFinderCompanyDto,
    description: 'GapFinderCompany [input here api field description]',
  })
  company?: GapFinderCompanyDto;

  @ApiProperty({
    enum: GapFinderSpecialSituationTypeEnum,
    description:
      "Tipo de evento corporativo. SPINOFF: segregación de una filial que sale a cotizar por separado. DIVESTITURE: venta de una división o activo material. RESTRUCTURING: reestructuración operativa o financiera. ACTIVIST_13D: presentación de un formulario 13D ante la SEC (inversor activista supera el 5% con intención de influir). Valores UPPERCASE por convención (D3); los literales lowercase del PRD ('spinoff' | 'divestiture' | 'restructuring' | 'activist_13d') son contrato del webhook n8n y se mapean en esa frontera (Fase 5).",
  })
  type: GapFinderSpecialSituationTypeEnum;

  @ApiProperty({
    type: String,
    description:
      'Fecha en que el sistema (o el usuario, en Fase 1) detectó la situación. Marca el inicio de la ventana de análisis disponible antes del evento; también mide la latencia del futuro detector automático.',
  })
  detectedDate: string;

  @ApiProperty({
    type: String,
    description:
      'Fecha efectiva (real o prevista) del evento corporativo — p.ej. el día en que el spin-off empieza a cotizar. NULL si aún no se conoce (habitual en detecciones tempranas: se sabe QUE ocurrirá antes de saber CUÁNDO).',
  })
  eventDate?: string;

  @ApiProperty({
    type: String,
    description:
      'URL de la fuente que reveló la situación (filing SEC, nota de prensa, artículo). Longitud 2046 por el estándar de URLs del proyecto. NULL si la captura fue manual sin enlace.',
  })
  sourceUrl?: string;

  @ApiProperty({
    type: String,
    description:
      'Resumen libre de la situación: qué se segrega, quién es el activista, qué se reestructura. Contexto para decidir si merece estudio. NULL si no se ha redactado.',
  })
  summary?: string;

  @ApiProperty({
    type: String,
    description:
      'Estado de seguimiento de la situación (p.ej. "detected", "under-review", "studied", "expired"). Deliberadamente varchar y no enum: el PRD no cierra su dominio de valores — se convertirá en enum cuando la fase del detector automático defina el ciclo de vida definitivo (mismo criterio que ai-task-config.task en las Open Questions del design). NULL si no se gestiona el seguimiento.',
  })
  status?: string;

  @ApiProperty({
    type: String,
    description:
      'Timestamp de creación del registro. Gestionado automáticamente por la auditoría del módulo.',
  })
  createdAt?: string;

  @ApiProperty({
    type: String,
    description:
      'Timestamp de la última modificación (p.ej. al conocerse eventDate o avanzar el status de seguimiento).',
  })
  updatedAt?: string;

  @ApiProperty({
    type: String,
    description:
      'Timestamp de borrado lógico. NULL indica situación activa. Las situaciones pasadas se conservan: son parte del histórico que explica por qué se estudió una empresa.',
  })
  deletedAt?: string;
}
