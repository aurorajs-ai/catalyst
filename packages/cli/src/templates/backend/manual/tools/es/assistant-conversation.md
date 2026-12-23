---
route: /tools/assistant-conversation
---

# Conversaciones

Esta pantalla guarda cada pregunta que se ha hecho al asistente de ayuda, con su respuesta y las señales que permiten juzgar si la respuesta sirvió. Quienes mantienen el manual la usan para encontrar lo que el manual no explica bien. Los turnos son de solo lectura: desde uno solo se puede crear un caso de prueba.

## Consultar las conversaciones

Para buscar, filtrar, ordenar, elegir columnas y exportar, consulta [Listados](/manual/general.02-listados).

La lista muestra una fila por pregunta (un turno de la conversación). Si no hay datos, aparece el mensaje «No hay conversaciones almacenadas.»

| Columna | Qué muestra |
| --- | --- |
| **ID de fila** | El número de orden del turno. |
| **Cuenta** | El nombre de usuario de la cuenta que hizo la pregunta. Cada turno conserva el nombre que la cuenta tenía cuando preguntó: si después cambia de nombre, los turnos anteriores no se modifican. Si un turno no guarda el nombre, la celda aparece vacía. |
| **Idioma** | El idioma en el que se hizo la pregunta. |
| **Pregunta** | El texto que escribió el usuario. |
| **Respuesta** | El texto con el que contestó el asistente. |
| **Cobertura** | Cuánto cubría el manual la pregunta: **Respondida**, **Parcial** o **No encontrada**. |
| **Secciones enviadas** | Las secciones del manual que se entregaron al asistente para contestar. |
| **Secciones citadas** | Las secciones del manual en las que se apoyó la respuesta. |
| **Tokens de entrada** y **Tokens de salida** | Lo que costó el turno (consulta [Consumo](/manual/tools.assistant-usage)). |
| **Modelo** | El modelo de inteligencia artificial que escribió la respuesta. Los turnos guardados antes de que existiera esta columna aparecen vacíos. |
| **Versión del agente** | La versión del [agente](/manual/tools.agent) del asistente que contestó. Los turnos guardados antes de que existiera esta columna aparecen vacíos. |
| **Alojamiento** | Dónde funciona ese modelo: **Servicio externo** (un proveedor en internet) o **Propio** (un servidor de tu organización). Aparece vacío si el modelo no figura en la tabla de modelos. |
| **Coste estimado** | Una estimación del coste del turno, calculada con sus tokens y los precios por millón de tokens de la tabla de modelos, en la moneda de esos precios. Un modelo con precio 0 en la tabla cuesta 0. Aparece vacío si el modelo no figura en la tabla. |
| **Acciones ofrecidas** | Las acciones guiadas que la respuesta propuso al usuario. |
| **Acción abierta** | La acción que el usuario abrió, si abrió alguna. |
| **Recorrido completado** | Si el usuario terminó el recorrido guiado de esa acción. |
| **Valoración** | Lo que el usuario opinó de la respuesta: **Útil** o **No útil**. Está vacía mientras no la valora. |
| **Motivo de la valoración** | Por qué no fue útil: **Falta información**, **Incorrecta** o **Poco clara**. |

Para encontrar lo que falta en el manual, filtra por **Cobertura** igual a **No encontrada** o **Parcial**, o por **Valoración** igual a **No útil**.

Para comparar modelos, filtra por **Modelo** y mira su **Valoración** y su **Coste estimado**. La tabla de modelos es la clave `tools.assistant.models` de [Claves-valor](/manual/tools.key-value): para cada modelo guarda su alojamiento y sus precios de entrada y de salida por millón de tokens. Si añades un modelo o cambias un precio, los turnos nuevos lo usan; los anteriores conservan lo que se calculó al guardarlos.

## Crear un caso de prueba desde un turno

Un caso de prueba hace que las baterías del [agente](/manual/tools.agent) del asistente vuelvan a hacer una pregunta real. La acción aparece solo si tienes permiso para leer las conversaciones y para cargar casos de prueba.

1. En el menú de la fila del turno, elige **Crear caso de prueba**.
2. Escribe el **Nombre** del caso.
3. Revisa la **Pregunta**: viene con la del turno. Quita los nombres y otros datos personales antes de guardar.
4. Escribe la **Ruta de la pantalla** desde la que se hace la pregunta, como `/tools/key-value`.
5. Elige la **Cobertura esperada**.
6. Revisa las **Secciones esperadas**: vienen las que citó la respuesta. Quita las que sobren y añade otras eligiendo **Capítulo** y **Sección**.
7. Pulsa **Crear caso de prueba**.

La respuesta y la cuenta del turno no se copian.

Ten en cuenta:

- La pregunta y la respuesta pueden contener datos personales o de negocio que escribió el usuario. Trátalos con el cuidado que merecen. Solo accede a esta pantalla quien tiene permiso específico para leer las conversaciones.
- Los turnos se eliminan de forma definitiva pasado el número de días de retención configurado, y ya no se pueden recuperar. Ese número se ajusta en [Claves-valor](/manual/tools.key-value).
- En esta pantalla no se crean, editan ni eliminan filas: las anota el propio asistente a partir de lo que hacen los usuarios.
