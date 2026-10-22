---
id: T-112
title: 'Grafo de dependencias del tablero (generado, no editar)'
status: To Do
assignee: []
created_date: '2026-09-17 10:53'
updated_date: '2026-10-22 20:40'
labels:
  - 'tier:minor'
  - 'lane:frontier'
  - 'path:direct'
  - 'bc:board'
  - 'mode:supervised'
  - 'board:graph'
dependencies: []
type: chore
ordinal: 1
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Solo muestra dependencias DECLARADAS: que una tarea aparezca en "LISTAS" significa que no tiene ninguna dependencia abierta declarada, no que no haya conflicto con otro trabajo en curso.

Esta vista informa sobre el orden; no autoriza a encolar ninguna tarea.

Esta descripción está GENERADA por el comando pnpm backlog:graph — no la edites a mano, la próxima pasada la sobrescribe.

LISTAS — sin dependencias abiertas
  T-161 [To Do] - Validar pronto el volumen: colas, listado y archivado
  T-226 [To Do] - Quitar splitting: false del target de tests cuando angular-cli corrija los chunks compartidos
  T-231 [To Do] - Login por magic link activable por configuración
  T-248 [To Do] - Corregir el consumo de Event Mesh y la pérdida de eventos en el ingest de sap-integration
  T-251 [To Do] - Pulir la interfaz del panel del motor de reglas
  T-254 [To Do] - Centralizar los buzones de correo en un catálogo N:1 de tools
  T-255 [To Do] - Filtrar los listados por tipo de dato y desde parámetros de URL
  T-266 [To Do] - Pulir la pantalla de edición de documentos de proveedor para los campos que gestiona el sistema
  T-272 [To Do] - Migrar las colas y el monitor a BullMQ 6 con backend de PostgreSQL y retirar Redis
  T-278 [To Do] - Actualizar el PRD de ACME (F5) a la extracción en dos pasos y retirar las tareas que sustituye
  T-280 [To Do] - Servir el PDF de una factura enviada a la app de BTP de ACME
  T-311.1 [In Progress] - Activar y ejecutar por nombre los scripts de tools que necesita la factura de ACME
  T-311.2 [To Do] - Crear los roles de back-office de ACME y asignarlos a las transiciones manuales de la factura
  T-311.3 [To Do] - Cargar como datos las reglas genéricas de ACME y el reparto por código
  T-311.4 [To Do] - Cargar el catálogo provisional y los proveedores obligados al código de agencia con los datos de ACME
  T-312 [In Progress] - El listado de cuentas no carga tenants sin usarlos y el spec iam-account-form tiene Purpose
EN ESPERA
  T-162 [To Do] - Endurecer y optimizar el portal para el volumen real  espera a: T-161
  T-256 [To Do] - Mostrar en el dashboard las facturas pendientes de revisión  espera a: T-255
  T-311 [In Progress] - Cargar las reglas genéricas, los roles y la activación de scripts de ACME  espera a: T-311.1, T-311.2, T-311.3, T-311.4
  T-170 [To Do] - Paquetizar el portal de proveedores e instalarlo con catalyst add en la aplicación de ACME  espera a: T-256, T-311
<!-- SECTION:DESCRIPTION:END -->
