---
id: T-168
title: Archivar en el SFTP de cada sociedad las facturas enviadas a SAP
status: To Do
assignee: []
created_date: '2026-09-18 21:17'
updated_date: '2026-09-21 17:23'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'mode:supervised'
  - 'bc:iag7'
milestone: m-20
dependencies:
  - T-167
  - T-159
  - T-141
  - T-132
  - T-144
  - T-129
  - T-163
  - T-179
documentation:
  - .backlog/docs/iag7/PRD_Portal_Proveedores_IAG7.md
priority: medium
type: feature
ordinal: 46001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: el PRD IAG7 (F15) archiva cada factura en el SFTP de su sociedad tras la confirmación del envío a SAP, con la estructura año, mes, proveedor, sociedad y un nivel opcional por forma de pago. Es código de cliente, sin puerto de archivado (YAGNI). La frase del PRD sobre liberar la base de datos operativa queda fuera de alcance: el archivado copia, no borra.
Evidencia: PRD IAG7 F15; ningún cliente SFTP existe en el repositorio.
Decisión del propietario (2026-09-21): la configuración SFTP de cada sociedad (host, puerto, ruta base, usuario y contraseña) son campos personalizados de legal-entity, no secretos key-value ni columnas de legal_entity. Así aparecen en la ficha estándar sin editar pantallas. La contraseña usa el tipo ENCRYPTED de T-179.
Hecho cuando: un manejador de @app/iag7 escucha envío confirmado, sube el fichero a su ruta y mueve la factura al estado de categoría archivado.

Va supervisada: añade una dependencia de SFTP a backend/package.json.

Test command: pnpm --filter aurora-back test -- iag7

Files to touch:
- backend/src/@app/iag7/
- cliter/business-partner-portal/legal-entity.aurora.yaml
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 La ruta es año/mes/proveedor/sociedad, con el nivel de forma de pago solo cuando el dato existe, con tests de ambos casos
- [ ] #2 Un fallo del SFTP deja la factura en enviada, reintenta en cola y no pierde el fichero
- [ ] #3 Una sociedad sin SFTP configurado o con credenciales inválidas emite el aviso configuración de sociedad incompleta
- [ ] #4 El archivado queda en la traza de la factura
- [ ] #5 /security-review ejecutado en contexto fresco y sus hallazgos confirmados corregidos
- [ ] #6 El archivado no borra nada: el fichero del Storage y las filas de la factura se conservan (decisión del propietario del 2026-09-18: la liberación de la base de datos operativa del PRD queda fuera de alcance)
- [ ] #7 El administrador puede probar la conexión al SFTP de una sociedad y ve el resultado
- [ ] #8 La configuración SFTP de cada sociedad son campos personalizados de legal-entity (legal-entity declara hasCustomFields: true); el módulo iag7 siembra su grupo y sus definiciones asociados a BusinessPartnerPortalLegalEntity, y la contraseña es una definición ENCRYPTED
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
