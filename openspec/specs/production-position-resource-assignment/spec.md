## Purpose

Define cómo un administrador asigna salas y combinaciones de equipo × formato a un lote de
producción desde el diálogo de la campaña: qué opciones se ofrecen en cada momento, cómo se invalidan
al cambiar la selección y qué snapshot queda persistido para que el catálogo de procesos del operario
pueda componerse después.

## ADDED Requirements

### Requirement: Oferta de salas acotada al centro de producción de la campaña

El diálogo de creación/edición de un lote SHALL ofrecer, como selección múltiple, únicamente las
salas cuyo `productionCenterId` coincide con el centro de producción de la campaña a la que
pertenece el lote. La selección resultante se persiste en el campo `roomIds` del lote.

#### Scenario: Solo se ofrecen las salas del centro de la campaña

- **WHEN** el administrador abre el diálogo de un lote de una campaña cuyo centro de producción es
  `C1`
- **THEN** el selector de salas ofrece todas las salas con `productionCenterId = C1`
- **AND** no ofrece ninguna sala perteneciente a otro centro de producción

#### Scenario: Se pueden seleccionar varias salas

- **WHEN** el administrador selecciona dos salas del centro y guarda
- **THEN** el lote se persiste con `roomIds` conteniendo exactamente los identificadores de esas dos
  salas

#### Scenario: Ninguna sala seleccionada

- **WHEN** el administrador guarda el lote sin seleccionar ninguna sala
- **THEN** el lote se persiste con `roomIds` vacío
- **AND** la operación se acepta: la asignación de salas no es obligatoria

### Requirement: Oferta de combinaciones equipo × formato condicionada a la selección de salas

El selector de equipos SHALL renderizarse únicamente cuando hay al menos una sala seleccionada, y
SHALL ofrecer **una opción por combinación de equipo y formato**, no una por equipo. Los equipos que
entran son la unión de dos conjuntos: los de tipo `STATIONARY` cuyo `roomId` está entre las salas
seleccionadas, y los de tipo `MOBILE` del centro de producción de la campaña. Cada equipo se expande
en tantas opciones como formatos tenga; un equipo sin formatos aporta una única opción. Los equipos
de otro centro nunca se ofrecen.

#### Scenario: Sin salas seleccionadas no hay selector de equipos

- **WHEN** el administrador abre el diálogo y no hay ninguna sala seleccionada
- **THEN** el selector de equipos no se muestra

#### Scenario: Al seleccionar la primera sala aparece el selector de combinaciones

- **WHEN** el administrador selecciona una sala `S1`
- **THEN** el selector de equipos se muestra
- **AND** ofrece las combinaciones de los equipos `STATIONARY` con `roomId = S1`
- **AND** ofrece además las combinaciones de todos los equipos `MOBILE` del centro de producción de
  la campaña

#### Scenario: Un equipo con dos formatos aporta dos opciones distinguibles

- **WHEN** un equipo ofrecido tiene los formatos `F1` y `F2`
- **THEN** la oferta contiene dos opciones para ese equipo, una por formato
- **AND** cada opción se identifica con el nombre del equipo y el del formato, de modo que el
  administrador puede distinguirlas

#### Scenario: Un equipo sin formatos aporta una única opción sin sufijo

- **WHEN** un equipo ofrecido no tiene ningún formato
- **THEN** la oferta contiene exactamente una opción para ese equipo
- **AND** esa opción se identifica solo con el nombre del equipo, sin sufijo de formato

#### Scenario: La oferta crece con cada sala añadida

- **WHEN** el administrador añade una segunda sala `S2` a la selección
- **THEN** la oferta incluye las combinaciones de los `STATIONARY` de `S1` y las de los de `S2`
- **AND** las combinaciones de los equipos `MOBILE` del centro siguen ofreciéndose una sola vez

#### Scenario: Un equipo de otro centro nunca se ofrece

- **WHEN** existe un equipo `MOBILE` perteneciente a un centro distinto al de la campaña
- **THEN** ninguna combinación de ese equipo aparece en la oferta, con independencia de las salas
  seleccionadas

### Requirement: Invalidación en cascada al retirar una sala

Al deseleccionar una sala, el sistema SHALL retirar de la selección las combinaciones cuyo equipo es
`STATIONARY` y pertenecía a esa sala, y SHALL conservar las combinaciones de equipos `MOBILE`, que no
dependen de ninguna sala. La invalidación opera por combinación, no por equipo.

#### Scenario: Retirar una sala retira las combinaciones de sus equipos estacionarios

- **WHEN** el administrador tiene seleccionadas las salas `S1` y `S2`, con una combinación de un
  equipo `STATIONARY` de `S1` y otra de un equipo `STATIONARY` de `S2` seleccionadas, y deselecciona
  `S1`
- **THEN** la combinación del equipo de `S1` queda deseleccionada
- **AND** la combinación del equipo de `S2` permanece seleccionada

#### Scenario: Retirar una sala retira todas las combinaciones de su equipo

- **WHEN** el administrador tiene seleccionadas dos combinaciones del mismo equipo `STATIONARY` de
  `S1`, una por formato, y deselecciona `S1`
- **THEN** ambas combinaciones quedan deseleccionadas

#### Scenario: Las combinaciones de equipos móviles sobreviven a la retirada de salas

- **WHEN** el administrador tiene seleccionada una combinación de un equipo `MOBILE` y deselecciona
  una sala, quedando al menos otra sala seleccionada
- **THEN** la combinación del equipo `MOBILE` permanece seleccionada

#### Scenario: Retirar la última sala vacía la selección

- **WHEN** el administrador deselecciona la única sala que quedaba
- **THEN** el selector de equipos deja de mostrarse
- **AND** ninguna combinación permanece seleccionada, porque una selección que no puede verse ni
  retirarse no debe llegar a persistirse

### Requirement: Composición del snapshot al guardar

Al guardar el lote, el sistema SHALL persistir en el campo `equipments` un snapshot con **una entrada
por combinación seleccionada**, y cada entrada SHALL contener exactamente `equipmentId`,
`equipmentName`, `equipmentFormatId`, `equipmentFormatName` y `equipmentProcesses` —con cada proceso
limitado a `id`, `name`, `rowId`, `isWeightRequired` e `isEquipmentRequired`—, donde
`equipmentProcesses` es la lista de procesos del equipo en el momento de la asignación. Ninguna clave
ajena a ese contrato SHALL persistirse. Este snapshot es el dato de entrada del conjunto `E` de
**BR-PROD-POSITION-006**, que compone el catálogo de procesos disponibles para crear un evento; el
shape debe conservarse literalmente para que esa regla siga resolviendo.

#### Scenario: Una combinación seleccionada produce una entrada completa

- **WHEN** el administrador selecciona la combinación de un equipo de dos procesos con su formato
  `F1` y guarda
- **THEN** `equipments` contiene una entrada con el identificador y el nombre de ese equipo
- **AND** con el identificador y el nombre de `F1` en `equipmentFormatId` y `equipmentFormatName`
- **AND** su `equipmentProcesses` contiene los dos procesos con su identificador, nombre y los
  indicadores de peso y de equipo requeridos

#### Scenario: El mismo equipo con dos formatos produce dos entradas

- **WHEN** el administrador selecciona las combinaciones de un mismo equipo con los formatos `F1` y
  `F2`, y guarda
- **THEN** `equipments` contiene dos entradas con el mismo `equipmentId`
- **AND** cada una lleva su propio `equipmentFormatId` y `equipmentFormatName`
- **AND** ambas repiten los mismos `equipmentProcesses`, que son los del equipo

#### Scenario: Un equipo sin formatos produce una entrada sin formato

- **WHEN** el administrador selecciona la opción de un equipo que no tiene formatos y guarda
- **THEN** la entrada de ese equipo se persiste con `equipmentFormatId` y `equipmentFormatName` nulos

#### Scenario: Las claves ajenas heredadas de datos antiguos se descartan al guardar

- **WHEN** el administrador edita un lote cuyo `equipments` persistido arrastra claves ajenas al
  contrato —por ejemplo `__typename` dentro de sus `equipmentProcesses`, escrito por un productor
  anterior— y guarda
- **THEN** el snapshot persistido contiene únicamente las claves del contrato, en todas sus entradas
- **AND** los valores de las entradas que permanecen seleccionadas no cambian: solo desaparecen las
  claves ajenas

#### Scenario: Sin combinaciones seleccionadas no se persiste snapshot

- **WHEN** el administrador guarda el lote sin ninguna combinación seleccionada
- **THEN** `equipments` se persiste vacío o nulo
- **AND** la operación se acepta: la asignación de equipos no es obligatoria

#### Scenario: El payload de guardado no contiene claves ajenas al contrato

- **WHEN** el administrador guarda el lote tras usar los selectores
- **THEN** el payload enviado contiene únicamente los campos del contrato de creación/actualización
  del lote
- **AND** ninguna clave auxiliar usada para manejar la selección de combinaciones viaja en el payload

### Requirement: Refresco del snapshot solo en reasignación

En modo edición, el sistema SHALL conservar los valores de la entrada de snapshot de cada combinación
que permanece seleccionada, y SHALL componer una entrada nueva únicamente para las combinaciones que
se añaden en esa edición. La correspondencia entre una entrada existente y una combinación
seleccionada se establece por el par equipo + formato. Un cambio en los procesos de un equipo no se
propaga al lote hasta que la combinación se reasigna, coherente con el trade-off documentado en
**BR-PROD-POSITION-006**. La normalización de claves del requisito anterior no cuenta como refresco:
descarta claves ajenas sin releer ningún valor.

#### Scenario: Editar sin tocar una combinación preserva sus valores

- **WHEN** el administrador edita un lote que ya tenía una combinación asignada, no modifica esa
  selección y guarda
- **THEN** los valores de la entrada de esa combinación se persisten idénticos a los que había,
  incluidos sus `equipmentProcesses`, aunque los procesos del equipo hayan cambiado entretanto

#### Scenario: Añadir una combinación compone una entrada fresca

- **WHEN** el administrador añade una combinación nueva a un lote que ya tenía otra asignada
- **THEN** la combinación previa conserva su entrada anterior
- **AND** la combinación añadida recibe una entrada compuesta con los procesos actuales de su equipo

#### Scenario: Añadir otro formato del mismo equipo no altera la entrada existente

- **WHEN** el lote ya tenía la combinación de un equipo con el formato `F1` y el administrador añade
  la del mismo equipo con `F2`
- **THEN** los valores de la entrada de `F1` se persisten idénticos a los que había
- **AND** se añade una entrada nueva para `F2` compuesta con los procesos actuales del equipo

#### Scenario: Reasignar una combinación refresca su entrada

- **WHEN** el administrador deselecciona una combinación, la vuelve a seleccionar y guarda
- **THEN** la entrada de esa combinación se recompone con los procesos actuales de su equipo

### Requirement: Inicialización de los selectores en modo edición

Al abrir el diálogo en modo edición, el sistema SHALL preseleccionar las salas presentes en `roomIds`
y SHALL mapear cada entrada del snapshot `equipments` a su combinación equipo + formato para
preseleccionarla.

#### Scenario: Salas y combinaciones previas aparecen preseleccionadas

- **WHEN** el administrador abre en edición un lote con dos salas en `roomIds` y una entrada en
  `equipments`
- **THEN** el selector de salas muestra esas dos salas como seleccionadas
- **AND** el selector de equipos se muestra con la combinación de esa entrada seleccionada

#### Scenario: Dos entradas del mismo equipo se preseleccionan como dos combinaciones

- **WHEN** el administrador abre en edición un lote cuyo `equipments` tiene dos entradas del mismo
  `equipmentId` con `equipmentFormatId` distinto
- **THEN** el selector de equipos muestra ambas combinaciones seleccionadas

#### Scenario: Una entrada sin formato se preselecciona como la opción sin sufijo

- **WHEN** el administrador abre en edición un lote con una entrada cuyo `equipmentFormatId` es nulo
- **THEN** el selector de equipos muestra seleccionada la opción de ese equipo sin sufijo de formato

#### Scenario: Un lote sin asignaciones abre con los selectores vacíos

- **WHEN** el administrador abre en edición un lote cuyo `roomIds` está vacío y cuyo `equipments` es
  nulo
- **THEN** el selector de salas no muestra ninguna selección
- **AND** el selector de equipos no se muestra

### Requirement: Una sola consulta de salas y una de equipos por apertura de diálogo

El sistema SHALL resolver las opciones de salas y de equipos con una única consulta por catálogo en
cada apertura del diálogo, filtrada en servidor por el centro de producción, y SHALL resolver la
cascada sala → combinación en memoria. Cambiar la selección de salas NO SHALL provocar consultas
adicionales.

#### Scenario: Abrir el diálogo dispara dos consultas

- **WHEN** el administrador abre el diálogo de un lote
- **THEN** se emite una consulta de salas filtrada por el centro de producción de la campaña
- **AND** se emite una consulta de equipos filtrada por ese mismo centro, que trae en el mismo viaje
  los procesos y los formatos de cada equipo

#### Scenario: Cambiar la selección de salas no consulta al servidor

- **WHEN** el administrador añade o retira salas de la selección
- **THEN** la oferta de combinaciones se recalcula sin emitir ninguna consulta nueva

### Requirement: Presentación legible del snapshot de equipos en el listado de lotes

La columna `equipments` del listado de lotes de producción SHALL mostrar, para cada lote, un texto
legible con una entrada por combinación equipo × formato seleccionada — `nombreEquipo
(nombreFormato)`, o solo `nombreEquipo` cuando la combinación no tiene formato — separadas por
coma. Un lote sin asignaciones SHALL mostrar la celda vacía.

#### Scenario: Un lote con combinaciones asignadas muestra sus nombres

- **WHEN** un lote tiene `equipments` con dos entradas, una con formato y otra sin formato
- **THEN** la celda de la columna Equipos del listado muestra
  `nombreEquipo1 (nombreFormato1), nombreEquipo2`, no la representación cruda del array de objetos

#### Scenario: Un lote sin asignaciones muestra la celda vacía

- **WHEN** un lote tiene `equipments` nulo o vacío
- **THEN** la celda de la columna Equipos del listado está vacía

### Requirement: Sin centro de producción conocido no se ofrecen asignaciones

Cuando el centro de producción de la campaña del lote no puede determinarse, el sistema SHALL omitir
ambos selectores y SHALL permitir guardar el resto del formulario sin alterar `roomIds` ni
`equipments`.

#### Scenario: Alta de lote sin campaña conocida

- **WHEN** se abre el diálogo en un contexto donde no hay campaña de la que derivar el centro de
  producción
- **THEN** ni el selector de salas ni el de equipos se muestran
- **AND** el resto de los campos del lote sigue siendo editable y guardable

#### Scenario: Edición conserva las asignaciones existentes cuando no hay centro

- **WHEN** se edita un lote con salas y equipos asignados en un contexto sin centro de producción
  determinable
- **THEN** los selectores no se muestran
- **AND** al guardar, `roomIds` y `equipments` se persisten con el valor que ya tenían

### Requirement: Oferta de operarios acotada al rol configurado

El diálogo de creación/edición de un lote SHALL ofrecer, como selección múltiple, únicamente las
cuentas que ostentan el rol de operario configurado en tiempo de ejecución para el bounded context
de planificación. El frontend no decide quién es operario: consume el catálogo de candidatos que
resuelve el backend y lo pinta tal cual. Cambiar el rol configurado cambia la oferta sin
redespliegue.

#### Scenario: Solo se ofrecen las cuentas con el rol de operario

- **WHEN** el administrador abre el diálogo de un lote y existen cuentas con el rol de operario y
  cuentas sin él
- **THEN** el selector de operarios ofrece exactamente las cuentas que ostentan ese rol
- **AND** no ofrece ninguna cuenta que no lo ostente

#### Scenario: La oferta no depende del centro de producción

- **WHEN** el administrador abre el diálogo de dos lotes pertenecientes a campañas de centros de
  producción distintos
- **THEN** el selector de operarios ofrece el mismo catálogo en los dos casos

#### Scenario: Se pueden seleccionar varios operarios

- **WHEN** el administrador selecciona dos operarios de la oferta y guarda
- **THEN** el lote queda asignado exactamente a esos dos operarios

### Requirement: Cada opción de operario se identifica por nombre y usuario

Cada opción del selector de operarios SHALL identificarse con el nombre y apellidos de la cuenta
seguidos de su nombre de usuario entre paréntesis, de modo que dos personas homónimas sigan siendo
distinguibles. La composición de esa etiqueta es concatenación de datos de la cuenta, no texto de
interfaz: no se traduce.

#### Scenario: Una cuenta con nombre y apellidos completos

- **WHEN** la oferta incluye una cuenta con nombre, apellidos y nombre de usuario
- **THEN** su opción se muestra con el nombre y los apellidos seguidos del nombre de usuario entre
  paréntesis

#### Scenario: Dos cuentas homónimas siguen siendo distinguibles

- **WHEN** la oferta incluye dos cuentas con el mismo nombre y apellidos y distinto nombre de
  usuario
- **THEN** las dos opciones se muestran con etiquetas distintas, porque cada una lleva su propio
  nombre de usuario

#### Scenario: Una cuenta sin nombre ni apellidos sigue siendo seleccionable

- **WHEN** la oferta incluye una cuenta cuyo nombre y apellidos no están informados
- **THEN** su opción se muestra de forma no vacía y permite seleccionarla, identificada por su
  nombre de usuario

### Requirement: Sin catálogo de operarios no se ofrece la selección

Cuando el catálogo de operarios llega vacío, el sistema SHALL omitir el selector de operarios y
SHALL permitir guardar el resto del formulario sin alterar la asignación que el lote ya tuviera. El
catálogo llega vacío cuando el rol de operario no está configurado o su configuración está
inactiva: es un estado esperado del sistema, no un error, y no se muestra como tal.

#### Scenario: Rol de operario sin configurar

- **WHEN** el administrador abre el diálogo de un lote y el rol de operario no está configurado
- **THEN** el selector de operarios no se muestra
- **AND** no se muestra ningún mensaje de error
- **AND** el resto de los campos del lote sigue siendo editable y guardable

#### Scenario: Guardar con catálogo vacío conserva la asignación existente

- **WHEN** el administrador edita un lote que ya tenía operarios asignados en un contexto donde el
  catálogo de operarios llega vacío, y guarda
- **THEN** el lote conserva exactamente los operarios que ya tenía

### Requirement: Persistencia de la asignación de operarios

Al guardar el lote, el sistema SHALL persistir la asignación de operarios como el conjunto exacto
de cuentas seleccionadas, reconciliando la asignación previa: las cuentas añadidas se enlazan, las
retiradas se desenlazan y las que permanecen no se tocan. La asignación de operarios NO es
obligatoria: un lote sin operarios es válido.

#### Scenario: Alta de lote con operarios

- **WHEN** el administrador crea un lote seleccionando dos operarios
- **THEN** el lote queda asignado a esos dos operarios

#### Scenario: Alta de lote sin operarios

- **WHEN** el administrador crea un lote sin seleccionar ningún operario
- **THEN** la operación se acepta y el lote queda sin operarios asignados

#### Scenario: Edición que añade y retira operarios a la vez

- **WHEN** el administrador edita un lote asignado a los operarios `A` y `B`, deja `A`, retira `B` y
  añade `C`, y guarda
- **THEN** el lote queda asignado exactamente a `A` y `C`
- **AND** la asignación de `A` no se ve alterada por la operación

#### Scenario: Retirar a todos los operarios deja el lote sin asignación

- **WHEN** el administrador edita un lote con operarios asignados, deselecciona todos y guarda
- **THEN** el lote queda sin ningún operario asignado

### Requirement: Inicialización del selector en modo edición

Al abrir el diálogo en modo edición, el sistema SHALL preseleccionar los operarios ya asignados al
lote, y SHALL abrir el selector sin selección cuando el lote no tiene ninguno.

#### Scenario: Los operarios previos aparecen preseleccionados

- **WHEN** el administrador abre en edición un lote asignado a dos operarios
- **THEN** el selector de operarios muestra esos dos operarios como seleccionados

#### Scenario: Un lote sin operarios abre con el selector vacío

- **WHEN** el administrador abre en edición un lote sin operarios asignados
- **THEN** el selector de operarios no muestra ninguna selección

#### Scenario: Guardar sin tocar la selección preserva la asignación

- **WHEN** el administrador abre en edición un lote con operarios asignados, modifica otro campo y
  guarda
- **THEN** el lote conserva exactamente los operarios que tenía

#### Scenario: Catálogo vacío en edición no borra la asignación existente

- **WHEN** el administrador abre en edición un lote con operarios asignados y el catálogo de
  operarios llega vacío (rol no configurado o inactivo)
- **THEN** el selector de operarios no se muestra
- **AND** al guardar el resto del formulario el lote conserva exactamente los operarios que ya
  tenía, porque el envío omite el campo de asignación en lugar de reenviarlo como una lista vacía

### Requirement: Una sola consulta del catálogo de operarios

El sistema SHALL resolver el catálogo de operarios con una única consulta en la primera apertura del
diálogo y SHALL reutilizar el resultado en las aperturas siguientes, porque el catálogo es global y
no depende del lote ni de la campaña. Abrir el diálogo por segunda vez NO SHALL provocar una
consulta adicional.

#### Scenario: La primera apertura consulta el catálogo

- **WHEN** el administrador abre el diálogo del lote por primera vez
- **THEN** se emite una consulta del catálogo de operarios

#### Scenario: Las aperturas siguientes reutilizan el catálogo

- **WHEN** el administrador cierra el diálogo y lo vuelve a abrir, sea del mismo lote o de otro
- **THEN** el selector de operarios ofrece el mismo catálogo
- **AND** no se emite ninguna consulta nueva del catálogo de operarios

### Requirement: El filtro por rol acota la oferta, no valida la entrada

El sistema SHALL acotar por rol la **oferta** de operarios que presenta el diálogo, y NO SHALL
presentarse como garantía de que toda asignación persistida corresponda a una cuenta con ese rol:
la escritura acepta cualquier identificador de cuenta válido. Es un límite conocido y declarado de
este alcance; cerrarlo exige validación en el punto de escritura, fuera del alcance de la interfaz.

#### Scenario: La interfaz nunca ofrece una cuenta sin el rol

- **WHEN** el administrador usa el selector de operarios
- **THEN** no puede seleccionar ninguna cuenta que no ostente el rol de operario

#### Scenario: Una asignación creada al margen de la interfaz no se rechaza

- **WHEN** un cliente escribe directamente en el lote una asignación a una cuenta que no ostenta el
  rol de operario
- **THEN** la escritura se acepta
- **AND** al abrir ese lote en el diálogo esa cuenta no aparece en la oferta, de modo que la
  interfaz no puede reproducir la situación
