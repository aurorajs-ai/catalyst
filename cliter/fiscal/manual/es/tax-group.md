---
route: /fiscal/tax-group
---

# Grupos de impuesto

Un grupo de impuesto dice de qué familia es un impuesto: IVA, recargo de equivalencia, IGIC, retenciones, otros. Todo impuesto del catálogo pertenece a un grupo. Esta pantalla la usan las personas que administran el catálogo fiscal.

La lista y los formularios funcionan como en el resto de la aplicación: consulta [Listados](/manual/general.02-listados) y [Formularios](/manual/general.03-formularios).

## Crear un grupo de impuesto

Antes de crear un impuesto nuevo, comprueba que su grupo existe. Si no existe, créalo aquí.

1. Pulsa **Nuevo Grupo de impuesto**.
2. Escribe el **Código** del grupo (obligatorio, hasta 32 caracteres, único). Se recomienda en mayúsculas, por ejemplo `IVA` o `IGIC`.
3. Escribe el **Nombre** del grupo (obligatorio, hasta 128 caracteres), por ejemplo «IVA».
4. Deja **Activo** marcado si el grupo debe poder usarse ya.
5. Pulsa **Crear**.

El grupo aparece en la lista. Ahora puedes elegirlo al [crear un impuesto](/manual/fiscal.tax#fiscal.tax.anadir-un-impuesto-al-catalogo).

| Campo | Qué es |
| --- | --- |
| **Código** | Clave estable y única del grupo. |
| **Nombre** | Nombre que se muestra al elegir el grupo. |
| **Activo** | Indica si el grupo está disponible. Desactívalo en lugar de borrarlo si ya tiene impuestos. |

La lista muestra además el **ID de fila**, un número correlativo que asigna la aplicación.

Una instalación nueva trae ya los grupos `VAT`, `VAT_RE`, `IGIC`, `WITHHOLDING` y `OTHER`.
