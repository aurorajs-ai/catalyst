---
route: /tools/migration
---

# Migraciones

Esta pantalla muestra los cambios de la base de datos que la aplicación conoce (las migraciones) y permite instalarlos o desinstalarlos. Los scripts de cada migración no se escriben aquí: se gestionan fuera de la aplicación y esta pantalla solo los muestra.

## Consultar las migraciones

Abre **Migraciones** en el menú **Herramientas**. Para buscar, filtrar, ordenar, elegir columnas y exportar, consulta [Listados](/manual/general.02-listados).

La lista muestra, para cada migración, su **ID de fila**, su **Nombre**, si está **Activo** y si está **Instalado**, su **Script de instalación**, su **Script de desinstalación**, su **Orden** y la fecha en que se instaló (**Instalado el**). Si no hay resultados, aparece el mensaje «No se encontraron migraciones.»

En esta pantalla no se crean ni se eliminan migraciones. El menú de tres puntos de cada fila solo ofrece **Ver**.

## Activar o desactivar una migración

**Activo** indica si la migración puede instalarse al pulsar **Instalar pendientes**. Una migración nueva está desactivada.

1. En la lista, abre el menú de la fila y elige **Ver**.
2. Cambia el interruptor **Activo**.

El cambio se guarda en el momento. Desactivar una migración no la desinstala y no afecta a lo ya instalado: solo la excluye de **Instalar pendientes**.

## Ver el detalle de una migración

1. En la lista, abre el menú de la fila y elige **Ver**.
2. Revisa la tarjeta **Detalles de la migración**, que es de solo lectura: el interruptor **Activo**, el indicador **Instalado**, el **Orden**, **Instalado el** y el contenido del **Script de instalación** y del **Script de desinstalación**.
3. Pulsa **Volver** para regresar a la lista.

## Instalar las migraciones pendientes

Una migración está pendiente cuando está **Activo** y todavía no está **Instalado**.

1. Pulsa **Instalar pendientes**, sobre la lista.
2. Lee el aviso **Instalar todas las migraciones pendientes**: se instalan todas a la vez, en una única operación de todo o nada, y se aplican por orden.
3. Pulsa **Instalar pendientes** en el aviso para confirmar, o **Cancelar** para dejarlo como está.

Si todas se instalan bien, las migraciones aparecen como **Instalado** en la lista. Si alguna falla, la pantalla avisa del error y no se instala ninguna de ellas. Si no hay migraciones pendientes, no ocurre nada.

## Instalar una migración

Sirve para instalar una sola migración, sin esperar a las demás.

1. En la lista, abre el menú de la fila y elige **Ver**.
2. Pulsa **Instalar**.
3. Lee el aviso **Instalar migración** y pulsa **Instalar** para confirmar, o **Cancelar** para salir.

La migración pasa a estar **Instalado** y se rellena **Instalado el**. Su estado **Activo** no cambia. Si la migración no tiene script de instalación o este falla, la pantalla muestra el error y no se instala.

## Desinstalar una migración

Sirve para deshacer una migración instalada, con su script de desinstalación.

1. En la lista, abre el menú de la fila y elige **Ver**.
2. Pulsa **Desinstalar**.
3. Lee el aviso **Desinstalar migración** y pulsa **Desinstalar** para confirmar, o **Cancelar** para salir.

La migración deja de estar **Instalado**, se vacía **Instalado el** y podrá volver a instalarse. Su estado **Activo** no cambia, así que, si sigue activa, **Instalar pendientes** la volverá a instalar. Si la migración no tiene script de desinstalación o este falla, la pantalla muestra el error y no se desinstala.
