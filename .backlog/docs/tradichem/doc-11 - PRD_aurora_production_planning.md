# Tradichem

Tradichem es una empresa dedicada a la manipulación de materias primas para la fabricación de productos nutricionales y farmacéuticos.  
Dentro de su proceso de fabricación se requiere un control de producción, con el objetivo de obtener información de la productividad por operario, máquinas usadas en los procesos y productos elaborados.

Para este objetivo se plantea un aplicativo dividido en dos partes diferenciadas:

# Aplicación administrador

Aplicación con acceso para técnicos bajo usuario y contraseña para  para realizar las siguientes gestiones:

* Gestión de usuarios y operarios\*  
* Gestión de datos maestros  
* Gestión de campañas  
* Gestión de lotes  
* Gestión de asignación de operarios a salas

 \* Los operarios no están asociados a centros de producción, ya que pueden rotar de forma asidua entre ellos.

# Aplicación operario

Aplicación móvil bajo usuario y contraseña enfocada para **tablet**, enfocada a realizar las siguientes operaciones:

* Ver listado de lotes asociados al operador.  
* Seleccionar lote con el que va a operar.  
* Iniciar procesos productivos sobre el lote seleccionado registrando estos procesos en el diario de fabricación.

# Maestros

Para la correcta gestión del aplicativo se requieren los siguientes maestros.

## Centros de producción

Son diferentes ubicaciones donde se pueden realizar procesos productivos en salas.

## Salas

Lugares donde se realiza el proceso productivo, estos registros serán usados para generar los informes solicitados. Cada sala debe de pertenecer a un centro de producción.

## Productos

Registro de productos que serán el resultado de los procesos productivos, estos productos se van a componer de los campos:

* Nombre  
* Referencia

## Equipos

Equipos y material usados durante el proceso productivo, los equipos podrán ser móviles o fijos, los equipos fijos podrán asociarse a una sala (la sala es opcional), así mismo cada equipo tendrá asociado **uno o más procesos** que realizar que puede ser:

* Compactar  
* Granular  
* Tamizar  
* Tamizar manualmente  
* Mezclar  
* Moler

Estos registros serán usados para generar los informes solicitados.

Adicionalmente tendremos la acción **acondicionar** al final de cada fabricación, acción de limpieza y montaje (acción para preparar el equipo para la siguiente campaña), para clasificar ese proceso y poder obtener los datos para los informes solicitados.

Por norma las compactadoras y mezcladoras irán asociadas a salas y son equipos fijos, pero estas propiedades se asignan en el proceso de creación de equipos.

**Cada equipo se le podrá añadir una o más opciones llamadas Formato**, los formatos con complementos que el equipo puede tener, ejemplo, Tamizadora, podrá tener tamiz de 0,7, o tamiz de 0,8, de esta manera cuando el técnico asigne un equipo con formatos a un lote le deberá aparecer los formatos para ese equipo y seleccionar el formato que el operario debe de usar.

# Transaccionales

Como dato transaccional tendremos las **campañas**, una campaña será el equivalente a una orden de producción de un producto en concreto, las campañas serán creadas por un perfil técnico desde la aplicación de administración.

Dentro de una campaña tendremos una **cabecera** para definir datos de la campaña y una o más **posiciones** que serán los lotes que se van a producir en una campaña.

## Campaña (production-order-header)

* **Centro de producción:** centro de producción donde se ejecutará la campaña.  
* **Código:** Código identificativo de la campaña, este código se generará de forma automatizada, el código contendrá el año, y cada año volverá a empezar desde 1\.  
* **Estados:** Estados de campaña, explicado más abajo.  
* **Producto:** Producto que se va a fabricar en esta campaña.  
* **Fecha inicio estimada:** Fecha de inicio de la campaña, indicada por el técnico. (campo no requerido)  
* **Fecha fin estimada:** Fecha de finalización, indicada por el técnico. (campo no requerido)  
* **Fecha inicio real:** Fecha de inicio de la campaña, se rellenará automáticamente cuando se **empiece a fabricar el primer lote de la campaña**.  
* **Fecha fin real:** Fecha de finalización, se rellenará automáticamente cuando se **finalice el último lote de la campaña**.  
* **Total kilos objetivo (totalTargetWeight):** Peso total objetivo que se espera fabricar en la campaña, introducido por el técnico en kilos (hasta 3 decimales) y guardado en gramos. Un valor NULO indica que aún no se ha estimado el peso.  
* **Total kilos\* real:** Total de kilos que se han fabricado en toda la campaña real (kg acondicionados en el acondicionamiento primario)  
* **Total de duración:** Duración total del proceso productivo de toda la campaña real.

**Estados de campañas**

**PENDING,** campaña pendiente de aprovisionar, puede estar planificada pero no puede pasar a producción.  
**PROVISIONED,** campaña aprovisionada, puede ponerse en producción pero aún no se ha hecho ninguna actuación.  
**CANCELLED,** campaña cancelada antes de ponerse en producción, no se puede cancelar una campaña que esté IN PROGRESS, ON HOLD o DONE, en esos caso se tendrían que finalizar los procesos en ejecución.  
**IN PROGRESS,** campaña que al menos uno de sus lotes está **IN PROGRESS,** con una acción de producción en curso.  
**ON HOLD,** campaña que aún no ha finalizado y no tiene ningún lote **IN PROGRESS.**  
**DONE,** campaña finalizada, todos sus lotes están en estado **DONE,** si se añade un lote en caliente vuelve a PENDING (conserva fechas y totales) y pasa a IN PROGRESS al aprovisionarla o al crear el primer evento.

## Lotes (production-order-position)

* **Código (code),** código identificativo de la orden de fabricación, código autogenerado para identificar una orden de fabricación, teniendo en cuenta que aún no tiene lote establecido.  
* **Estado (status),** cada campaña podrá tendrá los siguientes estados: PENDING, IN_PROGRESS, ON_HOLD y DONE  
* **Lote (batch):** Una campaña puede tener uno o más lotes, este número de lote se establece de forma manual por el técnico.  
* **Salas (roomIds):** Sala o salas asociadas al lote.  
* **Equipos (equipments):** Selección de equipos que intervendrán en el proceso productivo, aparecerán los equipos asociados a cada sala fijos, más los móviles.  
* **Fecha inicio (startDate):** Fecha de inicio de la campaña, indicada por el técnico. Al registrar el operario el primer evento, la fecha real de inicio se sella solo si estaba vacía; no sustituye a una fecha introducida por el técnico.  
* **Fecha fin (endDate):** Fecha de finalización, indicada por el técnico.  Una vez finalizada la fabricación real y registrada por el operario sería la fecha real de final del lote.  
* **Total kilos objetivo (targetWeight):** Peso total objetivo que se espera del resultado del procesamiento del lote, introducido por el técnico en kilos (hasta 3 decimales) y guardado en gramos. Un valor NULO indica que aún no se ha estimado el peso. Se utiliza para planificar los materiales específicos de este lote.  
* **Total kilos inicial (initialWeight):**Peso total introducido en la pesada inicial, si el lote se produce en varias fases será un valor acumulativo según se introduzcan **pesadas iniciales** . El valor NULL indica que la producción no se ha completado o no se ha pesado.  
* **Total kilos procesados (processedWeight):** Total de kilos pesados en el proceso **Acondicionamiento primario** durante el proceso productivo, sera un valor acumulativo si el lote se produce en varias etapas.  
* **Total de duración (duration):** Duración total del proceso productivo en horas:minutos:segundos.  
* **Campos de características:** En cada lote habrá la opción de incluir 10 campos de características de entrada del producto y 10 campos de características de salida del producto, esta información irá destinada en el futuro a la alimentación de un modelo para realizar estimaciones de producción de productos según histórico.

**Estados de lotes**

**PENDING,** lote pendiente de iniciarse.  
**IN PROGRESS,** lote con al menos una entrada en su diario de ejecución.  
**ON\_HOLD,** lote sin ninguna acción de producción en ejecución**.**  
**DONE,** lote finalizado.

## Diario de fabricación (production-order-position-event)

Cada lote dispondrá de un diario de fabricación donde el operario indicará los eventos ocurridos durante el proceso de fabricación, el diario de fabricación tendrá los siguientes campos.

* **Estado:** Estado del proceso productivo, abierto, pausado, cerrado.  
  * **In progress (en curso)**, estado cuando el proceso se encuentra en pleno transcurso.  
  * **Done (hecho)**, estado cuando se ha finalizado el proceso.  
* **Producto:** Producto ya asociado a la campaña (solo lectura, denormalizado)  
* **Sala:** Selección de sala, dentro de las salas asociadas a este lote.  
* **Equipo:** Selección de uno de los equipos asociados al lote, según sala y equipos móviles.  
* **Fecha inicio:** Fecha y hora de inicio del evento.  
* **Fecha fin:** Fecha y hora de finalización del evento.  
* **Duración:** segundos calculados en el cierre del evento, mostrados como HH:MM:SS  
* **Kilos:** Kilos producidos en el evento o pesado si es un tipo de proceso de pesar  
* **Tipo proceso:**  
  * Pesada inicial (controlar que antes de realizar un proceso haya al menos una pesada)  
  * Compactar  
  * Granular  
  * Tamizar  
  * Tamizar manualmente  
  * Mezclar  
  * Moler  
  * Acondicionamiento primario  
  * Acondicionamiento secundario  
  * Limpieza  
  * Montaje  
  * Mantenimiento (no haría falta pesar para comenzar)  
* **Tipo de parada:**   
  * Jornada (Parada por finalización de jornada, almuerzo, etc)  
  * Incidencia (poder indicar tipo en un cuadro de comentarios)  
  * Finalización de proceso  
* **Observaciones,** campo que aparece solo con el motivo «Otro» o con Incidencia → Otras, y que entonces es obligatorio.

## Tipos de procesos

A continuación definimos en detalle los tipos de procesos que un operador puede realizar sobre un lote, dentro del tipo de procesos tendremos procesos asociados a equipos y procesos que no requieren equipos.

1. **Pesada inicial,** primera acción que el operador debe de realizar cuando empieza a trabajar con un lote, en el caso de intentar realizar otro proceso productivo antes de la pesada inicial, la aplicación no dejará continuar. **Solo permitirá las acciones de montaje y limpieza, al tratarse de acciones no ligadas al proceso productivo.**  
   Para la pesada inicial **no hará falta seleccionar equipo,** ya que no habrá básculas registradas, **ni sala**.  
   Los pesos registrados en esta acción se irán sumando al campo del lote **Total kilos inicial real.**  
     
2. **Compactar,** acción dentro del proceso productivo, en la finalización de este evento deberá de introducir los kilos producidos para acabar de finalizar el evento.  
     
3. **Granular,** acción dentro del proceso productivo, en la finalización de este evento deberá de introducir los kilos producidos para acabar de finalizar el evento.  
     
4. **Tamizar,** acción dentro del proceso productivo, en la finalización de este evento deberá de introducir los kilos producidos para acabar de finalizar el evento.  
     
5. **Tamizar manualmente,** acción dentro del proceso productivo, en la finalización de este evento deberá de introducir los kilos producidos para acabar de finalizar el evento.  
     
6. **Mezclar,** acción dentro del proceso productivo, en la finalización de este evento deberá de introducir los kilos producidos para acabar de finalizar el evento.  
     
7. **Moler,** acción dentro del proceso productivo, en la finalización de este evento deberá de introducir los kilos producidos para acabar de finalizar el evento.  
     
8. **Acondicionamiento primario,** en este paso el operador procederá a **pesar el total del material elaborado** y embolsar el producto.  
   Para este paso **no hará falta seleccionar equipo**, ya que no habrá básculas registradas, **ni sala** para esta acción. Este dato se sumará al campo “**Total kilos real” de la cabecera de la campaña.**  
 


9. **Acondicionamiento secundario,** en este paso el operador procederá a introducir las bolsas en cajas, es un proceso que no tiene entrada de información, sólo mediremos el tiempo transcurrido.

10. **Limpieza,** acción para limpiar todo el material usado, es un proceso que no tiene entrada de información, sólo mediremos el tiempo transcurrido.

11. **Montaje,** acción a contabilizar, para la preparación de los equipos para la siguiente campaña, es un proceso que no tiene entrada de información, sólo mediremos el tiempo transcurrido.

# Planificador

Uno de los datos a controlar es la asignación de operadores a cada lote, con el objetivo de controlar la visualización de cada lote por cada operario.

El técnico podrá asignar o retirar a un operario de un lote, este proceso se realizará en tiempo real, esto significa que el operario, aún teniendo la aplicación abierta, le aparecerán o desaparecerán las campañas según la asignación de sala sin tener que refrescar la aplicación.

Se usarán websockets para la comunicación en tiempo real.

En la planificación solo se asignará a los operarios al lote **sin indicar una fecha** para restringir la visualización del lote.

Según se asocien operarios a un lote visualmente colocaremos una marca encima del usuario indicando a cuantos lotes está asignado.

## Descripción del proceso

1. El personal técnico procederá a registrar una campaña, indicando al menos los campos obligatorios centro y producto; los kilos estimados y las fechas son opcionales.

   

2. Dentro de la campaña recién creada, el personal técnico podrá crear uno o más lotes, sin campos obligatorios: el número de lote, los kilos y las fechas son opcionales.

   

   El número de lote final se asignará en el momento de iniciar la planificación (no se puede saber al planificar la campaña puesto que va vinculado a la fecha de inicio)

   

   No se controlará técnicamente que se asigne a una sala más campañas de las que pueda producir, esta labor será responsabilidad del técnico.

   

3. Por las mañanas se asignan los operarios a los lotes, esta asignación la realiza el equipo técnico.  
     
4. El operario procederá a introducir su usuario y contraseña para acceder a la herramienta, le aparecerá el listado de productos y lotes asignados y pulsará sobre uno de los productos y lotes asignados.  
     
5. El operario creará un evento de inicio de fabricación, selecciona sala, acción a realizar, en función de la acción elegida, solicitará o no equipo a usar, después pulsará iniciar proceso. **Un operario puede tener abiertos varios procesos y equipos a la vez (dentro de una misma sala).**  
   1. El lote sino tiene ningún evento registrado solo dejará realizar procesos que no requieran eventos previos:  
      * Pesada inicial  
      * Montaje  
      * Limpieza  
   2. Si el lote tiene eventos previos, pero no tiene equipos asignados, solo dejará realizar procesos que no requieran eventos previos, y procesos que no requieran equipos:  
      * Pesada inicial
      * Montaje
      * Limpieza
      * Acondicionamiento primario  
      * Acondicionamiento secundario  
   3. Si el lote tiene eventos previos, y tiene equipos asignados (ejemplo, tamizadora), solo dejará realizar procesos que no requieran eventos previos, y procesos que no requieran equipos y los procesos asociados los equipos asociados al lote:  
      * Pesada inicial  
      * Montaje  
      * Limpieza  
      * Acondicionamiento primario  
      * Acondicionamiento secundario  
      * Tamizar


6. El operario podrá parar la producción por varios motivos:
   1. **Parada de jornada,** parada por finalización de jornada, almuerzo, etc, una vez pulsado el tipo de parada la herramienta solicitará el peso de la materia prima fabricada para hacer efectiva la parada, dispondrá de un campo de observaciones si el motivo es «Otro».  
   2. **Parada por incidencia,** parada debido a una incidencia de la máquina,  la herramienta solicitará el peso de la materia prima fabricada para hacer efectiva la parada, dispondrá de un campo de observaciones si la incidencia es «Otras».  
   3. **Parada por finalización de proceso,** parada por finalizar el proceso en marcha, la herramienta solicitará el peso de la materia prima fabricada para hacer efectiva la parada.

## Restricciones a cubrir

A continuación definiremos aquellas restricciones a contemplar durante el proceso productivo.

**Apertura de procesos teniendo uno abierto previamente**  
**El operador** no podrá abrir procesos en paralelo **en diferentes salas**, para abrir un nuevo proceso deberá cerrar el que está abierto con su usuario.

Pero sí podrá tener abiertos varios procesos y equipos a la vez **dentro de una misma sala**. Puede trabajar con varios equipos  
**El administrador** no podrá abrir procesos en nombre de un operario si este posee un proceso abierto.

**Desasignación de operarios a lotes con procesos abiertos**
Si un administrador intenta quitar de un lote a un operario que tenga un proceso abierto emitirá un error indicando que el operario tiene un proceso abierto en dicho lote, para desasignarlo debe de cerrar el proceso abierto.

# Informes

Los informes se consultan desde la sección Reportes (catálogo, favoritos y widgets de dashboard): tablas ordenables, con un filtro de rango de fechas (Periodo), exportables a CSV y a un fichero `.xls` que en realidad es CSV. Cada informe exige poder leer los eventos de producción para verse y ejecutarse, y los tres están en la categoría Producción.

**Tabla**
**producto | lote | usuario | equipo | proceso** | Kilos | Horas | Kg/h (bruto)
Se suman kilos y horas; el kg/h bruto es el cociente de ambas sumas, no la suma de cocientes. El kg/h neto (sin limpieza ni montaje) está pendiente. Agrupados por producto, lote, usuario, equipo y proceso.

**Tabla**
**producto | equipo | proceso** | Kilos | Horas | Kg/h (bruto)
Mismo cálculo, agrupados por producto, equipo y proceso.

**Tabla**
**usuario | equipo | proceso** | Kilos | Horas | Kg/h (bruto)
Mismo cálculo, agrupados por usuario, equipo y proceso.
