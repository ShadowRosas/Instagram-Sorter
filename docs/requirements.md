# Requisitos verificables

| ID | Resultado esperado |
| --- | --- |
| RF-01 | La barra se limita a /usuario/reels, incluso con query, fragmento y navegación SPA. |
| RF-02 | Hay una sola barra antes de la cuadrícula detectada o en el área principal mientras no se encuentra. |
| RF-03 | Cada ID se incorpora una vez y tiene un enlace canónico de Instagram. |
| RF-04 | Las métricas explícitas se normalizan. Ausencias, conflictos y ambigüedad se muestran como N/D. |
| RF-05 | Las tres métricas admiten ambos sentidos. N/D queda al final y los empates conservan el orden de detección. |
| RF-06 | Restaurar recupera el orden de detección, incluidos elementos nuevos. |
| RF-07 | La detección incorpora elementos que Instagram renderiza con el scroll manual. |
| RF-08 | El total detectado y los tres cocientes de cobertura se actualizan. |
| RF-09 | El PDF conserva la instantánea, con enlaces, totales, cobertura, aproximaciones y paginación. |
| RF-10 | Cambiar de perfil o salir de Reels desmonta la interfaz y elimina la sesión anterior. |

El procesamiento es local. La interfaz admite teclado, claro y oscuro. V1 conserva la cuadrícula nativa operativa y usa sus propios elementos en Shadow DOM. El alcance de cada análisis se limita a la pestaña de perfil activa y los Reels detectados en ella.
