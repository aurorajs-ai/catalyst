---
route: /tools/agent
---

# Agentes

Esta pantalla reúne los agentes de inteligencia artificial de la plataforma: cada agente hace una
tarea, como contestar en el asistente de ayuda. La usan los administradores que ajustan cómo
responden, comprueban los cambios y controlan su coste.

Las ejecuciones, los casos de prueba y las correcciones muestran datos de clientes. Trátalos con el
cuidado que merecen.

## Consultar los agentes

Para buscar, filtrar, ordenar, elegir columnas y exportar, consulta
[Listados](/manual/general.02-listados).

La lista muestra, para cada agente, su **ID de fila**, su **Código**, su **Bounded Context** (el
área de la aplicación a la que pertenece), su **Umbral de regresión** y su **Límite mensual de
tokens**. Para abrir un agente, usa **Abrir** en el menú de su fila.

Dentro de un agente verás:

- **Estado**: el resultado de la comprobación de la versión activa (**OK**, **Error** o **Sin
  comprobar**) y, si lo hay, el aviso de que el modelo se retira. **Comprobar de nuevo** repite la
  comprobación.
- **Versión mayor**: las versiones, las pruebas y las correcciones son las de la versión mayor
  elegida.
- **Ajustes del agente**: el **Umbral de regresión** (casos de prueba que un campo puede perder sin
  contar como empeoramiento) y el **Límite mensual de tokens**. Deja el límite vacío para no
  limitar.
- Las pestañas **Versiones**, **Uso**, **Activaciones**, **Pruebas** y **Correcciones**. Solo ves
  las que tus permisos permiten.

## Mejorar una versión del agente

<!-- process: improve-agent-version -->

1. Abre el agente y, en **Versiones**, usa **Crear borrador desde esta** en la versión de la que
   quieres partir.
2. Edita el borrador: el modelo, el esfuerzo, el máximo de tokens, el prompt de sistema, la
   plantilla del mensaje y las descripciones de los campos de salida. Pulsa **Guardar borrador**.
   Solo se puede editar un borrador.
3. Comprueba el cambio con una batería, en la pestaña **Pruebas**.
4. Vuelve a **Versiones** y usa **Activar**. La versión pasa a ser la que usan las ejecuciones y la
   anterior queda retirada.

Si ninguna batería sin errores ha comparado el borrador con la versión activa, o si algún campo ha
empeorado más que el umbral, se te pide un **Motivo** escrito para activar. Con **Volver a activar**
recuperas una versión retirada. **Exportar** descarga una versión a un fichero e **Importar** la
trae como borrador. Un borrador se puede eliminar; una versión que ha estado activa, no.

La pestaña **Activaciones** muestra quién activó cada versión, cuándo, cuál era la anterior, la
batería que la respaldaba y el motivo.

## Casos de prueba

En la pestaña **Pruebas**, la lista de casos muestra el nombre, el origen (**De una ejecución** o
no) y la fecha. En el menú de cada caso:

- **Ver** muestra su entrada o sus datos de partida y los valores esperados. No se pueden editar.
- **Eliminar** borra el caso y sus resultados en baterías anteriores, después de confirmarlo.

Con **Cargar casos de prueba** eliges un fichero JSON o YAML de hasta 64 KB que indica el agente, su
área, la versión mayor y los casos, cada uno con su nombre, su entrada o sus datos de partida y sus
valores esperados. Si un caso está mal, no se carga ninguno y el mensaje dice cuál es.

También puedes crear casos desde las [Conversaciones](/manual/tools.assistant-conversation) y al
revisar correcciones.

## Probar una versión con una batería

Una batería ejecuta todos los casos de prueba con una versión candidata y con la activa, y compara
los resultados.

1. En **Pruebas**, pulsa **Iniciar batería**. Si no hay casos de prueba, el botón no aparece.
2. Elige la **Versión candidata** (un borrador o una versión retirada) y las **Repeticiones**: 1, 3
   o 5.
3. Mira las **Llamadas al modelo** antes de iniciar: casos de prueba × repeticiones × versiones
   comparadas. Si no hay versión activa, solo se ejecuta la candidata y no se compara nada.
4. Pulsa **Iniciar batería**.

**Estas llamadas cuestan dinero**: el proveedor del modelo cobra cada una.

La lista muestra el estado de cada batería (**Pendiente**, **En curso**, **Terminada** o
**Fallida**) y se actualiza sola mientras alguna no ha terminado. En una batería terminada, **Ver
resultados** muestra:

- Por campo, los aciertos de la candidata y de la activa. **Empeora** señala los campos que pierden
  más casos que el umbral; **Inestable**, los que cambian de resultado entre repeticiones.
- Por versión, los tokens, la duración mediana y los errores.
- Los casos de prueba que difieren, con el valor esperado y las respuestas de las dos versiones.
- Los casos con errores, que no cuentan como acierto ni como fallo.

El resultado es **Superada** cuando se ha comparado al menos un caso, no hay errores y ningún campo
empeora más que el umbral.

## Revisar las correcciones

<!-- process: review-agent-corrections -->

Cuando una persona acepta el resultado de una ejecución cambiando algún valor, cada diferencia queda
en la pestaña **Correcciones**, agrupada por ejecución, con el campo, lo **Respondido** y lo
**Aceptado**.

1. En cada diferencia, pulsa **Fallo del agente** si el agente se equivocó, o **Descartar** si el
   cambio no es culpa suya.
2. Cuando no queda ninguna pendiente y hay al menos un fallo del agente, se crea un caso de prueba
   con la ejecución, y la pantalla te lo dice. Algunas ejecuciones no pueden convertirse en caso de
   prueba porque sus datos de entrada no se conservan.

Puedes cambiar una clasificación mientras la ejecución no haya creado su caso de prueba. Activa
**Mostrar ejecuciones revisadas** para ver las ya clasificadas.

## Uso y límite mensual

La pestaña **Uso** muestra lo consumido en el mes natural actual frente al límite y, para el periodo
que elijas, las llamadas, los errores, las duraciones y los tokens de cada versión.

Cuando el agente llega a su **Límite mensual de tokens**, se rechaza el trabajo nuevo que le pide la
aplicación hasta el mes siguiente o hasta que subas el límite. Las baterías no cuentan para el límite
ni se detienen por él, así que vigila su coste aparte.
