---
route: /queue-manager
---

# Gestor de colas

Esta pantalla muestra las colas de trabajos en segundo plano de la aplicación (los envíos de correo, las integraciones, los procesos largos) y permite revisarlas y gestionarlas. La usa quien administra la aplicación para comprobar que el trabajo avanza y para actuar cuando algo se atasca.

## Consultar las colas

Abre **Gestor de colas** en el menú lateral. La pantalla se actualiza sola cada pocos segundos; pulsa **Actualizar** para recargarla al momento.

En la parte superior, unas tarjetas resumen el estado del servicio donde se guardan las colas (Redis): **Memoria utilizada** (con su porcentaje sobre el total), **Memoria máxima**, **Fragmentación**, **Clientes conectados**, **Clientes bloqueados** y **Versión de Redis** con su **Uptime**, el tiempo que lleva funcionando.

Debajo, la tabla muestra una fila por cola:

| Columna | Qué indica |
| --- | --- |
| **Nombre de cola** | Enlace al detalle de la cola |
| **Activos** | Trabajos que se están ejecutando ahora |
| **En espera** | Trabajos pendientes de que un worker los tome |
| **Retrasados** | Trabajos programados para más tarde |
| **Fallidos** | Trabajos que terminaron con error |
| **Completados** | Trabajos que terminaron bien |
| **Estado** | **Activa** o **Pausada** |

Un contador con valor mayor que cero se resalta con el color de su columna. Para acotar la lista, escribe en **Filtrar por todas las columnas...**: se muestran las colas cuyo nombre contiene el texto.

Si no hay colas, aparece «No se encontraron colas.». Si no se puede consultar el servicio, aparece «No se pudo cargar la información de las colas. ¿Está Redis disponible?».

## Pausar o reanudar una cola

Pausar una cola detiene la toma de trabajos nuevos: los que ya se están ejecutando terminan, y los pendientes esperan hasta que se reanude.

1. En la fila de la cola, pulsa **Abrir menú**.
2. Pulsa **Pausar** (o **Reanudar**, si la cola ya está pausada).

Aparece el aviso «Cola pausada.» o «Cola reanudada.» y la columna **Estado** cambia a **Pausada** o **Activa**. La misma acción está en la pantalla de detalle de la cola.

Esta acción, y **Reintentar fallidos**, solo aparecen si tu cuenta tiene permiso para operar las colas.

## Reintentar los trabajos fallidos de una cola

1. En la fila de la cola, pulsa **Abrir menú**.
2. Pulsa **Reintentar fallidos**.

Aparece «Todos los trabajos fallidos reintentados.» y los trabajos fallidos vuelven a la cola para ejecutarse de nuevo.

## Vaciar u obliterar una cola

Son acciones destructivas y no se pueden deshacer. Solo aparecen si tu cuenta tiene permiso para ejecutarlas.

1. En la fila de la cola, pulsa **Abrir menú**.
2. Pulsa **Vaciar cola** u **Obliterar cola**.
3. Confirma en el cuadro «¿Vaciar cola?» o «¿Obliterar cola?». **Cancelar** cierra el cuadro sin hacer nada.

- **Vaciar cola** elimina todos los trabajos de la cola; la cola sigue existiendo. Aparece «Cola vaciada.».
- **Obliterar cola** elimina la cola y todos sus datos. Solo está disponible cuando la cola está **Pausada**; si no lo está, la opción aparece desactivada. Aparece «Cola obliterada.».

## Consultar los trabajos de una cola

1. En la tabla, pulsa el **Nombre de cola**.
2. Elige una pestaña para ver los trabajos en ese estado: **Últimos**, **Activos**, **En espera**, **Hijos en espera**, **Priorizados**, **Completados**, **Fallidos**, **Retrasados** o **Pausados**. Cada pestaña muestra cuántos trabajos tiene.

La tabla lista el **ID de job**, el **Nombre**, los **Intentos**, la fecha en que se agregó (**Agregado**) y su **Estado**. Si hay más de una página, usa las flechas del pie; el texto «Página 1 de 3» indica dónde estás. Si no hay trabajos en ese estado, aparece «No se encontraron jobs para este estado.». Bajo la tabla, una nota indica cuántos trabajos se conservan y durante cuánto tiempo.

La pantalla de detalle también se actualiza sola. Su título es el nombre de la cola, con la etiqueta **Pausada** si lo está. Desde ella puedes **Pausar** o **Reanudar**, **Reintentar fallidos**, **Vaciar cola** y **Obliterar cola** (con las mismas condiciones que en la lista), **Actualizar**, o pulsar **Volver** para regresar a la lista.

## Ver el detalle de un trabajo

1. En la pestaña que quieras, pulsa la fila del trabajo.
2. Se abre el panel **Detalle del job**.

El panel muestra:

- **Ciclo de vida**: cuándo se agregó el trabajo (**Agregado**), cuándo lo tomó un worker (**Iniciado por worker**) y cuándo terminó (**Completado** o **Fallido**), junto con el número de **Intentos**.
- La pestaña **Datos**, con la información que recibe el trabajo, y **Opciones**, con su configuración. Cada una tiene un botón para copiarla al portapapeles.
- **Registros**, con lo que el trabajo escribió mientras se ejecutaba («Sin registros.» si no hay nada).
- **Error**, con el motivo del fallo si lo hubo («Sin error.» si no).

Pulsa **Cerrar** para volver a la lista de trabajos.

## Reintentar o promover un trabajo

1. Abre el detalle del trabajo.
2. Pulsa **Reintentar**, disponible en trabajos **Completados** o **Fallidos**, o **Promover**, disponible en trabajos **Retrasados**, **En espera** o **Priorizados**. **Promover** hace que un trabajo programado para más tarde se ejecute en cuanto pueda.

Aparece «Job reintentado.» o «Job promovido.». Estos botones solo aparecen si tu cuenta tiene permiso para operar las colas.

## Duplicar un trabajo o editar sus datos

Con estas acciones se crea un trabajo nuevo a partir de otro, o se corrige la información de uno existente. Solo aparecen si tu cuenta tiene permiso para crear y modificar trabajos.

1. Abre el detalle del trabajo.
2. Pulsa **Duplicar** o **Editar datos**.
3. En el cuadro **Duplicar job** escribe el **Nombre** y ajusta los **Datos** y las **Opciones**. En **Editar datos del job** solo se modifican los **Datos**.
4. Pulsa **Duplicar** o **Guardar**.

Aparece «Job duplicado.» o «Datos del job actualizados.». Los **Datos** y las **Opciones** se escriben en formato JSON; el botón no se activa mientras el texto no sea JSON válido o el **Nombre** esté vacío. **Cancelar** cierra el cuadro sin cambios.

El cuadro avisa con **Advertencia: inyección directa**: los trabajos creados o modificados desde esta pantalla entran directamente en la cola, sin pasar por la validación del módulo al que pertenecen. No quedan registrados en su auditoría ni se detectan como repetidos, y el worker puede dejar un aviso al terminarlos. Úsalo solo cuando sepas lo que haces.

## Ver la carga de las colas en el dashboard

Dos widgets de la categoría **Sistema** muestran cuánto trabajo soporta cada cola. Se añaden al dashboard como cualquier otro widget y solo aparecen en el catálogo si tu cuenta puede consultar las colas.

**Carga de las colas** muestra, arriba, la cola más cargada (**Cola más cargada**) con un indicador circular con su porcentaje y estos datos:

- **Estado**: cómo está esa cola (ver la tabla siguiente).
- **Pendientes**: trabajos esperando.
- **Tiempo en vaciarse**: lo que tardaría en terminar lo pendiente, o «—» si no se puede calcular.

Debajo, una barra por cada cola con su porcentaje y su estado, ordenadas de más a menos urgente. El widget se recarga solo cada pocos minutos.

La **ocupación** es la parte del tiempo, durante la última hora, que los workers de la cola han estado trabajando frente a lo que podían trabajar. El indicador es siempre el de la cola más cargada, nunca una media: una sola cola al límite se ve aunque las demás estén ociosas.

| Estado | Qué significa |
| --- | --- |
| **Holgada** | La cola trabaja por debajo del 70 % de su capacidad: absorbe su carga con margen. |
| **Ocupada** | Trabaja al 70 % o más, pero lo pendiente no crece: aguanta, sin margen. |
| **Saturada** | Trabaja al 70 % o más y lo pendiente crece respecto a hace una hora: entra más trabajo del que sale y conviene añadir workers. |
| **Sin workers** | No hay ningún worker conectado a la cola: no avanza nada. |

Una cola sin datos todavía (por ejemplo, recién creada) se muestra con «—».

**Ocupación por hora** dibuja la evolución de la ocupación de cada cola, con la línea del umbral del 70 %. Elige el periodo con los botones **1 d**, **7 d**, **15 d** o **30 d**: los dos primeros muestran un punto por hora; los otros dos, el pico de cada día. El historial empieza cuando se activó la medición, así que no hay datos anteriores.

Para añadir, mover o quitar widgets, consulta el [manual del dashboard](/manual/dashboard.layout).
