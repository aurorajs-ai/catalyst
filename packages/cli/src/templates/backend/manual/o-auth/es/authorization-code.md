---
route: /o-auth/authorization-code
---

# Códigos de autorización

Cuando una persona inicia sesión en una aplicación, el sistema crea un código de autorización: un permiso de un solo uso y de vida muy corta que la aplicación cambia por su acceso. Esta pantalla muestra esos códigos, para revisar el inicio de sesión. Los crea y los consume el sistema: no hace falta crearlos ni cambiarlos a mano.

Esta pantalla sigue el funcionamiento común de las listas: consulta [Listados](/manual/general.02-listados). En el menú aparece como **AuthorizationCodes**.

## Consultar los códigos

| Columna | Qué indica |
| --- | --- |
| **RowId** | Número correlativo. |
| **Code** | El código. |
| **Client** | Cliente para el que se emitió. La cabecera aparece como un texto interno sin traducir. |
| **RedirectUri** | Dirección a la que volvió el usuario. |
| **Scopes** | Scopes que se pidieron. |
| **CodeChallenge** y **CodeChallengeMethod** | Comprobación que la aplicación presenta para canjear el código. |
| **ExpiresAt** | Cuándo caduca. Un código caducado ya no se puede canjear. |
| **IsUsed** | Una marca de verificación indica que ya se canjeó. Un código solo se puede canjear una vez. |

Los códigos usados o caducados no se eliminan solos: puedes quitarlos de la lista con **Eliminar**, consulta [Eliminar una fila](/manual/general.02-listados#general.02-listados.eliminar-una-fila). Un código que aún tiene refresh tokens no se puede eliminar: la pantalla avisa de que el código de autorización tiene refresh tokens y no se puede eliminar, y el código sigue en la lista.

Si la misma aplicación presenta de nuevo, con datos correctos, un código que ya se canjeó, el sistema cierra la sesión que se abrió con él.
