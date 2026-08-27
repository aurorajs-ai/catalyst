## ADDED Requirements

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
