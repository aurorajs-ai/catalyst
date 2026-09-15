---
id: doc-1
title: 'PRD — POC: Facturador Bip&Drive'
type: other
created_date: '2026-09-09 22:49'
updated_date: '2026-09-09 22:50'
---
## 1. Contexto y objetivo

Bip&Drive quiere evaluar las capacidades de **Aurora Catalyst** mediante una prueba de concepto acotada que simule su ciclo de facturación básico, uno de los procesos clave de la compañía. El PoC debe:

- Ser **realista**: reproducir el flujo real de facturación, no una maqueta estática.
- Trabajar con un **volumen pequeño** de datos (los proporcionados por el cliente), pero simulando **procesamiento por lotes** mediante un gestor de colas.
- Demostrar la generación de una factura equivalente a la factura real de Bip&Drive aportada como ejemplo.
- Cerrar el **ciclo completo**: dado que en producción el maestro de clientes, tarifas y promociones vive en el CRM, el PoC **replica una cara "CRM"** en el propio panel para poder alimentar al facturador y cerrar el circuito.

### 1.1 Motivación estratégica del cliente

El piloto es también para que Bip&Drive valore **una alternativa a su proveedor/plataforma actual** en un proceso considerado esencial. La arquitectura debe transmitir independencia de proveedor y escalado por fases.

### 1.2 Fuera de alcance (explícito)

- Integración real con CRM, OTG (gateway transaccional) o pasarela de cobro. El intercambio de datos con el facturador se simula; los datos llegan anonimizados (tránsitos, clientes, OBEs), sin conexión al CRM real.
- Gestión de listas blancas/negras y control de duplicados (competencia del OTG).
- Conciliación bancaria y gestión de impagos/recobros (más allá de generar el fichero de remesa).
- Firma electrónica / envío fiscal real de facturas (Veri*factu, SII, etc.).
- Portal de cliente (área privada web/móvil) y consulta histórica vía web service (en producción retienen 13 meses en caliente e historifican el resto).
- Multi-idioma, multi-divisa (se asume EUR y castellano).

---

## 2. Stack técnico (decidido)

| Capa | Tecnología |
|---|---|
| Backend / API | **NestJS** |
| Frontend | **Angular 22** |
| Base de datos | **PostgreSQL** |
| Cola de trabajos / lotes | **BullMQ sobre Redis** |
| Entregable factura | HTML/PDF replicando layout Bip&Drive |
| Autenticación | **IAM ya instalado** en la plataforma: el panel tiene login (SSO/OIDC del IAM) pero **sin gestión de permisos** (todo usuario autenticado ve y hace todo). El usuario autenticado se registra en `ejecuciones.lanzada_por` e `import_log.usuario` |
| Remesa | Fichero **SEPA pain.008 simplificado**: XML con la estructura real (GrpHdr, PmtInf, DrctDbtTxInf) y solo los campos obligatorios; una transacción por factura con total > 0 |
| Entorno | **docker-compose** con Postgres, Redis, API NestJS y front Angular; arranca vacío (salvo la siembra inicial de tarifas si la tabla está vacía) y se carga arrastrando el Excel |

---

## 3. Modelo de dominio

El modelo reutiliza la nomenclatura de los datos anonimizados entregados por el cliente para maximizar el realismo. Los identificadores de ejemplo (`C1..C7`, `A1..A18`, `O375..O413`) provienen del dataset real.

### 3.1 Principio rector: el CRM es la fuente de verdad

En producción, **el facturador no decide cuotas ni promociones: las recibe del CRM**, que es el maestro de todo lo que no son tránsitos (clientes, OBEs, tarifas, promociones, cargos puntuales, bajas). El facturador solo factura lo que el CRM le comunica.

En el PoC esto se materializa así:
- La **cara CRM-simulado** del panel actúa como maestro: da altas/bajas de OBE, asigna tarifas y promociones, cambia modalidades de pago, emite cargos puntuales.
- La **cara facturador** consume ese estado y ejecuta el ciclo.
- Antes de cada ciclo hay una etapa de **sincronización / reconciliación** CRM-simulado → facturador (ver §5), reflejando que en el proceso real "a fin de mes se comparan datos y se corrigen diferencias antes de ejecutar el ciclo".

### 3.2 Entidades derivadas de los datos del cliente

#### Cliente (`clientes`)
Origen: hoja `Cliente` (7 registros: C1–C7).

| Campo | Origen Excel | Notas |
|---|---|---|
| `id_cliente` | `id_cliente` (C1..C7) | PK lógica |
| `nombre`, `apellidos` | `Nombre_Cliente`, `Apellidos_Cliente` | |
| `nif_cif` | `NIF_CIF_Cliente` | |
| `direccion`, `cp`, `poblacion`, `pais` | `Direccion_Cliente`, `Codigo_Postal_Cliente`, ... | Cabecera de factura |
| `iban` | `Iban_BD_Cliente` | Remesa SEPA |
| `ciclo_facturacion` | `Ciclo_Facturacion_Cliente` (`C01`) | Todos en C01 en el dataset |
| `estado` | `id_estado_cliente` | |
| `fecha_alta`, `fecha_baja` | `Fecha_Alta_Cliente`, `Fecha_Baja_Cliente` | |
| `email` | `Email_Cliente` | |

> Un cliente puede tener facturación **con o sin OBE**: existen clientes solo-app que consumen servicios (zona regulada, parking) sin dispositivo y se les factura a fin de mes. El ~95% sí tiene dispositivo.

#### OBE / Dispositivo (`obes`)
Origen: hoja `Panes` (18 registros: A1–A18). "PAN" = dispositivo Vía-T / OBE. Bip&Drive **no vende** el dispositivo; cobra una **suscripción** por él (modelo de suscripción).

| Campo | Origen Excel | Notas |
|---|---|---|
| `id_obe` | `id_obe_PAN` (A1..A18) | PK lógica |
| `id_cliente` | `id_cliente` | FK a cliente |
| `modalidad_cuota` | `id_tipo_pago_obe_PAN` + `PxU_Activo` | Ver §4.1 (ANUAL / PAGO_POR_USO) |
| `numero_serie` | `Numero_Serie_PAN` | |
| `matricula` | `Matricula_PAN` | Puede ser NULL |
| `estado` | `id_estado_PAN` | 0 = baja, 1 = alta (validar) |
| `fecha_alta` | `Fecha_Entrega_PAN` | **Aniversario de cobro de cuota anual** |
| `fecha_baja` | `Fecha_Baja_PAN` | Dispara devolución prorrateada si procede |
| `fecha_inicio_pxu`, `fecha_fin_pxu` | `Fecha_Inicio_PxU`, `Fecha_Fin_PxU` | |
| `id_tarifa` | (asignado en CRM-simulado) | FK a tarifa |
| `id_promocion` | (asignado en CRM-simulado) | FK a promoción, opcional |

#### Transacción / Tránsito (`transacciones`)
Origen: hoja `Transacciones` (436 registros). Todas línea de negocio autopistas (`id_linea_negocio = 1`).

| Campo | Origen Excel | Notas |
|---|---|---|
| `id_transaccion` | `id_transaccion` | |
| `id_obe` | `id_obe_PAN` | FK |
| `id_cliente` | `cod_cliente` | FK |
| `tipo_evento` | `id_tipo_evento_transaccion` | 1 = cargo (peaje); 3 = abono/bonificación (negativo) |
| `fecha` | `Fecha_Transaccion` | Rango dataset: 2025-12-31 → 2026-06-28 |
| `descripcion` | `Descripcion_Transaccion` | p.ej. "AUTOPISTA AP15 Abono Subv G.N." |
| `importe_base` | `Importe_Base_Transaccion` | Sin IVA |
| `importe_descuento` | `Importe_Del_Descuento_Transaccion` | |
| `tasa_impuesto` | `Tasa_Impuesto_Transaccion` | 0.21 típico; 0 en abonos |
| `importe_sin_impuesto` | `Importe_Sin_Impuesto_Transaccion` | |
| `importe_con_impuesto` | `Importe_Con_Impuesto_Transaccion` | |
| `entrada`, `recorrido` | `Entrada_Transito`, `Recorrido_Transaccion` | Detalle de factura |

> **Nota de dominio:** los tránsitos ya llegan con importes calculados (base, descuento, IVA), incluidos los abonos/bonificaciones de autopista (p. ej. ida/vuelta el mismo día). El facturador **no los recalcula: los agrega**. El cálculo propio del facturador se centra en cuotas, promociones sobre cuota, cargos puntuales y abonos por prorrateo de baja.

#### Servicio puntual (`anticipos`)
Origen: hoja `Anticipos_Transacciones` (124 registros). Base del pago-por-uso de "otros servicios".

| Campo | Origen Excel | Notas |
|---|---|---|
| `req_id` | `req_id` | |
| `id_cliente` | `cod_cliente` | FK |
| `tipo_servicio` | `tipo_servicio` | `ORA` (parking/zona regulada), `EESS` (gasolinera), `REST` (restauración) |
| `fecha`, `hora` | `fecha`, `hora` | |
| `importe_servicio` | `importe_servicio` | |
| `importe_descuento` | `importe_descuento` | |

### 3.3 Maestros GENERADOS por el PoC (en producción vivirían en el CRM)

> Se gestionan desde la cara CRM-simulado del panel. Sus valores por defecto son **supuestos de Avvale a validar con el cliente**, y son parametrizables en vivo durante la demo.

#### Maestro de tarifas (`tarifas`) — SEPARADO de promociones
No existe tarifario en el Excel. La factura de ejemplo muestra "Cuota de Servicio: 15,00 €". La tarifa define el **importe base** de la cuota del OBE.

> **Ciclo de vida:** se siembra desde `config/tarifas.json` únicamente cuando la tabla está vacía; después se gestiona desde el panel y la BD es la fuente de verdad. Reimportar el Excel no afecta a las tarifas.

| Campo | Descripción |
|---|---|
| `id_tarifa` | PK |
| `nombre` | p. ej. "Tarifa estándar 2026" |
| `importe_cuota` | Importe base de la cuota (anual o mensual según modalidad) |
| `modalidad` | ANUAL / PAGO_POR_USO |
| `vigencia_desde`, `vigencia_hasta` | Para cambios de tarifa año a año |

#### Maestro de promociones (`promociones`) — SEPARADO de tarifas
Una promoción es una **modificación sobre la tarifa** (no la tarifa en sí). Origen parcial: hojas `Promociones` (vigencias, ligadas a `id_obe_PAN`) + `PromocionAgregador` (descripción). El Excel **no trae porcentaje/importe ni regla** — se generan aquí.

| Campo | Descripción |
|---|---|
| `codigo` | O387, O384, ... |
| `descripcion` | de `PromocionAgregador` |
| `tipo` | OBE (sobre cuota) / SERVICIO (sobre servicio puntual) |
| `regla` | porcentaje / importe_fijo / gratis / fuerza_pxu |
| `valor` | valor de la regla |
| `id_obe` | vínculo (como en los datos reales) |
| `fecha_inicio`, `fecha_fin`, `activa` | vigencia |

Valores de arranque (supuestos, parametrizables):

| Código | Descripción | Regla PoC |
|---|---|---|
| O387 | Promoción 30% DTO+ | −30% sobre cuota OBE |
| O384 | Plan Twin+ | 2º OBE del mismo cliente gratis |
| O392 | Cambio a Pago Por Uso+ | fuerza modalidad PxU |
| O413 | Twin Superoferta | cuota OBE gratis primer año |
| O327 | Promoción 30% descuento | −30% sobre servicios (parking) |

---

## 4. Reglas de negocio

### 4.1 Modalidades de cuota del OBE (primer nivel)

Un OBE se cobra bajo **una de estas modalidades**. Son casos de primer nivel, no variantes:

**M-1 · Cuota ANUAL**
- Se cobra el **importe anual íntegro una vez al año**, en el mes del **aniversario del alta** (`Fecha_Entrega_PAN`).
- **No se prorratea al cobrar.** Alta en julio → cuota completa cada julio; el resto de meses solo tránsitos.
- El único prorrateo posible es la **devolución por baja anticipada** (CN-4).

**M-2 · PAGO POR USO (sin anualidad)**
- El cliente **no paga anualidad del OBE**. Paga una **cuota mensual únicamente el mes en que usa el OBE al menos una vez**.
- **Evento que activa la cuota:** solo **tránsitos de autopista** (`id_linea_negocio = 1`, `tipo_evento = 1`). Los servicios puntuales (parking/gasolinera/restauración) **no** activan la cuota del OBE — se facturan por su cuenta como consumo, pero no disparan la cuota mensual del dispositivo.
- Si un mes no hay ningún tránsito de autopista, ese mes **no se cobra cuota** del OBE.
- El importe de la cuota mensual lo define la tarifa; **el facturador calcula** si procede cobrarla ese mes según haya habido al menos un tránsito de autopista.

> **Interpretación de datos (a confirmar con el cliente):** `id_tipo_pago_obe_PAN = 1` → ANUAL; `= 0` → PAGO POR USO. Evidencia: 14 de 18 OBEs valen 1 y solo 4 valen 0 (el pago por uso es la modalidad minoritaria y reciente); el OBE A12 tiene la promoción O392 "Cambio a Pago Por Uso+" activa desde 16/05/2026 y su `id_tipo_pago` es 0. `PxU_Activo` está a NULL en todos los registros y no aporta información.

### 4.2 Casos de negocio

#### CN-1 · Facturación de cuota anual (modalidad M-1)
Cargo anual completo en el mes de aniversario, sujeto a promoción de ámbito OBE vigente en esa fecha.

#### CN-2 · Gestión de suscripción (alta / baja)
- **Alta** (`Fecha_Entrega_PAN`): el OBE queda sujeto a facturación de cuota según su modalidad.
- **Baja** (`Fecha_Baja_PAN`): cesa la cuota futura. Si es anticipada respecto al año ya cobrado (M-1), dispara CN-4.

#### CN-3 · Promociones
- **Ámbito OBE:** modifican la cuota (descuento %, importe fijo, gratis, forzar PxU).
- **Ámbito servicio:** modifican el importe de un servicio puntual (p. ej. parking).
- Aplican solo si `activa` y la fecha de facturación cae en `[fecha_inicio, fecha_fin]`. Vínculo por `id_obe`.
- Solapamiento: por defecto la de mayor descuento (parametrizable).

#### CN-4 · Devolución por prorrateo en baja anticipada (M-1)
- **Único caso de prorrateo.** OBE anual ya cobrado que se da de baja antes de cumplir el año → **abono** por la fracción no consumida.
- `abono = cuota_anual_cobrada × (meses_no_consumidos / 12)` (base mensual por defecto; diaria parametrizable).
- Aparece como línea negativa en la factura del periodo de baja.
- Ejemplo del cliente: alta 1-ene paga año completo, baja 15-mar → se devuelve la parte de mar→dic.

#### CN-5 · Cambio de tarifa / promoción (con prorrateo condicional)
- Cuando a un OBE le cambia la tarifa o promoción en una fecha X, pasa a cobrarse la nueva.
- **Regla de prorrateo "depende":**
  - Si el cambio se hace **coincidir con el aniversario de cobro** de la cuota → **sin prorrateo** (se cobra la nueva directamente el siguiente ciclo).
  - Si el cambio cae **en mitad del periodo ya cobrado** → puede requerir ajuste/prorrateo entre tarifa vieja y nueva (parametrizable; por defecto se alinea al aniversario sin prorrateo).

#### CN-6 · Cargos puntuales por complementos
- Cargos que **origina el CRM** (en el PoC, la cara CRM-simulado) y envía al facturador: compra de soporte físico del dispositivo, y otros cargos puntuales.
- El facturador los **incorpora** a la factura del periodo; no los calcula.

#### CN-7 · Generación de factura mensual
Replica el layout real de Bip&Drive (especificación completa en §4b):
- **Cabecera:** datos del cliente (titular, NIF/CIF, dirección, domiciliación enmascarada), nº de factura secuencial, fecha de emisión, periodo, vencimiento, total.
- **Resumen:** líneas de Cuota de Servicio (si procede ese mes) + Peajes Autopistas + otros servicios, con nº de dispositivos e importe; total antes de impuestos; IVA 21%; total factura; total a pagar.
- **Detalle por dispositivo:** tabla de tránsitos (fecha, hora, concepto, importe, descuento) con total; y desglose de otros servicios (fecha/hora/concepto/importe).
- Contenido variable por mes: mes normal → solo tránsitos/servicios; mes de aniversario (M-1) → + cuota anual; mes de uso (M-2) → + cuota mensual; mes de baja anticipada → + abono prorrateado (CN-4); + cargos puntuales cuando los haya (CN-6).

#### CN-8 · Disparo manual del ciclo y reversión (control de la demo)
El ciclo se lanza **manualmente** desde el panel para poder demostrarlo de forma repetible:
- **Selección de mes:** desplegable de mes/año. El botón "Facturar" lanza el ciclo (§5) sobre **todos los eventos de ese mes**.
- **Control de mes ya facturado (idempotencia de negocio):** si se vuelve a facturar un mes ya facturado, el sistema **no reprocesa**; avisa "el mes X ya se ha facturado" y ofrece borrar primero. Se apoya en un registro de periodos facturados (`estado_facturacion_periodo`), que referencia la ejecución vigente (§5.4).
- **Borrado de facturación (físico):** desplegable/botón contiguo para **eliminar físicamente** las facturas, líneas y remesa de un mes, dejándolo como si nunca se hubiera facturado. Tras el borrado, ese mes vuelve a ser facturable. Permite repetir la prueba tantas veces como se quiera.
- Esta reversión es una **utilidad de demo**, no una función de producción (en producción una factura emitida no se borra físicamente).

#### CN-9 · Fallo simulado (control de la demo y de las pruebas)
- En la ficha de cliente de la cara CRM-simulado existe un interruptor **"Simular fallo en facturación"** (`clientes.simular_fallo`, boolean, por defecto `false`).
- Si está activo, el job `billing:customer` de ese cliente lanza una excepción controlada (`SimulatedFailureError`) tras agotar los reintentos configurados, de modo que el cliente acaba en dead-letter y la ejecución en `COMPLETADA_CON_ERRORES`.
- Al desactivar el interruptor y pulsar "Reintentar" el cliente se factura con normalidad. Es la única forma de ejercitar CA-10, CA-19 y el estado `COMPLETADA_CON_ERRORES` con datos limpios.
- No tiene equivalente en producción; se marca visualmente como utilidad de demo.

#### CN-10 · Tránsitos de un OBE dado de baja
- Los tránsitos **siempre se facturan**, esté el OBE de alta o de baja en la fecha del tránsito o del ciclo: llegan valorados de la concesionaria y son un consumo real.
- La baja del OBE afecta **solo a la cuota** (cesa; y dispara CN-4 si es anticipada).
- Motivación: en el dataset real, el OBE **A11** figura dado de baja el 14/05/2025 y tiene 10 tránsitos entre dic-2025 y jun-2026. **A validar con el cliente** (§10, supuesto 9).

#### CN-11 · Cliente sin actividad
- Si un cliente no tiene en el periodo ni cuota que cobrar, ni abono, ni tránsitos, ni servicios, ni cargos puntuales, **no se genera factura** (ni número, ni PDF, ni línea en la remesa).
- La ejecución lo cuenta como "procesado sin factura" en `clientes_ok`; el panel lo muestra en el detalle de la ejecución como tal.

#### CN-12 · Factura con total negativo
- Si la suma de líneas del periodo es negativa (típicamente: abono por baja anticipada CN-4 mayor que los consumos), la factura se emite **con total negativo**, misma serie y numeración, y se marca `a_devolver = true`.
- Se **excluye de la remesa de cobro**; el panel la muestra con la etiqueta "A devolver".
- En producción esto sería una nota de abono/factura rectificativa con serie propia; se deja como **supuesto a validar** (§10, supuesto 10).


---

## 4b. Especificación de la factura (para Claude Design)

Esta sección describe la factura real de Bip&Drive campo a campo, a partir de la factura de ejemplo entregada (`Factura_Ejemplo.pdf`, nº CI0012081237-0725, periodo 01/07/2025–31/07/2025, total 24,15 €), y fija cómo se representan los casos que la factura de ejemplo **no** muestra pero el PoC sí genera. Es la referencia de maquetación para la vista Angular y para el PDF.

### 4b.1 Identidad visual

| Elemento | Especificación |
|---|---|
| Color corporativo | Verde-azulado Bip&Drive (≈ `#1AAE9F`); se usa en cabeceras de bloque, cabeceras de tabla, título "Dispositivos:" y el "TOTAL FACTURA" destacado de la cabecera |
| Bandas de tabla | Gris muy claro (≈ `#E9EBEC`) en filas de datos y en las bandas "TOTAL FACTURA" / "TOTAL A PAGAR" |
| Columna Descuento | Fondo verde-azulado muy claro (≈ `#CFE8E4`), diferenciada del resto de la tabla de detalle |
| Tipografía | Sans-serif ligera (tipo Century Gothic / Avenir). Etiquetas en gris medio, valores en gris oscuro, títulos de sección en gris oscuro con mayor cuerpo |
| Página | A4 vertical, márgenes generosos, logo Bip&Drive arriba a la izquierda en todas las páginas |
| Formatos | Importes `#.##0,00 €` (coma decimal, símbolo pospuesto con espacio). Fechas `dd/mm/aaaa`. Horas `hh:mm:ss` |

### 4b.2 Estructura de la página 1

**Cabecera de página (todas las páginas)**
- Izquierda: logo Bip&Drive.
- Derecha: `www.bipdrive.com | info@bipdrive.com` en negrita.
- Debajo, alineado a la derecha: `Pág. N / M`.

**Bloque "Datos del cliente"** (banda de título en color corporativo)
| Etiqueta | Valor | Origen |
|---|---|---|
| Titular | Nombre y apellidos / razón social | `clientes.nombre + apellidos` |
| CIF/NIF | Documento | `clientes.nif_cif` |
| Dirección | Calle y número, y en segunda línea `CP - Población` | `clientes.direccion`, `cp`, `poblacion` |
| Domiciliación bancaria | IBAN **enmascarado**: todo asteriscos salvo los 4 últimos dígitos (`********************7491`) | `clientes.iban` |

A la derecha del bloque, fuera de la tabla: el identificador único del cliente (GUID en la factura real, p. ej. `9bf98f85-9f68-e811-8108-005056b02c00`) y debajo, centrado, la **dirección postal repetida** en tres líneas (titular / dirección / CP - población), que actúa como ventana de envío.

**Bloque "Información de la factura"** (banda de título en color corporativo)
| Etiqueta | Valor | Regla |
|---|---|---|
| Número Factura | `CI` + secuencia de 10 dígitos + `-` + `MMAA` del periodo (`CI0012081237-0725`) | Secuencia global correlativa; sufijo = mes y año del periodo facturado. **Formato a confirmar con el cliente.** |
| Fecha emisión | Último día del periodo (`31/07/2025`) | Fecha de cierre del ciclo |
| Periodo Facturación | `dd/mm/aaaa - dd/mm/aaaa` | Primer y último día del mes facturado |
| Fecha Vencimiento | Emisión + **7 días naturales** (`07/08/2025`) | Parametrizable |

A la derecha, en color corporativo y negrita: `TOTAL FACTURA: 24,15 €`.

**Sección "RESUMEN FACTURA"**
Tabla con dos columnas de cabecera en color corporativo: `Nº dispositivos` e `Importe`. Cada línea de concepto va sobre banda gris. Líneas posibles, en este orden (solo se imprimen las que tengan importe ≠ 0 en el periodo):

| Línea | Cuándo aparece | Nº dispositivos | Importe |
|---|---|---|---|
| Cuota de Servicio | Mes de aniversario (M-1) o mes con tránsito de autopista (M-2) | Nº de OBE con cuota ese mes | Suma de cuotas **netas** (tras promoción) |
| Devolución cuota | Baja anticipada de un OBE anual (CN-4) | Nº de OBE afectados | Importe **negativo**, prorrateo |
| Peajes Autopistas | Hay tránsitos de autopista | Nº de OBE con tránsitos | Suma de tránsitos (incluidos abonos de autopista) |
| Parkings / Zona regulada | Hay servicios ORA | Nº de OBE o `—` si cliente solo-app | Suma de servicios ORA |
| Otros servicios | Hay servicios EESS / REST | idem | Suma |
| Cargos adicionales | Cargo puntual del CRM (CN-6), p. ej. soporte | `—` | Importe del cargo |

Debajo, sin banda: `Total ( antes de impuestos )` e `IVA 21%`.
Banda gris grande: `TOTAL FACTURA` con el importe alineado a la derecha.
Nota legal en cuerpo pequeño, literal de la factura real:
> *Tenga en consideración que, por el modelo de operación de algunas autopistas y parkings, no se puede indicar de manera explícita el descuento aplicado, apareciendo el mismo como menor importe del tránsito.*

Banda gris grande: `TOTAL A PAGAR` (igual a TOTAL FACTURA en el PoC; en producción podría diferir por saldos anteriores — fuera de alcance).

**Pie de página (todas las páginas)**
- Línea 1, negrita: `Bip&Drive, E.D.E., S.A.   Calle Serrano 45, 2 planta, 28001 - Madrid`
- Línea 2, negrita, cuerpo menor: `Inscrita en el Registro Mercantil de Madrid, Tomo 32.186 –Folio 22 - Sección 8- Hoja M-579231 - Inscripción: 1   CIF: A-86969607`

### 4b.3 Estructura de la página 2 y siguientes (detalle)

- Arriba, en color corporativo y negrita: `Dispositivos:` seguido de la lista de PAN del cliente separados por espacio (`6374960040230633`). Con varios OBE, se listan todos.
- Por **cada OBE** del cliente con actividad en el periodo, una sección `DETALLE DISPOSITIVO <PAN>` que contiene:
  - Subtítulo `Peajes autopistas` y tabla con cabecera gris `Fecha | Hora | Concepto | Importe | Descuento` (columna Descuento sobre fondo verde-azulado claro). Una fila por tránsito, ordenadas por fecha/hora. Abonos y bonificaciones de autopista aparecen como filas con importe negativo. Fila `TOTAL` con suma de Importe y de Descuento.
  - Si hay servicios: subtítulo `Parkings / Zona regulada` u `Otros servicios` con la misma estructura de tabla.
- Para clientes **solo-app** (sin OBE) la sección se titula `DETALLE SERVICIOS` y omite el PAN.
- Si un cliente tiene cuota pero ningún tránsito ni servicio en el mes (caso M-1 en mes de aniversario sin circular), la factura consta solo de la página 1.

### 4b.4 Decisiones de diseño para casos sin ejemplo real

La factura de ejemplo solo muestra cuota mensual + peajes de un OBE. Para los demás casos del PoC se adoptan las siguientes convenciones (**a validar con negocio**, se añaden a §10):

| Caso | Representación adoptada |
|---|---|
| Cuota anual (M-1) | Misma línea `Cuota de Servicio`, con el periodo cubierto entre paréntesis: `Cuota de Servicio (anual 05/2026 – 04/2027)` |
| Cuota pago por uso (M-2) | Misma línea `Cuota de Servicio`, sin sufijo (coincide con la factura de ejemplo) |
| Abono por baja anticipada (CN-4) | Línea `Devolución cuota (prorrateo dd/mm/aaaa – dd/mm/aaaa)` con importe negativo en el resumen; sin fila en el detalle |
| Cargos puntuales (CN-6) | Línea `Cargos adicionales – <concepto>` en el resumen (p. ej. `Cargos adicionales – Soporte dispositivo`) |
| Promoción sobre cuota (CN-3) | **Solo importe neto**, sin mostrar el descuento, coherente con la nota legal de la factura real. La promoción aplicada queda registrada en la línea de factura (BD) y es visible en el panel, no en el PDF |
| Varios OBE | `Nº dispositivos` = N en cada línea del resumen; una sección `DETALLE DISPOSITIVO` por PAN, en orden de PAN |
| Cliente solo-app | `Nº dispositivos` = `—`; detalle titulado `DETALLE SERVICIOS` |

### 4b.5 Cuadre obligatorio

- Suma de líneas del resumen = `Total (antes de impuestos)`.
- `IVA 21%` = 21 % del total antes de impuestos, redondeado a 2 decimales (redondeo por línea o por total: **parametrizable**, por defecto sobre el total; la factura de ejemplo cuadra de ambas formas: 19,96 × 0,21 = 4,19).
- `TOTAL FACTURA` = total antes de impuestos + IVA. `TOTAL A PAGAR` = `TOTAL FACTURA`.
- El total de la tabla de detalle de cada OBE debe coincidir con la parte de ese OBE en la línea `Peajes Autopistas` (respectivamente servicios).

---

## 5. Pipeline de facturación por lotes (BullMQ + Redis)

### 5.1 Flujo con reconciliación CRM-simulado → facturador

```
[Panel · cara CRM-simulado] → altas/bajas, tarifas, promos, cargos puntuales (fuente de verdad)
                                        │
[Panel · cara facturador] ── lanza ciclo (mes, año, ciclo=C01) ──► API NestJS
                                        │
                                        ▼
                          Cola: billing:sync  (reconciliación CRM↔facturador)
                                        │  corrige diferencias antes del ciclo
                                        ▼
                          Cola: billing:cycle → selecciona clientes del ciclo
                                        │
                          Cola: billing:customer (por cliente en PoC / por lote a escala)
                                        │  reúne tránsitos + cuota (M-1/M-2) + promos + abonos + cargos
                                        ▼
                          Cola: billing:invoice → compone factura (CN-7) → JSON
                                        │
                          Cola: billing:pdf → genera PDF (etapa desacoplada)
                                        │
                          Cola: billing:remesa → agrupa facturas cobrables en fichero SEPA
```

### 5.2 Contrato de mensajes (payloads)

- `billing:sync` → `{ ejecucionId, ciclo, mes, anyo }`
- `billing:cycle` → `{ ejecucionId, ciclo:"C01", mes, anyo }`
- `billing:customer` → `{ ejecucionId, id_cliente, mes, anyo }`
- `billing:invoice` → `{ ejecucionId, id_cliente, mes, anyo, lineas:[...], totales:{...} }`
- `billing:pdf` → `{ ejecucionId, id_factura }`
- `billing:remesa` → `{ ejecucionId, facturas:[id_factura...] }`

### 5.3 Requisitos transversales
- **Idempotencia:** clave `(ejecucionId, id_cliente, periodo)`. Relanzar no duplica facturas.
- **Reintentos:** backoff exponencial; fallidos a dead-letter.
- **Trazabilidad:** cada `ejecucionId` registra estado por etapa, visible en el panel.
- **PDF desacoplado:** la etapa `billing:pdf` no bloquea el cálculo y puede ejecutarse bajo demanda.

### 5.4 Modelo de ejecución (`ejecucionId`)

Cada pulsación de "Facturar" crea una **ejecución** identificada por `ejecucionId` (UUID). El id viaja en el payload de todos los jobs de la cadena y todas las facturas, PDFs y remesas generadas quedan asociadas a él. Se distinguen dos niveles: el **estado de la ejecución** (uno solo, máquina de estados) y el **progreso por etapa** (seis grupos de contadores).

#### 5.4.1 Estados de la ejecución

```
CREADA ──► VALIDANDO ──► EN_CURSO ──► COMPLETADA
                │                 └──► COMPLETADA_CON_ERRORES
                └──► FALLIDA                  │
                                              ▼ ("Borrar facturación")
                                           ANULADA
```

| Estado | Significado | Transición |
|---|---|---|
| `CREADA` | Registro creado al pulsar "Facturar" | → `VALIDANDO` inmediatamente |
| `VALIDANDO` | Comprueba que el periodo no esté ya facturado (CN-8) y ejecuta `billing:sync` | → `EN_CURSO` si pasa; → `FALLIDA` si el periodo ya está facturado o la sincronización falla |
| `EN_CURSO` | Los jobs de `cycle` → `customer` → `invoice` → `pdf` → `remesa` están en proceso | → `COMPLETADA` cuando todos los contadores cierran sin fallos; → `COMPLETADA_CON_ERRORES` si cierran con algún job en dead-letter |
| `COMPLETADA` | Todas las facturas y la remesa generadas | Estado final. El periodo queda marcado como facturado |
| `COMPLETADA_CON_ERRORES` | Facturación válida para los clientes procesados; uno o más clientes en dead-letter | El periodo queda marcado como facturado. Admite **reintento por cliente** (§5.4.3). Pasa a `COMPLETADA` cuando no quedan fallos |
| `FALLIDA` | No se llegó a facturar ningún cliente | Estado final. El periodo **no** queda marcado como facturado |
| `ANULADA` | Se ha usado "Borrar facturación" sobre su periodo | Las facturas/PDFs/remesa se borran físicamente; la ejecución **se conserva** en el historial con este estado |

#### 5.4.2 Progreso por etapa (contadores, no estados)

Tabla `ejecucion_etapas`, una fila por `(ejecucionId, etapa)` con: `jobs_total`, `jobs_completados`, `jobs_fallidos`, `jobs_pendientes`, `inicio`, `fin`. Es lo que alimenta la barra de progreso del panel. Los contadores se actualizan desde los eventos de BullMQ (`completed` / `failed`). Un job pasa a `jobs_fallidos` solo cuando agota sus reintentos (dead-letter).

#### 5.4.3 Reglas de fallo parcial

1. **Fallo de un cliente no invalida el mes.** Si N−1 clientes se facturan y 1 falla, la ejecución termina `COMPLETADA_CON_ERRORES`; las N−1 facturas son válidas y el periodo queda marcado como facturado. El cliente fallido aparece en el panel con el error y un botón **"Reintentar"** que relanza únicamente su job `billing:customer` con el **mismo `ejecucionId`** (la idempotencia por `(ejecucionId, id_cliente, periodo)` garantiza que no se duplique). El mes no puede volver a "facturarse" entero, pero sí completarse.
2. **La remesa no espera.** Se genera con las facturas disponibles al cerrar la etapa `invoice` y se marca `parcial = true` si hubo fallos. Al reintentar con éxito un cliente, su factura se incorpora a la remesa existente si aún no se ha "enviado" (estado `GENERADA`); si ya se marcó como enviada, se genera una **remesa complementaria** asociada al mismo `ejecucionId`. En el PoC la remesa nunca se envía realmente, así que por defecto se incorpora.
3. **Un periodo y un ciclo, una ejecución vigente.** La reserva vive en la propia ejecución: el campo `periodo_reservado`, vacío mientras no reserva nada, forma junto con `ciclo_id` un índice único, de modo que ninguna otra ejecución puede reservar el mismo par periodo+ciclo. "Borrar facturación" vacía ese campo de la ejecución vigente y libera el par; un nuevo "Facturar" del mismo periodo y ciclo crea otra `ejecucionId`. El historial de un periodo y ciclo puede mostrar varias ejecuciones anuladas y una vigente; un ciclo distinto del mismo periodo mantiene su propia reserva, independiente de las demás.

#### 5.4.4 Tablas

```
ejecuciones
  ejecucion_id        uuid PK
  periodo             char(6)      -- AAAAMM
  ciclo_id            uuid FK → ciclos_facturacion
  periodo_reservado   char(6)      -- AAAAMM; nulo si la reserva se liberó; único junto con ciclo_id
  estado              enum (CREADA, VALIDANDO, EN_CURSO, COMPLETADA, COMPLETADA_CON_ERRORES, FALLIDA, ANULADA)
  creada_en, iniciada_en, finalizada_en, anulada_en   timestamp
  clientes_total, clientes_ok, clientes_fallidos       int
  motivo_fallo        text         -- si FALLIDA
  lanzada_por         varchar      -- usuario del panel o 'demo'

ejecucion_etapas
  ejecucion_id  uuid FK
  etapa         enum (sync, cycle, customer, invoice, pdf, remesa)
  jobs_total, jobs_completados, jobs_fallidos, jobs_pendientes  int
  inicio, fin   timestamp
  PK (ejecucion_id, etapa)

ejecucion_errores
  ejecucion_id  uuid FK
  etapa         enum
  id_cliente    varchar     -- nullable (sync/cycle no tienen cliente)
  job_id        varchar     -- id BullMQ
  intentos      int
  error         text
  registrado_en timestamp
  reintentado_en timestamp  -- nullable
  resuelto      boolean
```

Facturas, PDFs y remesas llevan `ejecucion_id` como FK; "Borrar facturación" borra por esa clave.

#### 5.4.5 Vista en el panel

- **Historial de ejecuciones** por mes: fecha, estado, clientes ok/fallidos, duración, quién la lanzó; las anuladas aparecen atenuadas.
- **Detalle de ejecución**, compuesto por:
  1. **Línea de progreso (stepper)** — ver §5.4.6.
  2. Contadores por etapa (jobs total / completados / fallidos / pendientes) bajo cada paso del stepper, actualizados en tiempo real (WebSocket o polling cada 1–2 s).
  3. Lista de errores con botón "Reintentar" por cliente.
  4. Enlace a las facturas generadas.

#### 5.4.6 Línea de progreso de la ejecución (stepper)

Componente Angular `ExecutionStepper` que muestra gráficamente por qué pasos ha pasado la ejecución y en cuál se encuentra. Es la vista principal del detalle de ejecución.

**Pasos (7, en horizontal, de izquierda a derecha):**

```
 ●────────●────────●────────◉- - - - -○- - - - -○- - - - -○
 Creada   Validación  Selección  Cálculo    Facturas   PDF       Remesa
 (sync)              del ciclo  por cliente
 03/09    03/09      03/09      03/09
 10:41:02 10:41:02   10:41:05   10:41:07
 ✓ 0,3 s  ✓ 2,8 s    ✓ 1,9 s    ⟳ 5/7 · 1 ✗
```

| Elemento | Especificación |
|---|---|
| Pasos | `Creada`, `Validación (sync)`, `Selección del ciclo`, `Cálculo por cliente`, `Facturas`, `PDF`, `Remesa`. Corresponden al alta de la ejecución y a las seis etapas de la cola |
| Estado visual de cada paso | **Completado**: círculo relleno en color corporativo con ✓. **En curso**: círculo con anillo animado (pulso) y ⟳. **Pendiente**: círculo hueco gris, conector discontinuo. **Completado con fallos**: círculo relleno ámbar con ✗ y nº de fallos. **Fallido** (aborta la ejecución): círculo rojo con ✗; los pasos posteriores quedan en gris y no se alcanzan |
| Conector entre pasos | Línea continua en color corporativo si el paso destino se ha iniciado; discontinua gris si aún no |
| Bajo cada paso | Línea 1: nombre. Línea 2: **fecha y hora de inicio** `dd/mm/aaaa hh:mm:ss` (vacía si pendiente). Línea 3: duración si ha terminado (`✓ 2,8 s`) o progreso si está en curso (`⟳ 5/7 · 1 ✗`) |
| Tooltip / clic en un paso | Inicio, fin, duración, contadores completos y, si hay fallos, acceso directo a la lista de errores filtrada por esa etapa |
| Origen de datos | `ejecuciones.creada_en` para el primer paso; `ejecucion_etapas.inicio / fin / jobs_*` para los seis restantes. El paso "en curso" es la primera etapa con `inicio` informado y `fin` nulo |
| Actualización | Tiempo real mientras la ejecución está `VALIDANDO` / `EN_CURSO`; congelada al llegar a estado final |
| Ejecución `ANULADA` | El stepper se muestra completo pero atenuado, con una banda superior "Anulada el dd/mm/aaaa hh:mm:ss" |
| Ejecución `FALLIDA` en validación | Solo los dos primeros pasos con actividad; el segundo en rojo con el motivo (p. ej. "Periodo ya facturado") |
| Responsive | Por debajo de ~900 px pasa a vertical (pasos apilados, conector a la izquierda) |

El stepper es también lo que se enseña en la demo mientras corre el ciclo: al pulsar "Facturar", los pasos van encendiéndose de izquierda a derecha con su hora de inicio, y en "Cálculo por cliente" se ve el contador avanzar 1/7, 2/7… hasta 7/7.

---

## 6. Escalado: ¿servidor potente basta, o hacen falta microservicios?

**Objetivo real (dato del cliente):** ~**3,8 M tránsitos/mes** (peajes + parking) + ~30 K de otros servicios, procesados en **≤ 3 horas** (tiempo actual del ciclo, marcado como meta a batir).

### 6.1 Dimensionamiento
3,8 M tránsitos en 3 h ≈ **~350 tránsitos/seg de media**. Para un motor de agregación esto **no es una cifra alta**. Un único PostgreSQL bien indexado agrega (`GROUP BY` por cliente/periodo) sobre decenas de millones de filas en minutos. Lo que hoy cuesta 3 h muy probablemente **no es el cálculo**, sino la generación/almacenamiento masivo de PDFs y el I/O asociado, más arquitectura heredada.

### 6.2 Respuesta directa
**Sí: un monolito modular en un servidor potente (scaling vertical) puede batir las 3 h** para este volumen. Las palancas no son partir en microservicios, sino:
1. **Agregación en SQL** (no fila a fila): Postgres agrega, NestJS orquesta y da formato.
2. **Procesamiento por particiones**: chunks de N clientes (1.000–5.000) con paralelismo de varios workers BullMQ en la misma máquina o unas pocas.
3. **Selección por cursor (keyset pagination)**: nunca cargar la población entera en memoria ni usar `OFFSET`.
4. **Generación de PDF desacoplada / bajo demanda**: que no bloquee el cálculo (§5).
5. **Idempotencia por lote**: reprocesar una partición fallida sin duplicar.

### 6.3 Matiz sobre NestJS / Node
Node es monohilo: el cálculo pesado **no** debe recorrer 3,8 M filas en un hilo JS. Mientras el patrón sea "SQL agrega, Node coordina", el runtime no es cuello de botella. El paralelismo se logra con múltiples workers/procesos, no con un único hilo.

### 6.4 Cuándo iría a microservicios / horizontal
No por estos números. Se justifica cuando: (a) el volumen crece un orden de magnitud con ventanas más estrictas; (b) se quiere **aislar fallos** (que la caída del PDF no pare el cálculo); (c) equipos distintos despliegan partes independientes. Son razones **organizativas y de resiliencia**, no de throughput bruto para 3,8 M/mes.

### 6.5 Mensaje para el cliente (alineado con anti-lock-in)
La arquitectura **escala por fases**: empezar simple (un servidor potente + workers en paralelo + PDF desacoplado), y partir en servicios **solo cuando el volumen o la organización lo exijan** — no un big-bang de microservicios desde el día uno. El PoC ya demuestra el paralelismo por particiones y el desacoplo de PDF con BullMQ **sin cambiar de arquitectura**.

---

## 7. Interfaz (Angular 22) — panel de doble cara

**Cara CRM-simulado (fuente de verdad):**
1. Gestión de clientes y OBEs: altas/bajas, asignación de tarifa y promoción, cambio de modalidad de cuota (M-1/M-2).
2. Emisión de cargos puntuales por complementos (CN-6) e interruptor **"Simular fallo en facturación"** por cliente (CN-9).
3. Edición de los maestros de **tarifas** y **promociones** (separados).
4. **Importación de datos** por arrastrar y soltar el Excel del cliente, con validación todo-o-nada, confirmación de reemplazo e historial de importaciones (§8).

**Cara facturador:**
5. **Panel de ejecución:** desplegable de **mes/año** + botón **"Facturar"** que lanza el ciclo sobre ese mes; control de **mes ya facturado** (aviso + bloqueo de reproceso); desplegable/botón contiguo **"Borrar facturación"** del mes (borrado físico, repetible). Estado por etapa (sync → cycle → customer → invoice → pdf → remesa) con contadores y progreso en tiempo real; el detalle de cada ejecución muestra el **stepper** de pasos con fecha/hora de inicio de cada uno (§5.4.6).
6. **Explorador de resultados:** facturas por ejecución; filtro por cliente; detalle de líneas (cuota / tránsitos / servicios / abonos / promos / cargos).
7. **Réplica visual de factura Bip&Drive:** vista fiel al layout real (cabecera + resumen + detalle por dispositivo), exportable a PDF.

---

## 8. Importación de datos (Excel → tablas)

Los datos de arranque provienen del fichero `Excel_datos_anonimizado_avvale.xlsx` entregado por el cliente. Se cargan mediante una **pantalla de importación por arrastrar y soltar** en la cara CRM-simulado del panel. Esta pantalla reproduce, a escala de PoC, la primera etapa del proceso actual de Bip&Drive ("Tratamiento de archivos de entrada: validación de formatos y adaptación al formato de la aplicación").

### 8.1 Pantalla y flujo

1. **Zona de arrastre** (`.xlsx`, un único fichero). Al soltar, el backend (`ImportModule`, NestJS + SheetJS) lee el fichero en memoria.
2. **Validación todo-o-nada** (§8.3). Si falla cualquier comprobación, **no se importa nada** y se muestra la lista de errores concreta (hoja, fila, columna, motivo).
3. **Confirmación de reemplazo.** Si la validación pasa y ya existen datos, se pide confirmación: "Se eliminarán los datos actuales y toda la facturación generada. ¿Continuar?".
4. **Carga** (§8.4) en una transacción: vaciado de dominio y facturación, transformación e inserción.
5. **Resultado** en pantalla: recuentos por hoja (verde) o errores (rojo).
6. **Historial de importaciones** debajo de la zona de arrastre (§8.5).

Política: **reemplazo completo**. No hay carga incremental ni ficheros de otro formato; el importador está atado al layout de este Excel.

### 8.2 Contrato del fichero (hojas y columnas obligatorias)

| Hoja | Columnas obligatorias | Filas esperadas |
|---|---|---|
| `Cliente` | `id_cliente`, `Nombre_Cliente`, `Apellidos_Cliente`, `NIF_CIF_Cliente`, `Direccion_Cliente`, `Codigo_Postal_Cliente`, `Poblacion_Cliente`, `Iban_BD_Cliente`, `Ciclo_Facturacion_Cliente`, `id_estado_cliente`, `Fecha_Alta_Cliente`, `Fecha_Baja_Cliente`, `Email_Cliente` | 7 |
| `Panes` | `id_obe_PAN`, `id_cliente`, `id_tipo_pago_obe_PAN`, `Numero_Serie_PAN`, `Matricula_PAN`, `id_estado_PAN`, `Fecha_Entrega_PAN`, `Fecha_Baja_PAN`, `PxU_Activo`, `Fecha_Inicio_PxU`, `Fecha_Fin_PxU` | 18 |
| `Transacciones` | `id_transaccion`, `id_obe_PAN`, `cod_cliente`, `id_tipo_evento_transaccion`, `id_tipo_transaccion`, `id_linea_negocio_transaccion`, `Fecha_Transaccion`, `Descripcion_Transaccion`, `Importe_Base_Transaccion`, `Importe_Del_Descuento_Transaccion`, `Tasa_Impuesto_Transaccion`, `Importe_Sin_Impuesto_Transaccion`, `Importe_Con_Impuesto_Transaccion`, `Entrada_Transito`, `Recorrido_Transaccion` | 436 |
| `Anticipos_Transacciones` | `req_id`, `cod_cliente`, `pan` (opcional: OBE al que se asocia el servicio; puede ser `NULL` o un PAN no existente en `Panes` → se conserva como texto sin FK), `tipo_servicio`, `fecha` (**formato `AAAAMMDD`**), `hora` (**formato `HHMM`**), `importe_servicio`, `importe_descuento` | 124 |
| `Promociones` | `producto_id_promocion_PAN`, `id_obe_PAN`, `Fecha_Inicio_Promocion_PAN`, `Fecha_Fin_Promocion_PAN`, `Descripcion_Particular_Promocion_PAN`, `Indicador_Promocion_Activa_PAN` | 11 |
| `PromocionAgregador` | `BYD_GroupingCodeTxt__c`, `BYD_DescriptionTxt__c` | 9 |

Las columnas restantes del fichero (auditoría del sistema origen, ~55 en Transacciones) se ignoran. Nombres de columna: comparación exacta tras trim.

### 8.3 Validaciones (cualquier fallo rechaza la importación completa)

| # | Comprobación | Error mostrado |
|---|---|---|
| V1 | Extensión `.xlsx` y fichero legible | "El fichero no es un Excel válido" |
| V2 | Existen las 6 hojas | "Falta la hoja X" |
| V3 | Cada hoja tiene sus columnas obligatorias | "Hoja X: falta la columna Y" |
| V4 | Cada valor castea a su tipo: fechas (`YYYY-MM-DD` o `YYYY-MM-DD HH:MM:SS`; en `Anticipos`, `AAAAMMDD` y hora `HHMM`), decimales (punto decimal, hasta 4 decimales en Transacciones), enteros. Los identificadores de `Transacciones` (`id_transaccion`, `id_factura_transaccion`) llegan con espacios de relleno a la derecha: se hace trim antes de comparar | "Hoja X, fila N, columna Y: 'valor' no es una fecha" |
| V5 | Claves únicas: `id_cliente`, `id_obe_PAN`, `id_transaccion`, `req_id` | "Hoja X: valor duplicado en columna Y (fila N)" |
| V6 | Integridad: `Panes.id_cliente` ∈ Cliente; `Transacciones.id_obe_PAN` ∈ Panes; `Transacciones.cod_cliente` = cliente dueño del OBE; `Anticipos.cod_cliente` ∈ Cliente; `Promociones.id_obe_PAN` ∈ Panes | "Hoja X, fila N: referencia inexistente" |
| V7 | Cuadre de importes en Transacciones: `base − descuento = sin_impuesto` y `sin_impuesto × (1 + tasa) = con_impuesto` (tolerancia 0,01) | "Hoja Transacciones, fila N: importes no cuadran" |

Todos los errores se acumulan y se muestran juntos (no solo el primero).

### 8.4 Transformaciones (internas, no visibles al usuario)

| Regla | Detalle |
|---|---|
| `'NULL'` textual → nulo | El fichero trae la cadena `NULL` en lugar de celdas vacías (88 columnas) |
| Casteo de tipos | Todo llega como texto: fechas → `date`/`timestamp`, importes → `numeric(12,2)`, tasas → `numeric(5,4)`, códigos → `smallint` |
| Trim y UTF-8 | Códigos de promoción con espacios finales (`'O4  '` → `'O4'`); descripciones con encoding roto (`vÃ¡lido` → `válido`) |
| Fin de vigencia `2099-12-31` | Se interpreta como "sin fin" (`fecha_fin = NULL`) |
| Estado de facturación de origen | Se **ignora** (`Mes_factura`, `id_factura_transaccion`): los 8 tránsitos ya facturados en el sistema origen se cargan como **pendientes**, para que entren en la demo |
| Modalidad de cuota | `id_tipo_pago_obe_PAN = 1` → `ANUAL`; `= 0` → `PAGO_POR_USO` (ver nota en §4.1; a confirmar) |
| Descripción de promoción | Cruce `Promociones.producto_id_promocion_PAN` ↔ `PromocionAgregador.BYD_GroupingCodeTxt__c` para traer `BYD_DescriptionTxt__c`. Si no hay correspondencia (p. ej. O309, O4), se conserva el código con descripción vacía |
| Regla de promoción | El Excel no trae regla ni valor: tras la carga se aplican los valores por defecto de §3.3 por código; el resto queda `tipo = OBE, regla = porcentaje, valor = 0` hasta que se edite en el panel |
| Promoción de servicio | Una promoción de `tipo = SERVICIO` ligada a un OBE aplica a los servicios de `Anticipos` cuyo `pan` sea ese OBE. Servicios sin `pan` (cliente solo-app) no reciben promoción |
| Flag de fallo simulado | `clientes.simular_fallo = false` para todos al importar |
| Tarifas | **No provienen del Excel y la importación no las toca.** Se siembran desde `config/tarifas.json` **solo si la tabla `tarifas` está vacía** (típicamente el primer arranque). A partir de ahí la BD es la única fuente de verdad: el JSON no se relee en arranques posteriores y las ediciones del panel persisten. Para volver al JSON hay que vaciar la tabla (o recrear el entorno con sus volúmenes) |

### 8.5 Log de importación

Tabla `import_log`, una fila por intento (aceptado o rechazado), mostrada como historial en la pantalla:

| Campo | Contenido |
|---|---|
| `import_id` | UUID |
| `fecha_hora` | Timestamp de la importación |
| `nombre_fichero`, `tamano_bytes` | Del fichero arrastrado |
| `usuario` | Si el panel tiene identificación; si no, `demo` |
| `resultado` | `OK` / `RECHAZADO` |
| `filas_por_hoja` | JSON: `{ Cliente: 7, Panes: 18, Transacciones: 436, Anticipos_Transacciones: 124, Promociones: 11, PromocionAgregador: 9 }` |
| `errores` | JSON con la lista de errores (solo si `RECHAZADO`) |
| `duracion_ms` | Tiempo de validación + carga |

### 8.6 Efecto sobre la facturación

Una importación aceptada **elimina toda la facturación existente** (facturas, líneas, PDFs, remesas, `estado_facturacion_periodo`) además de los datos de dominio. Junto con "Borrar facturación de un mes" (CN-8), permite volver al estado inicial exacto en cualquier momento de la demo, aunque se hayan hecho altas, bajas o cambios de tarifa durante la presentación.

### 8.7 Datos resultantes tras importar el fichero entregado

- 7 clientes (C1–C7), todos ciclo C01.
- 18 OBEs (A1–A18): 14 en modalidad ANUAL (`tipo_pago = 1`) y 4 en PAGO POR USO (`tipo_pago = 0`: A1, A12, A14, A15).
- 436 tránsitos (dic-2025 a jun-2026), todos pendientes de facturar. Concentración: C3 (371), C5 (46), C7 (10).
- 124 servicios puntuales (ORA / EESS / REST).
- 11 promociones vinculadas a OBE con sus vigencias reales (O375, O392 ×2, O384 ×2, O413, O327, O176, O309, O387, O4).
- Maestro de tarifas desde configuración.

### 8.8 Matriz de escenarios con el dataset real

Qué dato del Excel del cliente ejercita cada caso (con la interpretación `1 = ANUAL / 0 = PAGO POR USO`):

| Caso | Dato que lo demuestra | Mes a facturar |
|---|---|---|
| Cuota anual + promoción −30 % | **A14** (C1): alta 14/05/2026, ANUAL, O387 vigente 14/05/2026–13/05/2027 | 05/2026 |
| Baja anticipada con prorrateo | **A15** (C5): ANUAL, alta 12/02/2026, baja 31/03/2026 → cuota en febrero, abono en marzo. **A1** (C6): aniversario mayo, baja 10/06/2026 → abono en junio | 02, 03, 05, 06/2026 |
| Cambio a pago por uso (CN-5) | **A12** (C4): O392 "Cambio a Pago Por Uso+" desde 16/05/2026 (no alineado al aniversario 28/04 → ejercita la regla configurable) | 05, 06/2026 |
| Pago por uso con y sin tránsitos | **A9** (C2, PXU): 4 tránsitos repartidos. **A18** (C6, PXU): alta 28/06/2026 con 1 tránsito | 01–06/2026 |
| Varios OBE en un cliente | **C7**: 9 dispositivos (A2, A3, A5, A6, A7, A8, A11, A13, A16, A17). **C4** y **C6**: 2 cada uno | cualquiera |
| Cliente con volumen | **C3 / A10**: 371 tránsitos | cualquiera |
| Tránsitos de OBE de baja (CN-10) | **A11** (C7): baja 14/05/2025, 10 tránsitos en 2026 | 01–06/2026 |
| Servicios puntuales | 124 `Anticipos` (ORA/EESS/REST) repartidos entre clientes | según fecha |
| Cargo puntual (CN-6) | Sin datos: se crea en vivo desde el CRM-simulado | — |
| Factura de ejemplo del cliente (CA-11) | Requiere tarifa 15,00 €/mes y un OBE con 4 tránsitos (0,70 + 1,78) ×2; se reproduce configurando la tarifa y usando A10 en un mes con tránsitos equivalentes, o con el dataset E2E | — |

---

## 8b. Plan de pruebas E2E

El PoC se valida con un **dataset sintético** diseñado para que cada regla de negocio tenga al menos un caso aislado con resultado numérico verificable, y un **guion paso a paso** con el resultado esperado de cada acción. Ambos están en documentos aparte:

| Fichero | Contenido |
|---|---|
| `E2E_Plan_Pruebas.md` | Prerrequisitos, descripción del dataset (11 clientes E1–E11, cada uno diseñado para una regla), tabla de 19 facturas esperadas por cliente/mes con base, IVA y total, guion de 9 bloques (importación, seis ciclos mensuales, factura/PDF, reversión) y matriz de cobertura regla → paso |
| `E2E_datos_pruebas.xlsx` | Dataset sintético **en el contrato del importador** (§8.2): se carga arrastrándolo. 11 clientes · 11 OBE · 21 tránsitos · 4 servicios · 5 promociones |
| `E2E_datos_invalido.xlsx` | Variante con tres defectos (columna ausente, decimal no válido, OBE inexistente) para probar el rechazo todo-o-nada |
| `tarifas_e2e.json` | Tarifas del plan: anual 120 € hasta 31/03/2026, 130 € desde 01/04/2026; pago por uso 2 €/mes |
| `esperado_e2e.json` | Los mismos resultados esperados en formato máquina, para automatizar (Playwright + SQL) |

Cobertura: todas las reglas CN-1 a CN-12, todos los CA salvo **CA-11** (reproducir la factura real del cliente), que se verifica con el Excel real y la tarifa a 15,00 €/mes. El plan documenta qué filas cambian si el cliente confirma prorrateo diario o primera cuota en el primer aniversario.

---

## 9. Criterios de aceptación

| # | Criterio |
|---|---|
| CA-1 | Lanzar un ciclo encola y procesa todas las etapas (sync→cycle→customer→invoice→pdf→remesa) hasta generar facturas y remesa. |
| CA-2 | OBE modalidad ANUAL recibe el cargo anual completo **solo** en su mes de aniversario, sin prorrateo. |
| CA-3 | OBE modalidad PAGO POR USO recibe cuota mensual **solo** en meses con ≥1 **tránsito de autopista**; meses sin tránsito de autopista no generan cuota (aunque haya servicios puntuales). |
| CA-4 | OBE dado de baja antes de cumplir el año cobrado genera **abono prorrateado** por meses no consumidos (CN-4). |
| CA-5 | Cambio de tarifa/promoción alineado al aniversario se cobra sin prorrateo; en mitad de periodo aplica la regla configurada (CN-5). |
| CA-6 | Promoción OBE vigente modifica la cuota según su regla; fuera de vigencia no aplica. Promoción de servicio modifica el importe del servicio. |
| CA-7 | Cargo puntual emitido desde la cara CRM-simulado (p. ej. soporte) aparece en la factura del periodo (CN-6). |
| CA-8 | La factura reproduce el layout Bip&Drive conforme a §4b (bloques, tablas, colores, formatos, pie legal) y cuadra: base imponible + IVA = total factura. |
| CA-9 | Relanzar una ejecución con misma clave `(ejecucionId, cliente, periodo)` no duplica facturas (idempotencia). |
| CA-10 | Un job fallido reintenta con backoff y, agotados los reintentos, queda en dead-letter visible en el panel. |
| CA-11 | La factura de ejemplo del cliente (jul-2025: cuota 15,00 € + peajes 4,96 € + IVA = 24,15 €) es reproducible con los maestros parametrizados. |
| CA-12 | La etapa de PDF está desacoplada del cálculo y puede ejecutarse bajo demanda sin bloquear el ciclo. |
| CA-13 | Facturar un periodo y ciclo desde el desplegable + botón procesa todos los eventos de ese periodo para ese ciclo; volver a facturar el mismo periodo y ciclo sin borrar antes avisa "el periodo y ciclo ya se han facturado" y no reprocesa. |
| CA-14 | "Borrar facturación" de un periodo y ciclo elimina físicamente facturas/líneas/remesa de esa pareja y la deja facturable de nuevo; el proceso puede repetirse produciendo el mismo resultado. |
| CA-15 | Arrastrar el Excel del cliente lo valida e importa completo (7/18/436/124/11/9 filas) y registra la importación en el log con fecha, fichero y recuentos. |
| CA-16 | Un Excel con una hoja o columna ausente, un valor no casteable o una referencia rota se rechaza íntegramente, sin cargar nada, mostrando la lista de errores; el rechazo también queda en el log. |
| CA-17 | Importar de nuevo pide confirmación y, al aceptar, reemplaza datos y elimina toda la facturación previa. |
| CA-18 | Cada "Facturar" crea una ejecución con `ejecucionId` que recorre CREADA → VALIDANDO → EN_CURSO → COMPLETADA / COMPLETADA_CON_ERRORES / FALLIDA, con contadores por etapa visibles en el panel. |
| CA-19 | Si un cliente falla, los demás quedan facturados, la ejecución termina COMPLETADA_CON_ERRORES, la remesa se genera parcial, y "Reintentar" relanza solo ese cliente con el mismo `ejecucionId` sin duplicar facturas. |
| CA-20 | "Borrar facturación" pasa la ejecución vigente a ANULADA (conservándola en el historial) y un nuevo "Facturar" crea otra ejecución. |
| CA-21 | El detalle de ejecución muestra un stepper con los 7 pasos, el estado visual de cada uno, la fecha y hora de inicio de cada paso alcanzado y el paso en curso destacado; se actualiza en tiempo real durante la ejecución. |
| CA-22 | El interruptor "Simular fallo" de un cliente provoca que su job acabe en dead-letter; al desactivarlo y reintentar, se factura con normalidad. |
| CA-23 | Los tránsitos de un OBE dado de baja se facturan sin cuota. |
| CA-24 | Un cliente sin cuota, abono, tránsitos, servicios ni cargos en el periodo no genera factura. |
| CA-25 | Una factura con total negativo se emite marcada "A devolver" y queda excluida de la remesa. |
| CA-26 | El guion `E2E_Plan_Pruebas.md` se ejecuta completo sobre `E2E_datos_pruebas.xlsx` y produce las 19 facturas con los importes esperados. |
| CA-27 | El panel exige login a través del IAM instalado; el usuario autenticado queda registrado en ejecuciones e importaciones. |
| CA-28 | La remesa se genera como XML pain.008 válido estructuralmente, con una transacción por factura cobrable. |

---

## 10. Supuestos pendientes de validar con el cliente

1. **Importe de la cuota** (anual y mensual PxU) — el Excel no lo trae; la factura muestra 15 €/mes de "Cuota de Servicio".
2. **Reglas y porcentajes de cada promoción** — el Excel solo trae códigos, descripciones y vigencias.
3. **Base de prorrateo del abono por baja** — mensual vs diaria.
4. **Regla exacta de prorrateo en cambio de tarifa** fuera del aniversario (CN-5).
5. **Resolución de solapamiento de promociones** — mayor descuento vs acumulativas vs prioridad.
6. **Interpretación de `id_tipo_pago_obe_PAN`**: el PRD adopta `1 = ANUAL / 0 = PAGO POR USO` a partir de la evidencia de los datos (§4.1). Confirmar, porque afecta a CA-2 y CA-3.
7. **Formato del número de factura** (`CI` + secuencia + `-MMAA`) y regla de vencimiento (+7 días).
8. **Representación en factura de los casos sin ejemplo real** (§4b.4): cuota anual, devolución por baja, cargos puntuales, promoción como importe neto.
9. **Tránsitos de OBE dado de baja** (CN-10): el PRD los factura siempre. El dato A11 (baja 05/2025, tránsitos en 2026) sugiere que es lo que ocurre, o bien que la fecha de baja del dato es errónea.
10. **Factura con total negativo** (CN-12): el PRD emite factura negativa excluida de remesa; en producción probablemente sea nota de abono con serie propia.
