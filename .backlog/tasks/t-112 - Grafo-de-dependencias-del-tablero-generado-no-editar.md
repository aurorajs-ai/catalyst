---
id: T-112
title: 'Grafo de dependencias del tablero (generado, no editar)'
status: To Do
assignee: []
created_date: '2026-09-17 10:53'
updated_date: '2026-10-01 10:12'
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
  T-134 [In Progress] - Construir el motor de reglas genérico con registro por contexto
  T-141 [To Do] - Adoptar la máquina de estados en la factura de compra con la configuración inicial del PRD
  T-149 [To Do] - Subir facturas a mano con arrastre múltiple indicando la sociedad
  T-150 [To Do] - Crear el puerto de lectura de buzón con el adaptador de Microsoft 365
  T-155 [To Do] - Crear el visor de PDF e imagen con miniaturas y paginación
  T-156 [To Do] - Sustituir el sondeo temporal de sap-integration por un sondeo delta OData genérico
  T-158 [To Do] - Descubrir la API de SAP BTP para el envío de facturas
  T-161 [To Do] - Validar pronto el volumen: colas, listado y archivado
  T-164 [To Do] - Abrir la escritura programática de campos personalizados por un puerto
  T-166 [To Do] - Decidir en la fecha límite si se activa el plan de reserva con meta
  T-171 [To Do] - Generar y conectar el módulo de direcciones del proveedor
  T-175 [To Do] - Revisar las 18 APIs adicionales sin implementar: implementar o retirar del YAML
  T-176 [In Progress] - El andamiaje de catalyst new debe compilar, y el CI debe comprobarlo
  T-178 [In Progress] - Publicar en SchemaStore la versión 2.0 de aurora-json-schema con el tipo encrypted
  T-226 [To Do] - Quitar splitting: false del target de tests cuando angular-cli corrija los chunks compartidos
  T-227 [In Progress] - Revisión de seguridad de o-auth: revocación, rotación atómica y sesiones
EN ESPERA
  T-136 [To Do] - Añadir la condición proveedor pertenece a la sociedad de la factura  espera a: T-134
  T-137 [To Do] - Añadir la acción de retención temporal con liberación automática y manual  espera a: T-134, T-141
  T-138 [To Do] - Añadir la acción de reenvío del PDF por correo  espera a: T-134
  T-139 [To Do] - Construir el panel de administración visual del motor de reglas  espera a: T-134
  T-144 [To Do] - Crear el registro de trazabilidad de la factura  espera a: T-141
  T-146 [To Do] - Extraer y clasificar cada documento recibido con un job de cola  espera a: T-141
  T-151 [To Do] - Ingerir las facturas del buzón de cada sociedad con un proceso programado  espera a: T-150
  T-153 [To Do] - Convertir el listado de facturas en la cola de revisión  espera a: T-141
  T-157 [To Do] - Proyectar los proveedores de SAP y su asignación a sociedades en el portal  espera a: T-156, T-171
  T-162 [To Do] - Endurecer y optimizar el portal para el volumen real  espera a: T-161
  T-165 [To Do] - Adoptar los campos personalizados en la cabecera y la línea de factura  espera a: T-164
  T-225 [To Do] - Crear una aplicación limpia con catalyst new que aprovisiona IAM, migra desde cero y arranca  espera a: T-176
  T-228 [To Do] - Login de la SPA con authorization code + PKCE como cliente público  espera a: T-227
  T-229 [To Do] - Pantalla de perfil del usuario: datos personales y cambio de contraseña  espera a: T-227
  T-147 [To Do] - Volcar la extracción a la factura estructurada y emitir el evento factura extraída  espera a: T-146
  T-152 [To Do] - Configurar campos personalizados de extracción desde el portal  espera a: T-146
  T-159 [To Do] - Enviar las facturas listas a SAP por la API de BTP y registrar el acuse  espera a: T-141, T-144, T-158
  T-220 [To Do] - Autenticación en dos factores (2FA TOTP) para los usuarios del IAM  espera a: T-175, T-228
  T-230 [To Do] - Recordar contraseña: enlace por email y nueva contraseña  espera a: T-227, T-228
  T-231 [To Do] - Login por magic link activable por configuración  espera a: T-228
  T-142 [To Do] - Identificar el proveedor y la sociedad de una factura por CIF  espera a: T-141, T-147
  T-148 [To Do] - Casar los impuestos leídos con el catálogo y validar la aritmética de la factura  espera a: T-147
  T-167 [To Do] - Crear el módulo acme y capturar con un modelo el localizador y el código de reparto  espera a: T-147, T-164
  T-135 [To Do] - Inscribir en el motor de reglas los campos y acciones de la factura  espera a: T-134, T-141, T-142
  T-143 [To Do] - Controlar las facturas duplicadas por NIF del proveedor y número de factura  espera a: T-142
  T-168 [To Do] - Archivar en el SFTP de cada sociedad las facturas enviadas a SAP  espera a: T-141, T-144, T-159, T-167
  T-140 [To Do] - Definir y añadir las acciones avanzadas y el encadenado de reglas  espera a: T-135
  T-154 [To Do] - Construir la pantalla de detalle y edición de factura con el documento al lado  espera a: T-135, T-148, T-155, T-171
  T-169 [To Do] - Cargar la configuración inicial de ACME: catálogos, reglas genéricas y definiciones  espera a: T-135, T-136, T-137, T-138, T-165, T-167
  T-170 [To Do] - Paquetizar el portal de proveedores e instalarlo con catalyst add en la aplicación de ACME  espera a: T-143, T-149, T-151, T-153, T-154, T-157, T-159, T-165, T-168, T-169, T-225
  T-160 [To Do] - Desplegar el portal en la VM de Azure de ACME con Coolify  espera a: T-170
<!-- SECTION:DESCRIPTION:END -->
