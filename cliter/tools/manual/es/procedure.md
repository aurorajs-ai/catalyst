---
route: /tools/procedure
---

# Procedures

Esta pantalla muestra los procedimientos, funciones y triggers de la base de datos que la aplicación incorpora, y permite instalarlos, desinstalarlos y comprobar si siguen como se instalaron. Los procedures no se crean, editan ni eliminan aquí: sus scripts llegan con la aplicación y se gestionan en git.

## Consultar los procedures

Abre **Procedures** en el menú de la herramienta. Para buscar, filtrar, ordenar, elegir columnas y exportar, consulta [Listados](/manual/general.02-listados).

La lista muestra, para cada procedure:

| Columna | Qué indica |
| --- | --- |
| **Nombre** | Nombre del objeto en la base de datos. |
| **Tipo** | **Función**, **Procedure** o **Trigger**. |
| **Versión** | Número de revisión (1, 2, 3…). Cuenta como versión deseada la más alta de cada nombre. |
| **Activo** | Si participa en **Instalar todos** (consulta la sección correspondiente). |
| **Instalado** | Si el script de instalación ya se ejecutó. |
| **Drift** | **Limpio** si el objeto sigue como se instaló; **Drift** si ha cambiado desde entonces. |
| **Instalado el** | Fecha y hora de la última instalación. |
| **Verificado el** | Fecha y hora de la última comprobación de drift. |
| **ID de fila** | Número correlativo del registro. |

Si no hay resultados, aparece el mensaje «No se encontraron procedures.»

El *drift* es la diferencia entre lo que se instaló y lo que hay ahora en la base de datos: alguien ha modificado el objeto por fuera de esta pantalla.

## Ver el detalle de un procedure

1. En la fila, pulsa el menú de los tres puntos (**Abrir menú**).
2. Elige **Ver**.

El detalle muestra el interruptor **Activo**, el estado de **Instalado** y de **Drift**, el **Tipo**, la **Versión**, **Instalado el** y **Verificado el**. Debajo aparecen, solo para lectura, el **Script de instalación** y el **Script de desinstalación**. Pulsa **Volver** para regresar a la lista.

## Comprobar si hay drift

Puedes comprobar un procedure desde la lista o desde su detalle.

1. En la lista, abre el menú de los tres puntos de la fila y elige **Verificar drift**. En el detalle, pulsa **Verificar drift**.
2. Espera a que termine la comprobación.

**Verificado el** se actualiza siempre. **Drift** pasa a **Drift** (**Detectado** en el detalle) si el objeto ya no coincide con lo instalado, o a **Limpio** si coincide. La comprobación no cambia nada en la base de datos.

## Instalar un procedure

1. Abre el detalle del procedure (consulta [Ver el detalle de un procedure](/manual/tools.procedure#tools.procedure.ver-el-detalle-de-un-procedure)).
2. Pulsa **Instalar**.
3. Confirma en el diálogo **Instalar procedure** pulsando **Instalar**. Pulsa **Cancelar** para no hacer nada.

El procedure queda **Instalado**, con **Instalado el** actualizado y sin **Drift**. Si la instalación falla, la pantalla muestra un aviso de error y no se aplica ningún cambio. Instalar no modifica el interruptor **Activo**.

## Desinstalar un procedure

1. Abre el detalle del procedure.
2. Pulsa **Desinstalar**.
3. Confirma en el diálogo **Desinstalar procedure** pulsando **Desinstalar**.

El procedure deja de estar **Instalado** y se vacían **Instalado el** y **Verificado el**. El interruptor **Activo** no cambia. Si la desinstalación falla, la pantalla muestra un aviso de error y no se aplica ningún cambio.

## Instalar todos los pendientes

Usa esta opción para instalar de una vez todo lo que falta.

1. Revisa en la lista qué procedures están **Activos**. Para marcar o desmarcar uno, abre su detalle y usa el interruptor **Activo**; el cambio se guarda al instante.
2. Pulsa **Instalar todos**, encima de la tabla.
3. Confirma en el diálogo **Instalar todos los scripts pendientes** pulsando **Instalar todos**.

Se instalan solo los procedures **Activos** que aún no están **Instalados** o que tienen **Drift**, y de cada nombre solo su versión más alta. La instalación es de todo o nada: si falla uno, no se instala ninguno. Al terminar, la lista se actualiza.
