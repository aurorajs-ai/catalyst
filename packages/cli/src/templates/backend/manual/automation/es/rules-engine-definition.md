---
route: /automation/rules-engine-definition
---

# Reglas

Aquí se componen las reglas de una entidad como tablas de decisión. Cada tabla es una definición: tiene columnas de condición («si…») y de acción («entonces…») y una fila por regla. La usa quien administra las reglas.

Una regla se cumple cuando se cumplen todas sus condiciones; una regla sin condiciones se cumple siempre. Una evaluación tiene dos fases. Primero se revisan las reglas una a una, en el orden en que aparecen (primero todas las filas de la primera definición, luego las de la segunda, y así sucesivamente) y se reúnen las que se cumplen. Después se ejecutan las acciones de esas reglas, en ese mismo orden. Por eso una regla nunca ve el efecto de las acciones de otra regla de la misma evaluación: todas deciden con los mismos datos. Una fila marcada **Para aquí** corta la evaluación cuando se cumple: ninguna regla posterior se revisa, pero las acciones de las reglas ya reunidas, la marcada incluida, sí se ejecutan. Además, una acción puede quedar excluida por otra acción reunida en la misma evaluación: no se ejecuta y se registra como **Excluida**.

## Consultar las reglas de una entidad

1. Elige la entidad en el selector **Entidad**.
2. Revisa sus definiciones: cada una es una tarjeta con su nombre, su descripción (si la tiene) y su tabla.

En cada tabla, las columnas de condición llevan el nombre del campo y del operador; las de acción, el nombre del tipo de acción. Cada celda muestra su valor, o «Cualquier valor» (condición) o «Sin acción» (acción) cuando está vacía. La columna **Estado** marca las filas **Inactiva** y las que **Para aquí**.

Si no hay entidades con reglas, aparece «No hay entidades con reglas que gestionar.». Si la entidad no tiene definiciones, aparece «Esta entidad todavía no tiene definiciones.».

## Componer las reglas de una entidad
<!-- process: author-decision-table -->

1. Si hace falta, ajusta las etiquetas que verás al componer: la de la [entidad](/manual/automation.rules-engine-entity#automation.rules-engine-entity.cambiar-la-etiqueta-de-una-entidad), la de sus [campos](/manual/automation.rules-engine-field#automation.rules-engine-field.cambiar-la-etiqueta-de-un-campo), la de los [operadores](/manual/automation.rules-engine-operator#automation.rules-engine-operator.cambiar-la-etiqueta-de-un-operador) y la de sus [tipos de acción](/manual/automation.rules-engine-action-type#automation.rules-engine-action-type.cambiar-la-etiqueta-de-un-tipo-de-accion).
2. [Crea una definición](/manual/automation.rules-engine-definition#automation.rules-engine-definition.crear-una-definicion) con sus columnas de condición y de acción.
3. [Rellena sus filas](/manual/automation.rules-engine-definition#automation.rules-engine-definition.rellenar-las-filas): una fila por regla.
4. Pulsa **Guardar**.
5. [Ajusta el orden](/manual/automation.rules-engine-definition#automation.rules-engine-definition.cambiar-el-orden-de-ejecucion) de las definiciones y de las filas.

Al guardar, la definición completa se escribe de una vez: si algo no es válido, no se guarda nada.

## Crear una definición

1. En **Reglas**, elige la **Entidad** y pulsa **Nueva definición**.
2. Escribe el **Nombre** de la definición. Es obligatorio y admite hasta 128 caracteres.
3. Si quieres, escribe una **Descripción** que explique para qué sirve la tabla. Es opcional, admite varias líneas y la ve cualquiera que consulte la definición.
4. En **Condiciones (si…)**, pulsa **Añadir condición**. Elige el **Campo** y el **Operador**. El desplegable de operadores ofrece solo los que admiten el tipo del campo.
5. Si el campo es de texto o número y el operador recibe un valor, puedes rellenar **Valores permitidos**: la lista de valores entre los que se podrá elegir en las filas.
6. En **Acciones (entonces…)**, pulsa **Añadir acción** y elige el **Tipo de acción**.
7. Repite los pasos 4 a 6 para cada columna que necesites. Con **Mover … antes**, **Mover … después** y **Eliminar la columna …** cambias el orden de las columnas o las quitas. Las acciones de una fila se ejecutan en el orden de sus columnas.

El botón **Nueva definición** solo aparece si tu cuenta puede cambiar la estructura de las definiciones.

## Rellenar las filas

Cada fila de la sección **Reglas** es una regla de la definición. El botón **Añadir fila** aparece en cuanto hay al menos una columna.

1. Pulsa **Añadir fila**.
2. Escribe o elige el valor de cada celda de condición. Una celda vacía significa «Cualquier valor»: la fila no impone esa condición. El botón **Limpiar** vacía una celda.
3. En cada celda de acción, rellena los parámetros de la acción. Una celda vacía significa «Sin acción».
4. Deja activado **Activa** si la regla debe evaluarse; desactívalo para dejarla guardada sin que se aplique.
5. Activa **Para aquí** si, cuando la regla se cumpla, no deben evaluarse las reglas siguientes. La regla marcada ejecuta todas sus acciones y no se revisa ninguna regla posterior.

El control de cada celda depende del tipo del campo o del parámetro: un cuadro de texto, un número, una lista desplegable con búsqueda, un selector **Sí** o **No**, una lista de valores (con el operador **IN** o **NOT_IN**), una lista de correos electrónicos o un interruptor cuando el operador no recibe valor.

Si un valor no es válido (un texto donde se espera un número, un valor que no está entre los **Valores permitidos**, un parámetro obligatorio sin rellenar…), al pulsar **Guardar** aparece el aviso «Revisa estos valores antes de guardar.», con la fila y la columna de cada problema, y no se guarda nada.

## Cambiar el orden de ejecución

El orden de las reglas es el orden en que aparecen: todas las filas de una definición van antes que las de la siguiente, tanto al revisarse como al ejecutar sus acciones. Para intercalar reglas, crea otra definición y colócala donde deba ejecutarse.

- Para mover una definición, arrastra su asa (el icono de seis puntos junto al nombre) o selecciónala y usa las flechas arriba y abajo.
- Para mover una fila dentro de una definición, arrastra su asa en la lista o usa las flechas arriba y abajo. El orden de las definiciones y el de las filas que cambias en la lista se guardan al soltar, sin pulsar **Guardar**.
- Dentro del editor, **Mover la fila … antes**, **Mover la fila … después** y el orden de las columnas se guardan con la definición, al pulsar **Guardar**.

## Editar una definición

1. En la tarjeta de la definición, pulsa el icono del lápiz (**Editar …**).
2. Cambia el nombre, la descripción, las columnas o las filas, como al crearla.
3. Pulsa **Guardar**.

Aparece el aviso «Guardado» y vuelves a la lista de la entidad. Si intentas salir con cambios sin guardar, la pantalla pregunta «¿Salir sin guardar?»: elige **Seguir editando** para conservarlos o **Salir sin guardar** para descartarlos.

Qué puedes cambiar depende de tu cuenta: sin permiso para cambiar la estructura no puedes modificar el nombre, la descripción ni las columnas, ni crear, ordenar o eliminar definiciones, y sin permiso para cambiar las filas no puedes añadir, quitar, activar, ordenar ni rellenar filas. Los controles que no puedes usar aparecen desactivados.

## Eliminar una definición

1. En la tarjeta de la definición, pulsa el icono de la papelera (**Eliminar …**).
2. Lee el aviso de confirmación y pulsa **Eliminar**.

Se elimina la definición con sus columnas, sus filas y las reglas que generaban. La acción no se puede deshacer.
