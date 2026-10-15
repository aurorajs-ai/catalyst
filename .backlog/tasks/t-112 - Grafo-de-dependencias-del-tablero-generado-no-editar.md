---
id: T-112
title: 'Grafo de dependencias del tablero (generado, no editar)'
status: To Do
assignee: []
created_date: '2026-09-17 10:53'
updated_date: '2026-10-15 20:13'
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
  T-158 [In Progress] - Descubrir el contrato de la app de BTP de ACME para el envío de facturas
  T-160.1 [In Progress] - Aprovisionar con el CLI un servidor Ubuntu endurecido con Coolify y auditarlo
  T-161 [To Do] - Validar pronto el volumen: colas, listado y archivado
  T-226 [To Do] - Quitar splitting: false del target de tests cuando angular-cli corrija los chunks compartidos
  T-231 [To Do] - Login por magic link activable por configuración
  T-235 [To Do] - Evaluar las 87 violaciones de HR-BARRELS-004 que hr:lint-barrels avisa en main
  T-238 [To Do] - Sincronizar el contacto del portal con los cambios del perfil del usuario
  T-239 [To Do] - Revisar la política de contraseña en servidor y la confirmación al cambiar el email
  T-240 [To Do] - Personalizar el logo y el título de la aplicación por instalación
  T-241 [To Do] - Acotar por tenant los filtros y cargas sobre relaciones de las lecturas con @TenantConstraint
  T-243 [To Do] - Exigir la sociedad al subir una factura desde el portal del proveedor
  T-248 [To Do] - Corregir el consumo de Event Mesh y la pérdida de eventos en el ingest de sap-integration
  T-250 [To Do] - Declarar en el YAML una ayuda por campo y pintarla como tooltip en el formulario generado
  T-251 [To Do] - Pulir la interfaz del panel del motor de reglas
  T-254 [To Do] - Centralizar los buzones de correo en un catálogo N:1 de tools
  T-255 [To Do] - Filtrar los listados por tipo de dato y desde parámetros de URL
  T-257 [To Do] - Reenviar el PDF a los buzones asociados al código de reparto de ACME
  T-258 [To Do] - Hacer que excludedOperations retire los endpoints by-id y el DTO de create en el backend
  T-266 [To Do] - Pulir la pantalla de edición de documentos de proveedor para los campos que gestiona el sistema
  T-271 [Blocked] - Leer las facturas de proveedor con un modelo de Claude en el primer paso de extracción
  T-274 [In Progress] - Crear el diccionario de campos de extracción con un contexto por campo
  T-278 [To Do] - Actualizar el PRD de ACME (F5) a la extracción en dos pasos y retirar las tareas que sustituye
  T-279 [To Do] - Emitir tokens OAuth con el grant client credentials para integraciones de máquina a máquina
EN ESPERA
  T-159 [To Do] - Enviar las facturas listas a SAP por la API de BTP y registrar el acuse  espera a: T-158
  T-160.2 [To Do] - Desplegar con el CLI una aplicación de catalyst new en un servidor Coolify aprovisionado  espera a: T-160.1
  T-162 [To Do] - Endurecer y optimizar el portal para el volumen real  espera a: T-161
  T-169 [To Do] - Cargar la configuración inicial de ACME: catálogos, reglas genéricas y definiciones  espera a: T-257
  T-256 [To Do] - Mostrar en el dashboard las facturas pendientes de revisión  espera a: T-255
  T-272 [To Do] - Migrar las colas y el monitor a BullMQ 6 con backend de PostgreSQL y retirar Redis  espera a: T-271
  T-275 [To Do] - Crear los perfiles de extracción global, por sociedad y por proveedor, con herencia al leer  espera a: T-274
  T-280 [To Do] - Servir el PDF de una factura enviada a la app de BTP de ACME  espera a: T-158, T-279
  T-281 [To Do] - Guardar en la factura de compra el número de la factura original que rectifica un abono  espera a: T-274
  T-160.3 [To Do] - Programar y probar con el CLI las copias de seguridad de una aplicación desplegada en Coolify  espera a: T-160.2
  T-168 [To Do] - Archivar en el SFTP de cada sociedad las facturas enviadas a SAP  espera a: T-159
  T-276 [To Do] - Añadir el paso 2 de extracción: un modelo que contrasta los campos del perfil y los poco fiables  espera a: T-275
  T-160 [In Progress] - Desplegar con Coolify cualquier aplicación creada con catalyst new  espera a: T-160.1, T-160.2, T-160.3
  T-277 [To Do] - Publicar en el motor de reglas las discrepancias por campo y los campos personalizados de línea  espera a: T-274, T-276
  T-170 [To Do] - Paquetizar el portal de proveedores e instalarlo con catalyst add en la aplicación de ACME  espera a: T-159, T-160, T-168, T-169, T-256
  T-261 [To Do] - Publicar en npm una versión nueva del CLI de catalyst  espera a: T-160
<!-- SECTION:DESCRIPTION:END -->
