---
route: /common/administrative-area-level-2
---

# Áreas administrativas de nivel 2

Las áreas de nivel 2 son la segunda división de un país (provincias, condados). Cada una cuelga de un área de nivel 1.

La lista y los formularios funcionan como en el resto de la aplicación: consulta [Listados](/manual/general.02-listados) y [Formularios](/manual/general.03-formularios).

## Crear un área administrativa de nivel 2

Comprueba que existe el [área de nivel 1](/manual/common.administrative-area-level-1) a la que pertenece.

1. Pulsa **Nueva Área administrativa de nivel 2**.
2. Elige el **País** y el **Área administrativa de nivel 1** (obligatorios). Elige un área de nivel 1 del mismo país. Rellena **Código**, **Nombre** y **Slug** (obligatorios) y, si quieres, el resto de campos (tabla siguiente).
3. Pulsa **Crear**.

El área aparece en la lista.

| Campo | Qué es |
| --- | --- |
| **País** | País al que pertenece el área. Obligatorio. |
| **Área administrativa de nivel 1** | Área de nivel 1 de la que cuelga. Obligatoria. |
| **Código** | Código del área, por ejemplo `M`. Hasta 8 caracteres. |
| **ID externo** | Identificador en un sistema externo. Opcional, hasta 64 caracteres. |
| **Nombre** | Nombre del área, hasta 128 caracteres. |
| **Slug** | Versión del nombre sin espacios ni mayúsculas para direcciones web. Hasta 128 caracteres. |
| **Latitud**, **Longitud**, **Zoom**, **Tipo de mapa** | Punto central y vista del mapa del área. **Tipo de mapa** ofrece **Mapa**, **Satélite**, **Híbrido** y **Terreno**. Opcionales. |

Este nombre no se traduce: cada área tiene un único nombre.

Las áreas de nivel 3 cuelgan de estas: consulta [Áreas administrativas de nivel 3](/manual/common.administrative-area-level-3).
