---
route: /business-partner-portal/business-partner
---

# Partners

Un partner es una empresa con la que trabajas, normalmente un proveedor. Desde esta pantalla das de alta al partner, decides en qué sociedades de tu grupo opera y gestionas, dentro de su ficha, sus contactos (con o sin acceso al portal), sus direcciones y su perfil de extracción de facturas. Las formas de pago del partner se gestionan en [Formas de pago del partner](/manual/business-partner-portal.partner-payment-method).

## Consultar los partners

Abre **Partners** en el grupo **Maestros** del menú **Portal de Partners**. Para buscar, filtrar, ordenar, elegir columnas y exportar, consulta [Listados](/manual/general.02-listados).

La lista muestra una fila por partner, con su **Nombre**, **ID externo**, **Tipo**, **NIF/CIF**, **Posición fiscal de compras**, **Correo electrónico**, **Sitio web**, los datos de teléfono y sus **Sociedades**. Si no hay ninguno, aparece «No se encontraron partners.».

## Crear un partner

1. Pulsa **Nuevo Partner**.
2. En **Información del tenant**, escribe el **Nombre** del partner. Opcionalmente indica su **Código** y deja activo el interruptor **Activo** si el partner debe poder operar.
3. Elige uno o varios valores en **Tipo**: Customer (cliente), Supplier (proveedor), Vendor (vendedor), Affiliate (afiliado), Partner (socio) u Other (otro). Para un proveedor, elige Supplier.
4. Elige en **Sociedades** las sociedades de tu grupo con las que trabaja el partner. Debes elegir al menos una. Las sociedades se explican en [Sociedades](/manual/business-partner-portal.legal-entity).
5. Rellena, si los conoces, **NIF/CIF**, **ID externo**, **Correo electrónico**, **Sitio web** y **Posición fiscal de compras**.
6. Pulsa **Crear**.

Son obligatorios **Nombre**, **Tipo** y **Sociedades**. Consulta [Formularios](/manual/general.03-formularios) para el funcionamiento general del formulario.

Al crear el partner, el portal le prepara de forma automática su propio espacio de acceso, con el nombre y el código que has escrito. Todo ocurre a la vez: si algo falla, no se guarda ni el partner ni su espacio. Los contactos con acceso que añadas después entran siempre dentro de ese espacio.

## Editar un partner

1. En la fila del partner, pulsa **Abrir menú** y **Editar**.
2. Cambia los datos que necesites.
3. Pulsa **Guardar**.

Si cambias **Nombre**, **Código** o el interruptor **Activo**, el espacio de acceso del partner se actualiza con ellos. El formulario de un partner ya creado tiene cuatro pestañas, en este orden: **Detalle del partner**, **Direcciones**, **Contactos** y **Campos de extracción**. Al crear un partner solo aparece **Detalle del partner**; las otras tres se abren al editar un partner ya creado y se describen a continuación.

El campo **ID externo** guarda el identificador del partner en el sistema ERP, para poder relacionar ambos registros. **Posición fiscal de compras** es la posición fiscal que se propone por defecto en las facturas de compra de este partner; se elige entre las de [Posiciones fiscales](/manual/fiscal.position). Si la dejas vacía, la posición fiscal se elige factura a factura.

## Registrar el NIF/CIF de un partner

Escribe el identificador fiscal en **NIF/CIF**, tal como figura en las facturas del partner. El portal no valida su formato ni impide repetirlo.

El portal lo usa para reconocer al proveedor cuando llega una factura. En esa comparación no importan las mayúsculas, los espacios, los guiones ni los puntos, y se ignora un prefijo de país de dos letras: `ES-B12345678`, `B 12345678` y `b12345678` se reconocen como el mismo identificador. Un NIF/CIF mal escrito o ausente impide que las facturas del proveedor se asignen a este partner. Consulta [Facturas de compra](/manual/business-partner-portal.purchase-invoice-header).

## Añadir un contacto

En la pestaña **Contactos** de un partner que estás editando:

1. Pulsa **Nuevo Contacto**.
2. Rellena **Nombre**, **Apellidos** y **Correo electrónico**, que son obligatorios.
3. Opcionalmente, rellena **Cargo**, **Departamento**, **Teléfono**, **Prefijo telefónico**, **Móvil**, **Prefijo del móvil** y **Notas**.
4. Activa **Activo** si el contacto está en vigor.
5. Pulsa **Crear**.

El contacto aparece en la tabla. Para modificarlo o eliminarlo, usa **Abrir menú** en su fila. Consulta [Formularios](/manual/general.03-formularios) para el funcionamiento general.

## Dar acceso al portal a un contacto

Un contacto con acceso puede iniciar sesión en el portal con su correo electrónico.

1. Crea el contacto, o edítalo desde su fila con **Abrir menú** y **Editar**.
2. Activa **Tiene acceso al portal**. Aparece la sección **Credenciales de acceso**.
3. Escribe una **Contraseña** de al menos 8 caracteres. Puedes mostrarla u ocultarla, o pulsar **Generar contraseña** para que el portal proponga una.
4. Pulsa **Crear** o **Guardar**.

El portal crea la cuenta del contacto dentro del espacio de su partner, con su **Correo electrónico** como usuario y su **Nombre** y **Apellidos**. La contraseña es obligatoria la primera vez que se activa el acceso. En la tabla, la columna **Cuenta** muestra el correo de la cuenta creada.

Mientras el acceso siga activo, los cambios posteriores de **Nombre**, **Apellidos** o **Correo electrónico** se trasladan a la cuenta. Escribe una **Contraseña** solo si quieres cambiar la que tiene; si la dejas vacía, no se toca. En sentido contrario, si la persona cambia su correo, nombre o apellidos desde su propio perfil, el contacto se actualiza con esos valores.

## Retirar el acceso al portal a un contacto

1. En la fila del contacto, pulsa **Abrir menú** y **Editar**.
2. Desactiva **Tiene acceso al portal**.
3. Pulsa **Guardar**.

La cuenta del contacto se elimina y deja de poder iniciar sesión; el contacto se conserva como persona de contacto. Si en lugar de editarlo **eliminas** el contacto, su cuenta también se elimina.

## Marcar el contacto principal

En el formulario del contacto, activa **Contacto principal**. Cada partner puede tener un solo contacto principal: si intentas marcar un segundo, la pantalla rechaza el cambio y avisa de que el partner ya tiene uno. Para cambiarlo, primero desmarca al actual.

## Añadir una dirección

En la pestaña **Direcciones** de un partner que estás editando:

1. Pulsa **Nuevo Dirección**.
2. Elige el **Tipo**: Facturación, Envío, Oficina, Almacén, Sede central u Otra.
3. Escribe **Dirección (línea 1)** y **Ciudad**, y elige el **País**. Los tres son obligatorios, igual que el **Tipo**.
4. Opcionalmente, rellena **Etiqueta**, **Dirección (línea 2)**, **Código postal**, **Comunidad autónoma**, **Provincia**, **Municipio**, **Latitud**, **Longitud**, **ID de dirección en SAP** y **Notas**.
5. Activa **Dirección principal** si es la dirección habitual del partner, y deja **Activa** si está en uso.
6. Pulsa **Crear**.

La dirección aparece en la tabla. Para modificarla o eliminarla, usa **Abrir menú** en su fila.

## Configurar el perfil de extracción de un partner

La pestaña **Campos de extracción** define, para este proveedor, qué datos debe leer el portal de sus facturas y con qué condiciones. Lo que configuras aquí prevalece sobre lo definido para sus sociedades y sobre la plantilla general. Cómo se combinan los tres niveles se explica en [Plantilla de extracción](/manual/business-partner-portal.extraction-template-field).

La tabla muestra, por cada campo configurado, su **Campo de extracción**, si es **Obligatorio**, su **Contexto** y sus **Valores admitidos**.

1. Pulsa **Nuevo Campo de extracción del partner**.
2. Elige el **Campo de extracción**. Cada opción muestra su código, su ámbito y su origen.
3. Al elegirlo, el formulario se rellena como punto de partida con los valores que ya tiene el campo en una de las sociedades del partner o, si no hay, en la plantilla general. Puedes cambiarlos.
4. Ajusta **Obligatorio**, escribe en **Contexto** las instrucciones adicionales que ayuden a la extracción (el icono de información lo recuerda) y añade los **Valores admitidos** si el campo solo acepta algunos.
5. Pulsa **Crear**.

Cada partner tiene como mucho una fila por campo de extracción. Una vez guardada, el **Campo de extracción** no se puede cambiar: para usar otro, elimina la fila y crea una nueva. Los valores copiados al crear no quedan enlazados: si después cambia la sociedad o la plantilla, la fila del partner conserva los suyos.

## Eliminar un partner

1. En la fila del partner, pulsa **Abrir menú** y **Eliminar**.
2. Confirma en el diálogo. La acción no se puede deshacer.

Al eliminar un partner se eliminan a la vez las cuentas de acceso de sus contactos y su espacio de acceso en el portal. Si algo falla, no se elimina nada. Antes de eliminar, comprueba que ya nadie del partner necesita entrar al portal.

## Dar de alta a un proveedor de principio a fin

<!-- process: onboard-supplier -->

Este recorrido deja a un proveedor dado de alta con sus contactos, su acceso al portal y sus formas de pago.

1. Comprueba que existen las sociedades con las que trabajará: [crear una sociedad](/manual/business-partner-portal.legal-entity#business-partner-portal.legal-entity.crear-y-editar-una-sociedad) (paso opcional). El partner necesita al menos una.
2. Si usará una forma de pago que no está en el catálogo, [créala](/manual/business-partner-portal.payment-method#business-partner-portal.payment-method.crear-una-forma-de-pago) (paso opcional).
3. [Crea el partner](/manual/business-partner-portal.business-partner#business-partner-portal.business-partner.crear-un-partner) con el tipo **Supplier** y [registra su NIF/CIF](/manual/business-partner-portal.business-partner#business-partner-portal.business-partner.registrar-el-nif-cif-de-un-partner): con él se reconocen sus facturas.
4. [Añade sus contactos](/manual/business-partner-portal.business-partner#business-partner-portal.business-partner.anadir-un-contacto) y [da acceso al portal](/manual/business-partner-portal.business-partner#business-partner-portal.business-partner.dar-acceso-al-portal-a-un-contacto) a quien deba entrar. [Marca el contacto principal](/manual/business-partner-portal.business-partner#business-partner-portal.business-partner.marcar-el-contacto-principal) si procede.
5. [Asigna sus formas de pago](/manual/business-partner-portal.partner-payment-method#business-partner-portal.partner-payment-method.asignar-una-forma-de-pago-a-un-partner) con sus datos bancarios (paso opcional).

Al dar de alta al proveedor, las facturas que esperaban un proveedor con ese NIF/CIF vuelven solas al flujo; se explica en [Facturas de compra](/manual/business-partner-portal.purchase-invoice-header#business-partner-portal.purchase-invoice-header.entender-las-incidencias).
