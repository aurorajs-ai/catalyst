---
route: /automation/state-machine-machine
---

# Máquinas de estados

Una máquina de estados define el ciclo de vida de un tipo de elemento: en qué estados puede estar y por qué caminos pasa de uno a otro. Un tipo de elemento puede tener más de una máquina, una por cada estado que sigue (por ejemplo su estado interno y un estado informado por otro sistema). La consulta y la ajusta quien administra los flujos de trabajo.

Las máquinas no se crean ni se eliminan desde esta pantalla: las da de alta la propia aplicación cuando un módulo registra su tipo de elemento. Aquí solo se cambia su etiqueta.

## Consultar las máquinas

Abre **Máquinas de estados** en el grupo **Máquina de estados** del menú **Automatización**. Para buscar, filtrar, ordenar, elegir columnas y exportar, consulta [Listados](/manual/general.02-listados).

La lista muestra una fila por máquina, con su **Entidad** (el tipo de elemento al que pertenece), su **Campo** (el estado del elemento que sigue esa máquina; distingue dos máquinas del mismo tipo de elemento) y su **Etiqueta**. Si no hay ninguna, aparece «No se encontraron máquinas de estados.».

Las piezas de una máquina se gestionan en sus propias pantallas: [categorías](/manual/automation.state-machine-category), [estados](/manual/automation.state-machine-state), [transiciones](/manual/automation.state-machine-transition) e [historial](/manual/automation.state-machine-history).

## Cambiar la etiqueta de una máquina

1. En la fila de la máquina, pulsa **Abrir menú** y **Editar**.
2. Cambia **Etiqueta**. **Entidad** y **Campo** se muestran, pero no se pueden modificar.
3. Pulsa **Guardar**.

La nueva etiqueta aparece en la lista y en las pantallas que muestran la máquina. Consulta [Formularios](/manual/general.03-formularios) para el funcionamiento general del formulario.
