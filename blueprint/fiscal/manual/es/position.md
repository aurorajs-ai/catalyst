---
route: /fiscal/position
---

# Posiciones fiscales

Una posición fiscal describe la relación fiscal entre tu empresa y la otra parte de una operación: empresa nacional, empresa intracomunitaria, empresa extracomunitaria, profesional con retención, etc. Decide qué impuestos pueden aplicarse. Esta pantalla la usan las personas que administran el catálogo fiscal.

La lista y los formularios funcionan como en el resto de la aplicación: consulta [Listados](/manual/general.02-listados) y [Formularios](/manual/general.03-formularios).

## Crear una posición fiscal

1. Pulsa **Nuevo Posición fiscal**.
2. Escribe el **Código** (obligatorio, hasta 64 caracteres, único), por ejemplo `NATIONAL_COMPANY`.
3. Escribe el **Nombre** (obligatorio, hasta 128 caracteres), por ejemplo «Empresa nacional».
4. Si quieres, escribe una **Descripción** que explique cuándo se aplica y qué tratamiento fiscal implica. Es solo orientación para quien la elige.
5. Deja **Activo** marcado si debe poder usarse ya.
6. Pulsa **Crear**.

La posición aparece en la lista. Para decidir con qué impuestos se usa, abre cada impuesto: consulta [Elegir las posiciones fiscales de un impuesto](/manual/fiscal.tax#fiscal.tax.elegir-las-posiciones-fiscales-de-un-impuesto). Esta pantalla no muestra los impuestos de la posición.

| Campo | Qué es |
| --- | --- |
| **Código** | Clave estable y única de la posición. |
| **Nombre** | Nombre que se muestra al elegirla. |
| **Descripción** | Texto libre opcional. |
| **Activo** | Indica si la posición está disponible. Desactívala en lugar de borrarla si ya se ha usado. |

Una instalación nueva trae nueve posiciones fiscales por defecto, desde `NATIONAL_COMPANY` hasta `RETAILER_EQUIVALENCE_SURCHARGE`.
