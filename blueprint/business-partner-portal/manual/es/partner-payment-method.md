---
route: /business-partner-portal/partner-payment-method
---

# Formas de pago del partner

Aquí se registra, para cada partner, con qué formas de pago de [Formas de pago](/manual/business-partner-portal.payment-method) trabaja y con qué datos bancarios: cuenta, IBAN, titular, banco, moneda. La cuenta, el número de ruta bancaria, el IBAN y el código SWIFT se guardan cifrados y nunca se vuelven a mostrar. Un partner puede tener varias, y una de ellas puede marcarse como principal.

## Consultar las formas de pago de los partners

Para buscar, filtrar, ordenar, elegir columnas y exportar, consulta [Listados](/manual/general.02-listados).

Al filtrar por partner, cada partner aparece con su nombre legal seguido de su NIF/CIF entre paréntesis.

La lista muestra una fila por forma de pago asignada, con el **NIF/CIF** del partner, su **Forma de pago**, **Etiqueta**, **Titular de la cuenta**, **Banco**, **Moneda**, **Fecha de caducidad**, **Principal**, **Activo**, **Notas** y **Último uso**. La lista no muestra el **Número de cuenta**, el **Número de ruta bancaria**, el **IBAN** ni el **Código SWIFT**. Si no hay ninguna, aparece «No se encontraron formas de pago del partner.».

## Asignar una forma de pago a un partner

1. Pulsa **Nuevo Forma de pago del partner**.
2. En **Partner**, elige al partner. Cada partner aparece con su nombre legal seguido de su NIF/CIF entre paréntesis, así que conviene que el partner tenga el NIF/CIF informado.
3. En **Forma de pago**, elige una del catálogo.
4. Rellena los datos que pida esa forma. Consulta en [Formas de pago](/manual/business-partner-portal.payment-method) si **Requiere número de cuenta** o **Requiere datos de ruta bancaria**, y rellena entonces **Número de cuenta**, **Número de ruta bancaria**, **IBAN** y **Código SWIFT** según corresponda. Completa también **Titular de la cuenta** y **Banco**.
5. Opcionalmente, escribe una **Etiqueta** que la identifique (por ejemplo, «Cuenta principal en euros»), la **Moneda** con su código de tres letras, la **Fecha de caducidad** y **Notas**.
6. Marca **Principal** si es la forma de pago preferida del partner, y deja **Activo** si está en uso.
7. Pulsa **Crear**.

**Partner** y **Forma de pago** son obligatorios. El **IBAN** admite hasta 34 caracteres y el **Código SWIFT** hasta 11. Consulta [Formularios](/manual/general.03-formularios) para el funcionamiento general del formulario.

**Número de cuenta**, **Número de ruta bancaria**, **IBAN** y **Código SWIFT** son de solo escritura: los escribes en el formulario y, al guardar, quedan cifrados. Los campos aparecen vacíos al editar, porque el valor guardado no se puede consultar.

El formulario también muestra **Último uso**, que indica la fecha y hora en que se usó por última vez esa forma de pago.

## Cambiar o eliminar una forma de pago del partner

1. En la fila, pulsa **Abrir menú**.
2. Elige **Editar** para cambiar sus datos y pulsa **Guardar**, o **Eliminar** y confirma.

Al editar, deja vacío **Número de cuenta**, **Número de ruta bancaria**, **IBAN** o **Código SWIFT** para conservar el valor guardado; escribe uno nuevo para sustituirlo. Desde el formulario no se puede borrar un dato bancario ya guardado.

Eliminar solo quita esa asignación: la forma de pago sigue en el catálogo.
