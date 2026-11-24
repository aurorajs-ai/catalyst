---
route: /common/country
---

# Países

El catálogo de países recoge cada país con sus códigos ISO, su prefijo telefónico, su posición en el mapa y su nombre traducido a cada idioma. Lo usan las personas que administran los datos geográficos; el resto de la aplicación consulta estos países para ofrecerlos en sus formularios.

La lista y los formularios funcionan como en el resto de la aplicación: consulta [Listados](/manual/general.02-listados) y [Formularios](/manual/general.03-formularios).

Una instalación nueva trae un catálogo inicial de países, traducido a todos los idiomas, y de áreas administrativas de nivel 1. Las áreas de nivel 2 y 3 se añaden a mano.

## Crear un país

1. Pulsa **Nuevo Country**.
2. Rellena los campos obligatorios: **Iso3166Alpha2**, **Iso3166Alpha3**, **Iso3166Numeric**, **Name** y **Slug**.
3. Rellena el resto si lo necesitas (tabla siguiente).
4. Pulsa **Crear**.

El país aparece en la lista, con su traducción en el idioma principal.

| Campo | Qué es |
| --- | --- |
| **Iso3166Alpha2** | Código de dos letras, por ejemplo `ES`. |
| **Iso3166Alpha3** | Código de tres letras, por ejemplo `ESP`. |
| **Iso3166Numeric** | Código numérico de tres cifras, por ejemplo `724`. Se escribe con ceros a la izquierda si hace falta. |
| **ID externo** | Identificador en un sistema externo. Opcional, hasta 64 caracteres. |
| **Prefix** | Prefijo telefónico internacional, por ejemplo `+34`. Opcional, hasta 5 caracteres. |
| **Image** | Dirección de la imagen de la bandera. Opcional. |
| **Sort** | Posición del país en las listas. Opcional. |
| **Latitude**, **Longitude**, **Zoom**, **MapType** | Punto central y vista del mapa del país. **MapType** ofrece **Roadmap**, **Satellite**, **Hybrid** y **Terrain**. Opcionales. |
| **Name** | Nombre del país en el idioma que estás editando, hasta 128 caracteres. |
| **Slug** | Versión del nombre sin espacios ni mayúsculas para direcciones web, por ejemplo `espana`. Hasta 128 caracteres. |
| **AdministrativeAreaLevel1**, **AdministrativeAreaLevel2**, **AdministrativeAreaLevel3** | Cómo llama este país a cada nivel, por ejemplo «Comunidad», «Provincia» y «Municipio». Hasta 64 caracteres. Opcionales. |

## Traducir un país

La lista tiene, en cada fila, un menú con el icono de idiomas. Muestra los idiomas del panel con su bandera: **Editar** si el país ya tiene traducción en ese idioma, **Nuevo** si no la tiene. El icono y los idiomas sin traducción se pintan en rojo, para ver de un vistazo lo que falta.

1. En la fila del país, abre el menú de idiomas.
2. Elige el idioma.
3. Rellena **Name** y **Slug**, y los nombres de los tres niveles si quieres.
4. Pulsa **Crear** (o **Guardar** si editas).

En una traducción que no es del idioma principal, solo se pueden editar los textos traducibles: **Name**, **Slug** y los nombres de los tres niveles. El resto de campos se muestran bloqueados porque son comunes a todos los idiomas y se cambian desde el idioma principal.

Para quitar una traducción, ábrela con **Editar** y pulsa **Borrar traducción**, y confirma. Solo desaparece la de ese idioma. En cambio, **Eliminar** un país desde el menú de la fila lo borra junto con todas sus traducciones.

## Completar la geografía de un país
<!-- process: complete-country-geography -->

Para que un país tenga sus divisiones administrativas, se añaden de la más general a la más detallada, porque cada nivel necesita el anterior.

1. Si el país no existe, [créalo en esta pantalla](#common.country.crear-un-pais). Los países del catálogo inicial ya existen.
2. Si el país usa divisiones, [crea sus áreas de nivel 1](/manual/common.administrative-area-level-1#common.administrative-area-level-1.crear-un-area-administrativa-de-nivel-1).
3. Si hace falta más detalle, [crea sus áreas de nivel 2](/manual/common.administrative-area-level-2#common.administrative-area-level-2.crear-un-area-administrativa-de-nivel-2).
4. Si todavía hace falta más, [crea sus áreas de nivel 3](/manual/common.administrative-area-level-3#common.administrative-area-level-3.crear-un-area-administrativa-de-nivel-3).

Los pasos 2 a 4 son opcionales: cada país usa los niveles que necesita.
