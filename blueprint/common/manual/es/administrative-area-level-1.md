---
route: /common/administrative-area-level-1
---

# Áreas administrativas de nivel 1

Las áreas de nivel 1 son la primera división de un país (comunidades, estados, regiones). Las usan las personas que administran los datos geográficos.

La lista y los formularios funcionan como en el resto de la aplicación: consulta [Listados](/manual/general.02-listados) y [Formularios](/manual/general.03-formularios).

Una instalación nueva trae un catálogo inicial de áreas de nivel 1 de los países.

## Crear un área administrativa de nivel 1

1. Pulsa **Nueva Área administrativa de nivel 1**.
2. Elige el **País** (obligatorio). Rellena **Código**, **Nombre** y **Slug** (obligatorios) y, si quieres, el resto de campos (tabla siguiente).
3. Pulsa **Crear**.

El área aparece en la lista.

| Campo | Qué es |
| --- | --- |
| **País** | País al que pertenece el área. Obligatorio. |
| **Código** | Código del área, por ejemplo `M`. Hasta 8 caracteres. |
| **ID externo** | Identificador en un sistema externo. Opcional, hasta 64 caracteres. |
| **Nombre** | Nombre del área, hasta 128 caracteres. |
| **Slug** | Versión del nombre sin espacios ni mayúsculas para direcciones web. Hasta 128 caracteres. |
| **Latitud**, **Longitud**, **Zoom**, **Tipo de mapa** | Punto central y vista del mapa del área. **Tipo de mapa** ofrece **Mapa**, **Satélite**, **Híbrido** y **Terreno**. Opcionales. |

Este nombre no se traduce: cada área tiene un único nombre.

Las áreas de nivel 2 cuelgan de estas: consulta [Áreas administrativas de nivel 2](/manual/common.administrative-area-level-2).
