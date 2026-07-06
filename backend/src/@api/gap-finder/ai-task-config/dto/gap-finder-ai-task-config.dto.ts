/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/ai-task-config.aurora.yaml
 */
import { ApiProperty } from '@nestjs/swagger';

export class GapFinderAiTaskConfigDto {
  @ApiProperty({
    type: String,
    description:
      'Identificador interno único de la configuración. UUID v4 generado automáticamente (el PRD usa task como PK natural; en Aurora el id uuid es obligatorio y task pasa a campo unique).',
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
      'Nombre único de la tarea de IA (p.ej. "narrative", "peer-curation", "sector-thesis"). Es la clave natural del mapa: el código resuelve proveedor y modelo buscando por este nombre. Único a nivel de base de datos — dos configs para la misma tarea serían ambiguas. Varchar deliberado, no enum (Open Question del design): el catálogo queda abierto hasta Fase 4 y crecerá por fases; se re-evaluará convertirlo en enum cuando el dominio se cierre.',
  })
  task: string;

  @ApiProperty({
    type: String,
    description:
      'Proveedor LLM asignado a la tarea (p.ej. "anthropic"). Obligatorio: una tarea sin proveedor no es resoluble. Editable en runtime — cambiarlo redirige la tarea sin tocar código (FR-27).',
  })
  provider: string;

  @ApiProperty({
    type: String,
    description:
      'Modelo concreto asignado a la tarea (p.ej. "claude-sonnet-4-5"). Obligatorio. La elección por tarea permite optimizar coste: tareas mecánicas en modelos baratos, narrativa en modelos capaces.',
  })
  model: string;

  @ApiProperty({
    type: Object,
    description:
      'Parámetros de invocación específicos de la tarea (temperature, max_tokens, flags de json mode o web search...). JSON libre: el espacio de parámetros depende del proveedor y lo definirá el puerto LlmProvider en Fase 4. NULL si la tarea usa los defaults del adaptador.',
  })
  params?: any;

  @ApiProperty({
    type: Object,
    description:
      'Configuración alternativa {provider, model, params?} cuando el principal falla o no soporta una capacidad requerida por la tarea (p.ej. webSearch sin soporte → degradación al fallback o a un adaptador de búsqueda propio, PRD §4.6). NULL si la tarea no tiene fallback definido (fallar es aceptable para tareas no críticas, que además respetan el hard cap de presupuesto).',
  })
  fallback?: any;

  @ApiProperty({
    type: String,
    description:
      'Timestamp de alta de la configuración. Gestionado automáticamente por la auditoría del módulo.',
  })
  createdAt?: string;

  @ApiProperty({
    type: String,
    description:
      'Timestamp de última modificación — el rastro de auditoría de los cambios de proveedor/modelo en runtime (quién redirigió qué tarea y cuándo).',
  })
  updatedAt?: string;

  @ApiProperty({
    type: String,
    description:
      'Timestamp de borrado lógico. NULL indica configuración activa. Borrar una config deja su tarea sin resolver: preferir siempre editarla.',
  })
  deletedAt?: string;
}
