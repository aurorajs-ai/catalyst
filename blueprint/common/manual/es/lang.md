---
route: /common/lang
---

# Idiomas

El catálogo de idiomas describe cada idioma que conoce la aplicación: su nombre, sus códigos y su bandera. Lo usan las personas que administran la instalación.

La lista y los formularios funcionan como en el resto de la aplicación: consulta [Listados](/manual/general.02-listados) y [Formularios](/manual/general.03-formularios).

## Qué decide este catálogo y qué no

Una instalación nueva trae cinco idiomas en el catálogo. Los que ya existen no se vuelven a crear ni se modifican al reiniciar.

Añadir o editar un idioma aquí **no cambia** los idiomas del panel. El selector de idioma del panel y las banderas para traducir datos (por ejemplo, las traducciones de un [país](/manual/common.country)) muestran solo los idiomas que el equipo técnico ha configurado en la instalación, en el orden en que los configuró. El catálogo aporta el nombre y la bandera de cada uno. Un idioma configurado en la instalación que no está en el catálogo no aparece.

El interruptor **Activo** no decide si el idioma aparece en el panel: indica si se pueden guardar datos traducidos en ese idioma.

## Crear un idioma

1. Pulsa **Nuevo Idioma**.
2. Rellena **Nombre**, **Iso6392**, **Iso6393**, **Ietf** y **Dirección** (obligatorios) y, si quieres, **Imagen**, **ID externo** y **Orden**.
3. Marca **Activo** si ya se pueden guardar datos traducidos en este idioma.
4. Pulsa **Crear**.

El idioma aparece en la lista.

| Campo | Qué es |
| --- | --- |
| **Nombre** | Nombre del idioma en su propia lengua, por ejemplo `Español`. Hasta 128 caracteres. |
| **Imagen** | Código del país de la bandera que representa al idioma, por ejemplo `es` o `us`. Si no corresponde a una bandera conocida, se muestra el nombre. |
| **Iso6392** | Código de dos letras, por ejemplo `es`. |
| **Iso6393** | Código de tres letras, por ejemplo `spa`. |
| **Ietf** | Etiqueta de idioma y región, de cinco caracteres, por ejemplo `es-ES`. |
| **ID externo** | Identificador en un sistema externo. Opcional, hasta 64 caracteres. |
| **Dirección** | **Ltr** (de izquierda a derecha) o **Rtl** (de derecha a izquierda). |
| **Orden** | Posición en las listas de idiomas del catálogo. Opcional. |
