---
route: /tools/assistant-usage-policy
---

# Políticas de uso

Esta pantalla fija cuántos tokens al mes puede gastar el asistente de ayuda en las cuentas de cada rol. La usan los administradores que controlan el coste del asistente.

## Consultar las políticas

Abre **Políticas de uso** en la sección **Asistente** del menú **Herramientas**. Para buscar, filtrar, ordenar, elegir columnas y exportar, consulta [Listados](/manual/general.02-listados).

La lista muestra, para cada política, su **ID de fila**, el **Rol** al que se aplica y su **Límite mensual de tokens**. Si no hay resultados, aparece el mensaje «No se encontraron políticas de uso.»

## Cómo se calcula el límite de una cuenta

Un token es la unidad en la que el asistente mide el texto que procesa; las preguntas y las respuestas consumen tokens.

- La política de un rol marca los tokens que puede gastar cada cuenta que tiene ese rol, cada mes natural.
- Si una cuenta tiene varios roles con política, se le aplica el límite más alto.
- Un rol sin política no aporta límite. Si ningún rol de la cuenta tiene política, la cuenta no tiene un límite propio y solo la frena el tope global de la plataforma, que se configura en [Claves-valor](/manual/tools.key-value).
- Cuando una cuenta llega a su límite, el asistente rechaza sus preguntas hasta el mes siguiente. Puedes ver lo que ha gastado en [Consumo](/manual/tools.assistant-usage).

## Crear una política

Para abrir el formulario y guardarlo, consulta [Formularios](/manual/general.03-formularios). Esta pantalla abre el formulario en un cuadro sobre la lista. Estos son sus campos:

1. Pulsa **Nueva Política de uso**.
2. Elige el **Rol** al que se aplica. Busca por nombre en el selector.
3. Escribe el **Límite mensual de tokens**: un número entero, de 0 en adelante. Con **0**, las cuentas que solo tienen ese rol no pueden usar el asistente.
4. Pulsa **Crear**.

La política aparece en la lista.

Ten en cuenta:

- Un rol tiene como máximo una política. Si ya existe una para ese rol, la pantalla te avisa y no se guarda; edita la que existe.
- Si se elimina un rol, su política desaparece con él.

## Editar una política

Abre el menú de los tres puntos de la fila y elige **Editar**. Para guardar los cambios, consulta [Formularios](/manual/general.03-formularios).

## Eliminar una política

Para eliminar una política, consulta [Listados](/manual/general.02-listados). Los roles que se quedan sin política dejan de aportar límite a sus cuentas.
