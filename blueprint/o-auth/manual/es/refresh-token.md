---
route: /o-auth/refresh-token
---

# Refresh Tokens

Un refresh token permite renovar un acceso sin que la persona vuelva a escribir sus credenciales. Esta pantalla muestra los que existen, para revisar su estado y cortarlos si hace falta. Es una pantalla de consulta: los crea el sistema y no se editan.

Esta pantalla sigue el funcionamiento común de las listas: consulta [Listados](/manual/general.02-listados).

## Consultar los refresh tokens

| Columna | Qué indica |
| --- | --- |
| **Id de Fila** | Número correlativo. |
| **AccessToken** | Acceso al que está asociado. La cabecera aparece como un texto interno sin traducir. Consulta [Access Tokens](/manual/o-auth.access-token). |
| **TokenHash** | Una huella del token. El valor del token no se guarda ni se muestra. |
| **Revocado** | Una marca de verificación indica que ya no se puede usar. |
| **Finaliza en** | Cuándo caduca. |

Cada vez que se renueva un acceso se emite un refresh token nuevo y el anterior queda revocado, de modo que uno ya usado no sirve otra vez. Si alguien intenta reutilizar uno ya revocado, se revocan también todos los de la misma cadena de renovaciones.

## Cortar un refresh token

1. En la fila, abre el menú de tres puntos y elige **Eliminar**.
2. Confirma en el cuadro de confirmación.

Esa renovación deja de ser posible. Esta acción no se puede deshacer; la persona puede volver a iniciar sesión si su cuenta sigue activa.
